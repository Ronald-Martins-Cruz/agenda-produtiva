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
// O usuario 2 da massa esta inativo (a sessao dele responde 401): o outro e o 4.
const outroUsuario = 4;
const sono = 2;

type Resultado = { status: number; corpo: unknown };
type MetaHttp = { id: number; de: string; ate: string | null; valores: unknown[] };

describe("MetaControlador", () => {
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
      resposta.status === 204 ? null : await resposta.json().catch(() => null);

    return { status: resposta.status, corpo: corpoResposta };
  }

  async function criarSemanal(hoje: string, categoriaId: number | null = null): Promise<MetaHttp> {
    const { corpo } = await chamar("POST", `/metas?hoje=${hoje}`, {
      categoriaId,
      medida: "vezes",
      periodo: "semanal",
      valor: 3,
    });
    return corpo as MetaHttp;
  }

  describe("rotas de metas", () => {
    it("GET /metas sem sessao responde 401", async () => {
      const { status } = await chamar("GET", "/metas", undefined, null);

      expect(status).toBe(401);
    });

    it("POST /metas?hoje cria e responde 201 com a meta, sem alteracaoId; sem hoje, 422", async () => {
      const { status, corpo } = await chamar("POST", "/metas?hoje=2026-11-04", {
        categoriaId: sono,
        medida: "horas",
        periodo: "semanal",
        valor: 600,
      });
      const semHoje = await chamar("POST", "/metas", {
        categoriaId: null,
        medida: "vezes",
        periodo: "semanal",
        valor: 3,
      });

      expect(status).toBe(201);
      expect(corpo).toEqual({
        id: expect.any(Number) as number,
        categoriaId: sono,
        medida: "horas",
        periodo: "semanal",
        de: "2026-11-01",
        ate: null,
        valores: [{ desde: "2026-11-01", valor: 600 }],
      });
      expect(semHoje).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: ["hoje: hoje deve ser uma data no formato AAAA-MM-DD"],
        },
      });
    });

    it("GET /metas lista as metas do usuario com 200", async () => {
      const meta = await criarSemanal("2026-11-04");

      // Fase 57: a lista exige o agora (o hoje e a hora) e traz o progresso de cada meta.
      const { status, corpo } = await chamar("GET", "/metas?hoje=2026-11-04&hora=10:00");

      expect(status).toBe(200);
      expect(corpo).toContainEqual(
        expect.objectContaining({
          ...meta,
          situacao: "em_andamento",
          periodoAtual: expect.objectContaining({ de: "2026-11-01", ate: "2026-11-07", valor: 3 }) as unknown,
          historico: [],
        }),
      );
    });

    it("GET /metas sem hoje e sem hora responde 422", async () => {
      const resultado = await chamar("GET", "/metas");

      expect(resultado).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: [
            "hoje: hoje deve ser uma data no formato AAAA-MM-DD",
            "hora: hora deve ser um texto no formato HH:mm",
          ],
        },
      });
    });

    it("GET /metas sem a hora, ou com a hora fora do formato HH:mm, responde 422", async () => {
      const semHora = await chamar("GET", "/metas?hoje=2026-11-04");
      const foraDoFormato = await chamar("GET", "/metas?hoje=2026-11-04&hora=10:5");

      expect(semHora).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: ["hora: hora deve ser um texto no formato HH:mm"],
        },
      });
      expect(foraDoFormato).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: ["hora: hora deve estar no formato HH:mm"],
        },
      });
    });

    it("GET /metas e GET /metas/semana contam so o que ja terminou na hora: a semana do design 4.1 as 10:00 e as 14:30 de terca", async () => {
      // Todas as tarefas do usuario 1, na semana do design 4.1 (010-tarefas.sql).
      const { corpo: criada } = await chamar("POST", "/metas?hoje=2026-10-06", {
        categoriaId: null,
        medida: "produtividade",
        periodo: "fixo",
        valor: 80,
        de: "2026-10-04",
        ate: "2026-10-10",
      });
      const id = (criada as MetaHttp).id;
      type ComProgresso = { id: number; periodoAtual?: unknown; progresso?: unknown };
      const daLista = async (consulta: string) =>
        ((await chamar("GET", `/metas?${consulta}`)).corpo as ComProgresso[]).find((m) => m.id === id);
      const daSemana = async (consulta: string) =>
        ((await chamar("GET", `/metas/semana?data=2026-10-06&${consulta}`)).corpo as ComProgresso[]).find(
          (m) => m.id === id,
        );
      const progresso = (numero: number) => ({
        de: "2026-10-04",
        ate: "2026-10-10",
        valor: 80,
        numero,
        veredito: "em_andamento",
      });

      // As 10:00 so terminaram a A (concluida) e a B: 5 de 8, 62%. As 14:30, a
      // D tambem: 5 de 10, 50%.
      expect((await daLista("hoje=2026-10-06&hora=10:00"))?.periodoAtual).toEqual(progresso(62));
      expect((await daLista("hoje=2026-10-06&hora=14:30"))?.periodoAtual).toEqual(progresso(50));
      expect((await daSemana("hoje=2026-10-06&hora=10:00"))?.progresso).toEqual(progresso(62));
      expect((await daSemana("hoje=2026-10-06&hora=14:30"))?.progresso).toEqual(progresso(50));
    });

    it("GET /metas/semana?data&hoje&hora responde 200 com as metas da semana; sem sessao, 401; sem data ou sem hora, 422", async () => {
      const { corpo: criada } = await chamar(
        "POST",
        "/metas?hoje=2026-11-04",
        { categoriaId: null, medida: "vezes", periodo: "semanal", valor: 7 },
        outroUsuario,
      );

      const resposta = await chamar(
        "GET",
        "/metas/semana?data=2026-11-03&hoje=2026-11-04&hora=10:00",
        undefined,
        outroUsuario,
      );
      const antes = await chamar(
        "GET",
        "/metas/semana?data=2026-10-28&hoje=2026-11-04&hora=10:00",
        undefined,
        outroUsuario,
      );
      const semSessao = await chamar(
        "GET",
        "/metas/semana?data=2026-11-03&hoje=2026-11-04&hora=10:00",
        undefined,
        null,
      );
      const semData = await chamar("GET", "/metas/semana?hoje=2026-11-04&hora=10:00");
      const semHora = await chamar("GET", "/metas/semana?data=2026-11-03&hoje=2026-11-04");
      const horaForaDoFormato = await chamar("GET", "/metas/semana?data=2026-11-03&hoje=2026-11-04&hora=25:00");

      expect(resposta).toEqual({
        status: 200,
        corpo: [
          {
            ...(criada as MetaHttp),
            progresso: {
              de: "2026-11-01",
              ate: "2026-11-07",
              valor: 7,
              numero: 0,
              veredito: "em_andamento",
            },
          },
        ],
      });
      expect(antes).toEqual({ status: 200, corpo: [] });
      expect(semSessao.status).toBe(401);
      expect(semData).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: ["data: data deve ser uma data no formato AAAA-MM-DD"],
        },
      });
      expect(semHora).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: ["hora: hora deve ser um texto no formato HH:mm"],
        },
      });
      expect(horaForaDoFormato).toEqual({
        status: 422,
        corpo: {
          codigo: "EntradaInvalidaException",
          errors: ["hora: hora deve estar no formato HH:mm"],
        },
      });
    });

    it("PATCH /metas/:id?hoje muda o valor e responde 200", async () => {
      const meta = await criarSemanal("2026-11-04");

      const { status, corpo } = await chamar("PATCH", `/metas/${meta.id}?hoje=2026-11-11`, {
        valor: 4,
      });

      expect(status).toBe(200);
      expect(corpo).toEqual(
        expect.objectContaining({
          id: meta.id,
          valores: [
            { desde: "2026-11-01", valor: 3 },
            { desde: "2026-11-08", valor: 4 },
          ],
        }),
      );
    });

    it("POST /metas/:id/encerrar?hoje responde 200 na antiga e 409 na desta semana", async () => {
      const antiga = await criarSemanal("2026-10-14");
      const nova = await criarSemanal("2026-11-04");

      const encerrada = await chamar("POST", `/metas/${antiga.id}/encerrar?hoje=2026-11-04`);
      const recusada = await chamar("POST", `/metas/${nova.id}/encerrar?hoje=2026-11-04`);

      expect(encerrada.status).toBe(200);
      expect(encerrada.corpo).toEqual(
        expect.objectContaining({ id: antiga.id, de: "2026-10-11", ate: "2026-10-31" }),
      );
      expect(recusada).toEqual({
        status: 409,
        corpo: {
          codigo: "RegraNegocioException",
          errors: ["A meta começou nesta semana e não pode ser encerrada: exclua-a."],
        },
      });
    });

    it("DELETE /metas/:id responde 204, e a meta de outro usuario, 404", async () => {
      const meta = await criarSemanal("2026-11-04");
      const doOutro = (
        await chamar(
          "POST",
          "/metas?hoje=2026-11-04",
          { categoriaId: null, medida: "vezes", periodo: "semanal", valor: 3 },
          outroUsuario,
        )
      ).corpo as MetaHttp;

      const excluida = await chamar("DELETE", `/metas/${meta.id}`);
      const alheia = await chamar("DELETE", `/metas/${doOutro.id}`);

      expect(excluida).toEqual({ status: 204, corpo: null });
      expect(alheia).toEqual({
        status: 404,
        corpo: { codigo: "NaoEncontradoException", errors: ["Meta nao encontrada"] },
      });
    });

    it("DELETE /categorias/:id da categoria alvo de uma meta responde 409", async () => {
      const criada = await chamar("POST", "/categorias", { nome: "Alvo via HTTP", cor: "roxo" });
      const categoriaId = (criada.corpo as { id: number }).id;
      await criarSemanal("2026-11-04", categoriaId);

      const { status, corpo } = await chamar("DELETE", `/categorias/${categoriaId}`);

      expect(status).toBe(409);
      expect(corpo).toEqual({
        codigo: "RegraNegocioException",
        errors: ["Não é possível excluir uma categoria com metas."],
      });
    });
  });
});
