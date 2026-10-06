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

// Ancorado na massa de api/sql/teste/005-usuarios-login.sql e 010-tarefas.sql.
const usuario = 1;
const idTarefaDoOutroUsuario = 100;

type Resultado = { status: number; corpo: unknown };

describe("TarefaControlador", () => {
  let pool: Pool | undefined;
  let servidor: Server | undefined;
  let baseUrl = "";
  let cookie = "";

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

  describe("rotas", () => {
    it.each([
      ["GET", "/ocorrencias?de=2026-10-01&ate=2026-10-31"],
      ["POST", "/tarefas"],
      ["GET", "/tarefas/1"],
      ["PATCH", "/tarefas/1"],
      ["DELETE", "/tarefas/1"],
      ["PUT", "/tarefas/1/conclusao"],
    ])("%s %s sem sessao responde 401", async (metodo, caminho) => {
      const corpoDaChamada = metodo === "GET" ? undefined : {};
      const { status, corpo } = await chamar(
        metodo,
        caminho,
        corpoDaChamada,
        false,
      );

      expect(status).toBe(401);
      expect(corpo).toEqual({
        codigo: "SessaoInvalidaException",
        errors: ["Sessao invalida ou expirada"],
      });
    });

    it("cria (201), le, edita, conclui e exclui (204) uma tarefa", async () => {
      const criada = await chamar("POST", "/tarefas", {
        titulo: "  Fluxo HTTP ",
        data: "2027-05-10",
        hora: "08:15",
      });
      expect(criada.status).toBe(201);
      const { tarefa, alteracaoId } = criada.corpo as {
        tarefa: { id: number };
        alteracaoId: null;
      };
      expect(alteracaoId).toBeNull();
      expect(tarefa).toEqual({
        id: expect.any(Number) as number,
        titulo: "Fluxo HTTP",
        descricao: "",
        data: "2027-05-10",
        hora: "08:15",
        peso: 5,
        concluida: false,
        concluidaEm: null,
        repeticao: null,
      });
      const caminho = `/tarefas/${String(tarefa.id)}`;

      const lida = await chamar("GET", caminho);
      expect(lida.status).toBe(200);
      expect(lida.corpo).toEqual({ tarefa });

      const editada = await chamar("PATCH", caminho, { peso: 9 });
      expect(editada.status).toBe(200);
      expect(editada.corpo).toEqual({
        tarefa: { ...tarefa, peso: 9 },
        alteracaoId: null,
      });

      const concluida = await chamar("PUT", `${caminho}/conclusao`, {
        concluida: true,
      });
      expect(concluida.status).toBe(200);
      expect(
        (concluida.corpo as { tarefa: { concluida: boolean } }).tarefa
          .concluida,
      ).toBe(true);

      const excluida = await chamar("DELETE", caminho);
      expect(excluida.status).toBe(204);
      expect(excluida.corpo).toBeUndefined();
      expect((await chamar("GET", caminho)).status).toBe(404);
    });

    it("responde 404 com o envelope de erro para a tarefa de outro usuario, em todas as rotas", async () => {
      const caminho = `/tarefas/${String(idTarefaDoOutroUsuario)}`;
      const esperado = {
        codigo: "NaoEncontradoException",
        errors: ["Tarefa nao encontrada"],
      };

      for (const resultado of [
        await chamar("GET", caminho),
        await chamar("PATCH", caminho, { peso: 1 }),
        await chamar("PUT", `${caminho}/conclusao`, { concluida: true }),
        await chamar("DELETE", caminho),
      ]) {
        expect(resultado.status).toBe(404);
        expect(resultado.corpo).toEqual(esperado);
      }
    });

    it("responde 422 com o envelope de erro para entrada invalida", async () => {
      const { status, corpo } = await chamar("POST", "/tarefas", {
        titulo: "   ",
        data: "2026-02-30",
        peso: 11,
      });

      expect(status).toBe(422);
      expect(corpo).toEqual({
        codigo: "EntradaInvalidaException",
        errors: expect.arrayContaining([
          "titulo: titulo nao pode ser vazio",
          "data: data deve ser uma data valida no formato AAAA-MM-DD",
          "peso: peso deve ser no maximo 10",
        ]) as string[],
      });
    });

    it("lista as ocorrencias do intervalo como array de objetos", async () => {
      const { status, corpo } = await chamar(
        "GET",
        "/ocorrencias?de=2026-10-05&ate=2026-10-05",
      );

      expect(status).toBe(200);
      expect(corpo).toEqual([
        {
          tarefaId: 2,
          dataOriginal: null,
          data: "2026-10-05",
          hora: null,
          titulo: "B",
          descricao: "seg 05, pendente (atrasada)",
          peso: 3,
          concluida: false,
          repetida: false,
        },
      ]);
    });

    it("responde 422 para de depois de ate", async () => {
      const { status } = await chamar(
        "GET",
        "/ocorrencias?de=2026-10-31&ate=2026-10-01",
      );

      expect(status).toBe(422);
    });
  });
});
