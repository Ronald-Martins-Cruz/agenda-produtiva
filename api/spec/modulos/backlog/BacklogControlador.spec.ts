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

const usuario = 1;
const saude = 1;

type Resultado = { status: number; corpo: unknown };

describe("BacklogControlador", () => {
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
    caminho: string,
    corpo?: unknown,
    usuarioId: number | null = usuario,
  ): Promise<Resultado> {
    const resposta = await fetch(`${baseUrl}${caminho}`, {
      method: metodo,
      headers: {
        ...(corpo !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(usuarioId !== null ? { Cookie: cookieDe(usuarioId) } : {}),
      },
      ...(corpo !== undefined ? { body: JSON.stringify(corpo) } : {}),
    });

    const corpoResposta: unknown =
      resposta.status === 204
        ? null
        : await resposta.json().catch(() => null);

    return { status: resposta.status, corpo: corpoResposta };
  }

  async function criarItem(titulo: string): Promise<number> {
    const { corpo } = await chamar("POST", "/backlog/itens", { titulo, categoriaId: saude });
    return (corpo as { id: number }).id;
  }

  describe("rotas de backlog", () => {
    it("GET /backlog sem sessao responde 401", async () => {
      const { status } = await chamar("GET", "/backlog", undefined, null);
      expect(status).toBe(401);
    });

    it("POST /backlog/itens cria item e responde 201", async () => {
      const { status, corpo } = await chamar("POST", "/backlog/itens", {
        titulo: "Item via HTTP",
        categoriaId: saude,
      });

      expect(status).toBe(201);
      expect(corpo).toEqual(
        expect.objectContaining({
          id: expect.any(Number) as number,
          titulo: "Item via HTTP",
          categoriaId: saude,
          situacao: "quadro",
        }),
      );
    });

    it("GET /backlog lista colunas com 200", async () => {
      const { status, corpo } = await chamar("GET", "/backlog");
      expect(status).toBe(200);
      expect(Array.isArray(corpo)).toBe(true);
    });

    it("GET /backlog com ?incluirConcluidos=false&incluirDescartados=false omite as listas", async () => {
      const { status, corpo } = await chamar(
        "GET",
        "/backlog?incluirConcluidos=false&incluirDescartados=false",
      );
      expect(status).toBe(200);
      const colunas = corpo as { concluidos?: unknown[]; descartados?: unknown[] }[];
      expect(colunas.length).toBeGreaterThan(0);
      for (const col of colunas) {
        expect(col.concluidos).toBeUndefined();
        expect(col.descartados).toBeUndefined();
      }
    });

    it("GET /backlog com ?incluirConcluidos=sim responde 422", async () => {
      const { status, corpo } = await chamar("GET", "/backlog?incluirConcluidos=sim");

      expect(status).toBe(422);
      expect(corpo).toEqual({
        codigo: "EntradaInvalidaException",
        errors: ["incluirConcluidos: deve ser verdadeiro ou falso"],
      });
    });

    it("PATCH /backlog/itens/:id atualiza item com 200", async () => {
      const criado = await chamar("POST", "/backlog/itens", {
        titulo: "Item para editar",
        categoriaId: saude,
      });
      const id = (criado.corpo as { id: number }).id;

      const { status, corpo } = await chamar("PATCH", `/backlog/itens/${id}`, {
        titulo: "Item editado via HTTP",
      });

      expect(status).toBe(200);
      expect(corpo).toEqual(
        expect.objectContaining({
          id,
          titulo: "Item editado via HTTP",
        }),
      );
    });

    it("POST /backlog/reordenar responde 204", async () => {
      const criado = await chamar("POST", "/backlog/itens", {
        titulo: "Item para reordenar",
        categoriaId: saude,
      });
      const id = (criado.corpo as { id: number }).id;

      const { status } = await chamar("POST", "/backlog/reordenar", {
        itens: [{ id, categoriaId: saude, ordem: 5 }],
      });

      expect(status).toBe(204);
    });

    it("POST /backlog/itens/:id/descartar e restaurar respondem 200", async () => {
      const criado = await chamar("POST", "/backlog/itens", {
        titulo: "Item para descartar e restaurar",
        categoriaId: saude,
      });
      const id = (criado.corpo as { id: number }).id;

      const descartado = await chamar("POST", `/backlog/itens/${id}/descartar`);
      expect(descartado.status).toBe(200);
      expect(descartado.corpo).toEqual(
        expect.objectContaining({
          id,
          situacao: "descartado",
        }),
      );

      const restaurado = await chamar("POST", `/backlog/itens/${id}/restaurar`);
      expect(restaurado.status).toBe(200);
      expect(restaurado.corpo).toEqual(
        expect.objectContaining({
          id,
          situacao: "quadro",
        }),
      );
    });

    it("POST /backlog/itens/:id/agendar responde 201 com a tarefa ligada e o alteracaoId; o segundo, 409", async () => {
      const id = await criarItem("Item para agendar via HTTP");

      const { status, corpo } = await chamar("POST", `/backlog/itens/${id}/agendar`, {
        data: "2026-11-20",
        hora: "10:00",
        horaFim: "11:00",
      });
      const segundo = await chamar("POST", `/backlog/itens/${id}/agendar`, { data: "2026-11-21" });

      expect(status).toBe(201);
      expect(corpo).toEqual({
        tarefa: expect.objectContaining({
          titulo: "Item para agendar via HTTP",
          data: "2026-11-20",
          hora: "10:00",
          horaFim: "11:00",
          itemBacklogId: id,
          origemBacklog: { id, criadoEm: expect.any(String) as string },
        }) as unknown,
        alteracaoId: expect.any(Number) as number,
      });
      expect(segundo).toEqual({
        status: 409,
        corpo: {
          codigo: "RegraNegocioException",
          errors: ["O item já possui uma tarefa agendada pendente."],
        },
      });
    });

    it("GET /backlog/itens/:id?hoje responde 200 com a situacao, a tarefa agendada e o historico; sem hoje, 422", async () => {
      const id = await criarItem("Item para detalhar via HTTP");
      const agendado = await chamar("POST", `/backlog/itens/${id}/agendar`, { data: "2026-11-02" });
      const tarefaId = (agendado.corpo as { tarefa: { id: number } }).tarefa.id;

      const { status, corpo } = await chamar("GET", `/backlog/itens/${id}?hoje=2026-11-03`);
      const semHoje = await chamar("GET", `/backlog/itens/${id}`);

      expect(status).toBe(200);
      expect(corpo).toEqual(
        expect.objectContaining({
          id,
          situacaoAgendamento: "atrasado",
          tarefaAgendada: { id: tarefaId, data: "2026-11-02", hora: null, horaFim: null },
          ultimaNaoFeita: null,
          historico: [
            {
              id: tarefaId,
              data: "2026-11-02",
              hora: null,
              horaFim: null,
              peso: 5,
              situacao: "atrasada",
              concluidaEm: null,
              naoFeitaEm: null,
            },
          ],
        }),
      );
      expect(semHoje).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: ["hoje: hoje deve ser uma data no formato AAAA-MM-DD"],
        },
      });
    });

    it("GET /backlog?hoje traz a situacao do agendamento em cada item", async () => {
      const id = await criarItem("Item da coluna com hoje");

      const { status, corpo } = await chamar("GET", "/backlog?hoje=2026-11-03");

      expect(status).toBe(200);
      const itens = (corpo as { itens: { id: number }[] }[]).flatMap((coluna) => coluna.itens);
      expect(itens).toContainEqual(
        expect.objectContaining({
          id,
          situacaoAgendamento: "sem_agenda",
          tarefaAgendada: null,
          ultimaNaoFeita: null,
        }),
      );
    });

    it("POST /backlog/itens/:id/reagendar-atrasada?hoje responde 201 com a tarefa nova", async () => {
      const id = await criarItem("Item atrasado via HTTP");
      await chamar("POST", `/backlog/itens/${id}/agendar`, { data: "2026-11-01" });

      const { status, corpo } = await chamar(
        "POST",
        `/backlog/itens/${id}/reagendar-atrasada?hoje=2026-11-03`,
        { data: "2026-11-05" },
      );

      expect(status).toBe(201);
      expect(corpo).toEqual({
        tarefa: expect.objectContaining({ data: "2026-11-05", itemBacklogId: id }) as unknown,
        alteracaoId: expect.any(Number) as number,
      });
    });

    it("POST /backlog/itens/:id/concluir?hoje responde 200 com o alteracaoId; sem hoje, 422", async () => {
      const id = await criarItem("Item concluido via HTTP");

      const semHoje = await chamar("POST", `/backlog/itens/${id}/concluir`);
      const { status, corpo } = await chamar("POST", `/backlog/itens/${id}/concluir?hoje=2026-11-03`);

      expect(semHoje.status).toBe(422);
      expect(status).toBe(200);
      expect(corpo).toEqual({ alteracaoId: expect.any(Number) as number });
    });

    it("PUT /tarefas/:id/nao-feita que desmarcaria uma segunda pendente do item responde 409", async () => {
      const id = await criarItem("Item com a tentativa desmarcada");
      const primeira = await chamar("POST", `/backlog/itens/${id}/agendar`, { data: "2026-11-01" });
      await chamar("POST", `/backlog/itens/${id}/reagendar-atrasada?hoje=2026-11-03`, {
        data: "2026-11-06",
      });
      const tarefaId = (primeira.corpo as { tarefa: { id: number } }).tarefa.id;

      const { status, corpo } = await chamar("PUT", `/tarefas/${tarefaId}/nao-feita`, {
        naoFeita: false,
      });

      expect(status).toBe(409);
      expect(corpo).toEqual(
        expect.objectContaining({ errors: ["O item já possui uma tarefa agendada pendente."] }),
      );
    });

    it("DELETE /backlog/itens/:id remove e responde 200 com alteracaoId", async () => {
      const criado = await chamar("POST", "/backlog/itens", {
        titulo: "Item para excluir",
        categoriaId: saude,
      });
      const id = (criado.corpo as { id: number }).id;

      const excluido = await chamar("DELETE", `/backlog/itens/${id}`);
      expect(excluido.status).toBe(200);
      expect(excluido.corpo).toEqual(
        expect.objectContaining({
          alteracaoId: expect.any(Number) as number,
        }),
      );
    });
  });
});
