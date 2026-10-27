import { execFile } from "node:child_process";
import { type Server } from "node:http";
import { type AddressInfo } from "node:net";
import path from "node:path";
import { promisify } from "node:util";
import cookieParser from "cookie-parser";
import express from "express";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EmissorTokenSessaoJWT } from "../../../src/infraestrutura/EmissorTokenSessaoJWT.js";
import { Instanciador } from "../../../src/instanciador/Instanciador.js";
import { registrarRotas } from "../../../src/rotas/registrarRotas.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

// Usuarios da massa (api/sql/teste/005 e 006), sem preferencia gravada.
const usuario1 = 1;
const usuario4 = 4;

type Resultado = { status: number; corpo: unknown };

describe("PreferenciaControlador", () => {
  let pool: Pool | undefined;
  let servidor: Server | undefined;
  let baseUrl = "";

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

    // Mesma composicao do bootstrap, numa porta livre.
    const app = express();
    app.use(cookieParser());
    app.use(express.json());
    const instanciador = new Instanciador(pool, env.autenticacao);
    registrarRotas(app, instanciador);
    app.use(instanciador.getExceptionMiddleware().criarExceptionsHandler());

    servidor = await new Promise<Server>((resolver) => {
      const ouvindo = app.listen(0, () => {
        resolver(ouvindo);
      });
    });
    baseUrl = `http://127.0.0.1:${String((servidor.address() as AddressInfo).port)}`;
  }, 60_000);

  afterAll(async () => {
    await new Promise((resolver) => {
      if (!servidor) {
        resolver(undefined);
        return;
      }
      servidor.close(resolver);
    });
    await pool?.end();
  });

  function cookieDe(usuarioId: number): string {
    return `sessao=${new EmissorTokenSessaoJWT(env.autenticacao).emitir(usuarioId)}`;
  }

  async function chamar(
    metodo: string,
    corpo?: unknown,
    usuarioId: number | null = usuario1,
  ): Promise<Resultado> {
    const resposta = await fetch(`${baseUrl}/preferencias`, {
      method: metodo,
      headers: {
        ...(usuarioId === null ? {} : { Cookie: cookieDe(usuarioId) }),
        ...(corpo === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    const texto = await resposta.text();

    return {
      status: resposta.status,
      corpo: texto === "" ? undefined : (JSON.parse(texto) as unknown),
    };
  }

  describe("rotas", () => {
    it.each([
      ["GET", undefined],
      ["PATCH", { visaoInicial: "dia" }],
    ])("%s /preferencias sem sessao responde 401", async (metodo, corpo) => {
      const { status, corpo: resposta } = await chamar(metodo, corpo, null);

      expect(status).toBe(401);
      expect(resposta).toEqual({
        codigo: "SessaoInvalidaException",
        errors: ["Sessao invalida ou expirada"],
      });
    });

    it("GET responde 200 com os padroes de quem nunca salvou", async () => {
      const { status, corpo } = await chamar("GET");

      expect(status).toBe(200);
      expect(corpo).toEqual({ visaoInicial: "semana" });
    });

    it("PATCH responde 200 com as preferencias inteiras, e o GET devolve o gravado", async () => {
      const salvo = await chamar("PATCH", { visaoInicial: "dia" }, usuario4);
      const lido = await chamar("GET", undefined, usuario4);

      expect(salvo).toEqual({ status: 200, corpo: { visaoInicial: "dia" } });
      expect(lido).toEqual({ status: 200, corpo: { visaoInicial: "dia" } });
      // Vale para o usuario da sessao, e so para ele.
      expect(await chamar("GET")).toEqual({
        status: 200,
        corpo: { visaoInicial: "semana" },
      });
    });

    it("PATCH com um valor fora da lista responde 422 no envelope de erro", async () => {
      const { status, corpo } = await chamar("PATCH", { visaoInicial: "ano" });

      expect(status).toBe(422);
      expect(corpo).toEqual({
        codigo: "EntradaInvalidaException",
        errors: ["visaoInicial: visaoInicial deve ser dia ou semana"],
      });
    });

    it("PATCH com a visao mes, que saiu da agenda, responde 422 e nao grava", async () => {
      const recusado = await chamar("PATCH", { visaoInicial: "mes" });

      expect(recusado).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: ["visaoInicial: visaoInicial deve ser dia ou semana"],
        },
      });
      expect(await chamar("GET")).toEqual({
        status: 200,
        corpo: { visaoInicial: "semana" },
      });
    });

    it("PATCH com um campo desconhecido responde 422", async () => {
      const { status, corpo } = await chamar("PATCH", { tema: "escuro" });

      expect(status).toBe(422);
      expect(corpo).toEqual({
        codigo: "EntradaInvalidaException",
        errors: ["campo desconhecido: tema"],
      });
    });
  });
});
