import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import jwt from "jsonwebtoken";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import { NaoAutorizadoException } from "../../../src/excecoes/NaoAutorizadoException.js";
import { SemSessaoException } from "../../../src/excecoes/SemSessaoException.js";
import { VerificadorSenhaBcrypt } from "../../../src/infraestrutura/VerificadorSenhaBcrypt.js";
import {
  type ConfiguracaoVerificacaoToken,
  VerificadorTokenSessaoJWT,
} from "../../../src/infraestrutura/VerificadorTokenSessaoJWT.js";
import { type EmissorTokenSessao } from "../../../src/modulos/autenticacao/EmissorTokenSessao.js";
import { GestorAutenticacao } from "../../../src/modulos/autenticacao/GestorAutenticacao.js";
import { ValidadorAutenticacao } from "../../../src/modulos/autenticacao/ValidadorAutenticacao.js";
import { RepositorioUsuarioEmBDR } from "../../../src/modulos/usuario/RepositorioUsuarioEmBDR.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

// Configuracao propria do token nos testes: as asserções de sessao dependem de
// emitir tokens sob medida (expirado, assinado com outro segredo), nao da
// configuracao do ambiente.
const configuracaoToken: ConfiguracaoVerificacaoToken = {
  jwtSecret: "segredo-para-teste-de-sessao",
  issuer: "api-de-teste",
  audience: "app-de-teste",
};

// Usuarios ancorados na massa de api/sql/teste/005-usuarios-login.sql.
const idUsuarioAtivo = 1;
const idUsuarioInativo = 2;
const idUsuarioInexistente = 999;

function criarTokenSessao(
  usuarioId: number,
  expiracao: jwt.SignOptions["expiresIn"] = "1h",
): string {
  return jwt.sign({}, configuracaoToken.jwtSecret, {
    algorithm: "HS256",
    audience: configuracaoToken.audience,
    issuer: configuracaoToken.issuer,
    subject: String(usuarioId),
    expiresIn: expiracao,
  });
}

describe("GestorAutenticacao", () => {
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

  function criarGestor(): GestorAutenticacao {
    if (!pool) {
      throw new Error("Pool PostgreSQL nao inicializado");
    }

    // Emissor de mentira: o que este spec verifica e a decisao de autenticar,
    // nao o formato do JWT. A emissao real e coberta pelo spec do middleware.
    const emissorTokenSessao: EmissorTokenSessao = {
      emitir: (usuarioId) => `token-usuario-${usuarioId}`,
    };

    return new GestorAutenticacao(
      new RepositorioUsuarioEmBDR(pool),
      new ValidadorAutenticacao(),
      new VerificadorSenhaBcrypt(
        env.autenticacao.pepper,
        env.autenticacao.bcryptRounds,
      ),
      emissorTokenSessao,
      new VerificadorTokenSessaoJWT(configuracaoToken),
    );
  }

  it("autentica usuario ativo com email normalizado e senha valida", async () => {
    const resultado = await criarGestor().login({
      email: "  USUARIO.ATIVO@EXAMPLE.COM  ",
      senha: "senha-correta",
    });

    expect(resultado).toEqual({
      token: "token-usuario-1",
      usuario: {
        id: 1,
        nome: "Usuario Ativo",
        email: "usuario.ativo@example.com",
      },
    });
  });

  // Os quatro casos seguintes precisam responder identicamente: distinguir
  // email desconhecido de senha errada, de usuario inativo ou de usuario sem
  // senha entregaria a quem tenta adivinhar credenciais mais do que a quem
  // esqueceu a propria senha.
  it("rejeita senha incorreta sem revelar a credencial invalida", async () => {
    const promessa = criarGestor().login({
      email: "usuario.ativo@example.com",
      senha: "senha-incorreta",
    });

    await expect(promessa).rejects.toBeInstanceOf(NaoAutorizadoException);
    await expect(promessa).rejects.toThrow("Email ou senha invalidos");
  });

  it("rejeita email inexistente com a mesma resposta", async () => {
    const promessa = criarGestor().login({
      email: "inexistente@example.com",
      senha: "senha-correta",
    });

    await expect(promessa).rejects.toBeInstanceOf(NaoAutorizadoException);
    await expect(promessa).rejects.toThrow("Email ou senha invalidos");
  });

  it("rejeita usuario inativo mesmo com senha valida", async () => {
    const promessa = criarGestor().login({
      email: "usuario.inativo@example.com",
      senha: "senha-correta",
    });

    await expect(promessa).rejects.toBeInstanceOf(NaoAutorizadoException);
    await expect(promessa).rejects.toThrow("Email ou senha invalidos");
  });

  it("rejeita usuario sem senha configurada", async () => {
    const promessa = criarGestor().login({
      email: "usuario.sem.senha@example.com",
      senha: "senha-correta",
    });

    await expect(promessa).rejects.toBeInstanceOf(NaoAutorizadoException);
    await expect(promessa).rejects.toThrow("Email ou senha invalidos");
  });

  it("rejeita email em formato invalido", async () => {
    const promessa = criarGestor().login({
      email: "email-invalido",
      senha: "senha-correta",
    });

    await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
    await expect(promessa).rejects.toThrow("email: email deve ser valido");
  });

  it("rejeita senha vazia", async () => {
    const promessa = criarGestor().login({
      email: "usuario.ativo@example.com",
      senha: "",
    });

    await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
    await expect(promessa).rejects.toThrow("senha: senha nao pode ser vazia");
  });

  describe("sessao", () => {
    it("devolve o usuario dono de um token de sessao valido", async () => {
      const resultado = await criarGestor().sessao(
        criarTokenSessao(idUsuarioAtivo),
      );

      expect(resultado).toEqual({
        usuario: {
          id: 1,
          nome: "Usuario Ativo",
          email: "usuario.ativo@example.com",
        },
      });
    });

    // Todas as falhas abaixo viram SemSessaoException, e nao
    // SessaoInvalidaException: esta rota apenas pergunta se ha sessao, e o
    // front distingue os dois casos pelo campo `codigo` da resposta.
    it("rejeita requisicao sem cookie de sessao", async () => {
      const promessa = criarGestor().sessao(undefined);

      await expect(promessa).rejects.toBeInstanceOf(SemSessaoException);
      await expect(promessa).rejects.toThrow("Nenhuma sessao ativa");
    });

    it("rejeita token de sessao expirado", async () => {
      const promessa = criarGestor().sessao(
        criarTokenSessao(idUsuarioAtivo, "-1s"),
      );

      await expect(promessa).rejects.toBeInstanceOf(SemSessaoException);
    });

    it("rejeita token assinado com outro segredo", async () => {
      const tokenForjado = jwt.sign({}, "outro-segredo", {
        algorithm: "HS256",
        audience: configuracaoToken.audience,
        issuer: configuracaoToken.issuer,
        subject: String(idUsuarioAtivo),
        expiresIn: "1h",
      });

      const promessa = criarGestor().sessao(tokenForjado);

      await expect(promessa).rejects.toBeInstanceOf(SemSessaoException);
    });

    // A assinatura continua valida nos dois casos abaixo: quem derruba a sessao
    // e a revalidacao no banco, sem a qual um desativado manteria acesso ate o
    // token expirar.
    it("rejeita token valido de usuario desativado apos o login", async () => {
      const promessa = criarGestor().sessao(criarTokenSessao(idUsuarioInativo));

      await expect(promessa).rejects.toBeInstanceOf(SemSessaoException);
    });

    it("rejeita token valido de usuario que nao existe mais", async () => {
      const promessa = criarGestor().sessao(
        criarTokenSessao(idUsuarioInexistente),
      );

      await expect(promessa).rejects.toBeInstanceOf(SemSessaoException);
    });
  });
});
