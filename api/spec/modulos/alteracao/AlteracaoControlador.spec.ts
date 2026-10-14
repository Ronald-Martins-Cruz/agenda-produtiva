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
import {
  type CategoriaDe,
  categoriasNaoLidas,
  lerCategorias,
} from "../tarefa/categoriasDaMassa.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

// Ancorado na massa de api/sql/teste/005-usuarios-login.sql. As tarefas
// criadas aqui ficam em 2030, longe das listagens ancoradas na massa.
const usuario = 1;

type Resultado = { status: number; corpo: unknown };

describe("AlteracaoControlador", () => {
  let pool: Pool | undefined;
  let servidor: Server | undefined;
  let baseUrl = "";
  let cookie = "";
  let categoriaDe: CategoriaDe = categoriasNaoLidas;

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
    categoriaDe = await lerCategorias(pool);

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
    cookie = `sessao=${new EmissorTokenSessaoJWT(env.autenticacao).emitir(usuario)}`;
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

  async function chamar(
    metodo: string,
    caminho: string,
    corpo?: unknown,
    comSessao = true,
  ): Promise<Resultado> {
    const resposta = await fetch(`${baseUrl}${caminho}`, {
      method: metodo,
      headers: {
        ...(comSessao ? { Cookie: cookie } : {}),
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

  describe("desfazer", () => {
    it("POST /alteracoes/:id/desfazer sem sessao responde 401", async () => {
      const { status, corpo } = await chamar("POST", "/alteracoes/1/desfazer", {}, false);

      expect(status).toBe(401);
      expect(corpo).toEqual({
        codigo: "SessaoInvalidaException",
        errors: ["Sessao invalida ou expirada"],
      });
    });

    it("desfaz a exclusao pela rota: o DELETE responde 200 com o alteracaoId, e desfazer de novo, 409", async () => {
      const criada = await chamar("POST", "/tarefas", {
        categoriaId: categoriaDe(usuario),
        titulo: "Desfazer por HTTP",
        data: "2030-02-11",
        hora: "08:00",
      });
      const { tarefa } = criada.corpo as { tarefa: { id: number } };
      const caminho = `/tarefas/${String(tarefa.id)}`;

      const excluida = await chamar("DELETE", caminho);
      expect(excluida.status).toBe(200);
      expect(excluida.corpo).toEqual({ alteracaoId: expect.any(Number) as number });
      const { alteracaoId } = excluida.corpo as { alteracaoId: number };
      expect((await chamar("GET", caminho)).status).toBe(404);

      const desfeita = await chamar("POST", `/alteracoes/${String(alteracaoId)}/desfazer`);
      expect(desfeita.status).toBe(200);
      expect(desfeita.corpo).toEqual({
        alteracaoId,
        desfeitaEm: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/) as string,
      });
      expect((await chamar("GET", caminho)).corpo).toEqual({ tarefa });

      const deNovo = await chamar("POST", `/alteracoes/${String(alteracaoId)}/desfazer`);
      expect(deNovo.status).toBe(409);
      expect(deNovo.corpo).toEqual({
        codigo: "RegraNegocioException",
        errors: ["A alteracao ja foi desfeita"],
      });
    });

    it("responde 409 com o envelope de erro para a alteracao que nao e a ultima", async () => {
      const criada = await chamar("POST", "/tarefas", {
        categoriaId: categoriaDe(usuario),
        titulo: "Duas alteracoes",
        data: "2030-02-12",
      });
      const { alteracaoId } = criada.corpo as { alteracaoId: number };
      const caminho = `/tarefas/${String((criada.corpo as { tarefa: { id: number } }).tarefa.id)}`;
      const editada = await chamar("PATCH", caminho, { peso: 7 });
      expect(editada.status).toBe(200);
      expect((editada.corpo as { alteracaoId: number }).alteracaoId).toBeGreaterThan(alteracaoId);

      const { status, corpo } = await chamar("POST", `/alteracoes/${String(alteracaoId)}/desfazer`);

      expect(status).toBe(409);
      expect(corpo).toEqual({
        codigo: "RegraNegocioException",
        errors: ["So a ultima alteracao pode ser desfeita"],
      });
    });

    it("responde 404 e 422 com o envelope de erro", async () => {
      const inexistente = await chamar("POST", "/alteracoes/999999/desfazer");
      const invalida = await chamar("POST", "/alteracoes/abc/desfazer");

      expect(inexistente.status).toBe(404);
      expect(inexistente.corpo).toEqual({
        codigo: "NaoEncontradoException",
        errors: ["Alteracao nao encontrada"],
      });
      expect(invalida.status).toBe(422);
      expect(invalida.corpo).toEqual({
        codigo: "EntradaInvalidaException",
        errors: ["id: id deve ser um numero"],
      });
    });
  });
});
