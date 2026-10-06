import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import type { NextFunction } from "express";
import jwt from "jsonwebtoken";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  carregarEnv,
  type ConfiguracaoAutenticacao,
} from "../../src/config/env.js";
import { GestorConexao } from "../../src/conexao/GestorConexao.js";
import { SessaoInvalidaException } from "../../src/excecoes/SessaoInvalidaException.js";
import {
  AutenticacaoMiddleware,
  type RequisicaoAutenticada,
} from "../../src/infraestrutura/AutenticacaoMiddleware.js";
import { EmissorTokenSessaoJWT } from "../../src/infraestrutura/EmissorTokenSessaoJWT.js";
import { GestorCookie } from "../../src/infraestrutura/GestorCookie.js";
import { type Requisicao, type Resposta } from "../../src/infraestrutura/http.js";
import { VerificadorTokenSessaoJWT } from "../../src/infraestrutura/VerificadorTokenSessaoJWT.js";
import { RepositorioUsuarioEmBDR } from "../../src/modulos/usuario/RepositorioUsuarioEmBDR.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../..");
const env = carregarEnv();

const configuracao: ConfiguracaoAutenticacao = {
  jwtSecret: "segredo-para-teste-de-autenticacao",
  jwtExpiracao: "1h",
  issuer: "api-de-teste",
  audience: "app-de-teste",
  pepper: "pepper-para-teste-de-autenticacao",
  bcryptRounds: 4,
};

// Usuarios ancorados na massa de api/sql/teste/005-usuarios-login.sql.
const idUsuarioAtivo = 1;
const idUsuarioInativo = 2;
const idUsuarioInexistente = 999;

type ResultadoMiddleware = {
  erro: unknown;
  chamadasNext: number;
  usuarioIdAutenticado?: number;
};

type SobrescritaToken = Partial<
  Pick<ConfiguracaoAutenticacao, "issuer" | "audience">
> & {
  subject?: string;
};

function criarToken(sobrescrita: SobrescritaToken = {}): string {
  return jwt.sign({}, configuracao.jwtSecret, {
    issuer: sobrescrita.issuer ?? configuracao.issuer,
    audience: sobrescrita.audience ?? configuracao.audience,
    subject: sobrescrita.subject ?? String(idUsuarioAtivo),
    expiresIn: "1h",
  });
}

function criarRequisicao(token?: string): Requisicao {
  return {
    cookies: token === undefined ? {} : { sessao: token },
  } as unknown as Requisicao;
}

describe("AutenticacaoMiddleware", () => {
  let pool: Pool | undefined;

  beforeAll(async () => {
    if (env.environment !== "test") {
      throw new Error("Testes com banco so podem usar ENVIRONMENT=test");
    }

    await execFileAsync(
      process.execPath,
      [path.join(raizApi, "scripts", "popular-dados-teste.cjs")],
      { cwd: raizApi },
    );

    pool = await new GestorConexao().conexaoPostgres({
      database: env.dbName,
      host: env.dbHost,
      port: env.dbPort,
      user: env.dbUser,
      password: env.dbPassword,
    });
  }, 60_000);

  afterAll(async () => {
    await pool?.end();
  });

  async function executarMiddleware(
    req: Requisicao,
  ): Promise<ResultadoMiddleware> {
    if (!pool) {
      throw new Error("Pool PostgreSQL nao inicializado");
    }

    const middleware = new AutenticacaoMiddleware(
      new GestorCookie(),
      new VerificadorTokenSessaoJWT(configuracao),
      new RepositorioUsuarioEmBDR(pool),
    ).criarAutenticador();
    const res = {} as Resposta;
    let erro: unknown;
    let chamadasNext = 0;
    const next: NextFunction = (error?: unknown) => {
      chamadasNext += 1;
      erro = error;
    };

    // O autenticador devolve Promise; em producao quem a encaminha ao middleware
    // de erro e o Express 5, entao aqui a rejeicao e capturada na mao para virar
    // a mesma chamada de `next(erro)`.
    try {
      await middleware(req, res, next);
    } catch (error) {
      chamadasNext += 1;
      erro = error;
    }

    return {
      erro,
      chamadasNext,
      usuarioIdAutenticado: (req as RequisicaoAutenticada).usuarioIdAutenticado,
    };
  }

  describe("criarAutenticador", () => {
    it("aceita JWT de sessao emitido para o usuario autenticado", async () => {
      const token = new EmissorTokenSessaoJWT(configuracao).emitir(
        idUsuarioAtivo,
      );
      const payload = jwt.verify(token, configuracao.jwtSecret, {
        audience: configuracao.audience,
        issuer: configuracao.issuer,
      });

      expect(payload).toEqual(expect.objectContaining({ sub: "1" }));
      expect(await executarMiddleware(criarRequisicao(token))).toEqual({
        erro: undefined,
        chamadasNext: 1,
        usuarioIdAutenticado: 1,
      });
    });

    it("permite requisicao com JWT valido no cookie de sessao", async () => {
      const resultado = await executarMiddleware(criarRequisicao(criarToken()));

      expect(resultado).toEqual({
        erro: undefined,
        chamadasNext: 1,
        usuarioIdAutenticado: 1,
      });
    });

    it("rejeita requisicao sem cookie de sessao", async () => {
      const resultado = await executarMiddleware(criarRequisicao());

      expect(resultado.chamadasNext).toBe(1);
      expect(resultado.erro).toBeInstanceOf(SessaoInvalidaException);
    });

    it("rejeita JWT com audience inesperada", async () => {
      const resultado = await executarMiddleware(
        criarRequisicao(criarToken({ audience: "outro-app" })),
      );

      expect(resultado.chamadasNext).toBe(1);
      expect(resultado.erro).toBeInstanceOf(SessaoInvalidaException);
    });

    it("rejeita JWT com issuer inesperado", async () => {
      const resultado = await executarMiddleware(
        criarRequisicao(criarToken({ issuer: "outra-api" })),
      );

      expect(resultado.chamadasNext).toBe(1);
      expect(resultado.erro).toBeInstanceOf(SessaoInvalidaException);
    });

    it("rejeita JWT cujo subject nao identifica um usuario", async () => {
      const resultado = await executarMiddleware(
        criarRequisicao(criarToken({ subject: "usuario-1" })),
      );

      expect(resultado.chamadasNext).toBe(1);
      expect(resultado.erro).toBeInstanceOf(SessaoInvalidaException);
    });

    // A assinatura continua valida: o que derruba a sessao e a revalidacao no
    // banco, sem a qual o desativado manteria acesso ate o token expirar.
    it("rejeita JWT valido de usuario desativado apos o login", async () => {
      const resultado = await executarMiddleware(
        criarRequisicao(criarToken({ subject: String(idUsuarioInativo) })),
      );

      expect(resultado.chamadasNext).toBe(1);
      expect(resultado.erro).toBeInstanceOf(SessaoInvalidaException);
      expect(resultado.usuarioIdAutenticado).toBeUndefined();
    });

    it("rejeita JWT valido de usuario que nao existe mais", async () => {
      const resultado = await executarMiddleware(
        criarRequisicao(criarToken({ subject: String(idUsuarioInexistente) })),
      );

      expect(resultado.chamadasNext).toBe(1);
      expect(resultado.erro).toBeInstanceOf(SessaoInvalidaException);
      expect(resultado.usuarioIdAutenticado).toBeUndefined();
    });
  });
});
