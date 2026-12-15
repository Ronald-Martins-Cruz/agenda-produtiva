import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

const usuario = 1;
const regraDiaria = "FREQ=DAILY;INTERVAL=1;WKST=SU";

type ErroPg = { code?: string; constraint?: string };

/**
 * O schema da migracao 015: `peso` em `tarefa`, `ocorrencia` e `item_backlog`
 * aceita decimais positivos sem limite superior e recusa zero, negativo,
 * infinito e NaN.
 */
describe("015-peso-decimal", () => {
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

  function exigirPool(): Pool {
    if (!pool) {
      throw new Error("Pool PostgreSQL nao inicializado");
    }

    return pool;
  }

  async function erroAoExecutar(sql: string, valores: unknown[]): Promise<ErroPg | undefined> {
    return exigirPool()
      .query(sql, valores)
      .then(
        () => undefined,
        (erro: unknown) => erro as ErroPg,
      );
  }

  describe("tarefa", () => {
    it("aceita peso decimal e alto, e recusa zero, negativo, infinito e NaN", async () => {
      const { rows } = await exigirPool().query<{ peso: number }>(
        `insert into tarefa (usuario_id, titulo, data, peso, categoria_id)
         values ($1, 'Decimal', '2028-02-01', $2,
           (select id from categoria where usuario_id = $1 and nome = 'Trabalho'))
         returning peso`,
        [usuario, 1000.25],
      );
      expect(rows[0]?.peso).toBe(1000.25);

      for (const invalido of [0, -1, Number.POSITIVE_INFINITY, Number.NaN]) {
        const erro = await erroAoExecutar(
          `insert into tarefa (usuario_id, titulo, data, peso, categoria_id)
           values ($1, 'Invalido', '2028-02-01', $2,
             (select id from categoria where usuario_id = $1 and nome = 'Trabalho'))`,
          [usuario, invalido],
        );
        expect(erro).toEqual(
          expect.objectContaining({ code: "23514", constraint: "tarefa_peso_valido" }),
        );
      }
    });
  });

  describe("ocorrencia", () => {
    it("aceita peso decimal e alto na editada, e recusa zero ou negativo", async () => {
      const { rows: serie } = await exigirPool().query<{ id: string; categoria_id: string }>(
        `insert into tarefa (usuario_id, titulo, data, regra, categoria_id)
         values ($1, 'Serie decimal', '2028-02-01', $2,
           (select id from categoria where usuario_id = $1 and nome = 'Trabalho'))
         returning id, categoria_id`,
        [usuario, regraDiaria],
      );
      const id = Number(serie[0]?.id);
      const categoriaId = Number(serie[0]?.categoria_id);

      const { rows } = await exigirPool().query<{ peso: number }>(
        `insert into ocorrencia (tarefa_id, data_original, editada, titulo, descricao, data, peso, categoria_id)
         values ($1, '2028-02-02', true, 'Editada', '', '2028-02-02', $2, $3)
         returning peso`,
        [id, 0.375, categoriaId],
      );
      expect(rows[0]?.peso).toBe(0.375);

      const erro = await erroAoExecutar(
        `insert into ocorrencia (tarefa_id, data_original, editada, titulo, descricao, data, peso, categoria_id)
         values ($1, '2028-02-03', true, 'Invalida', '', '2028-02-03', $2, $3)`,
        [id, 0, categoriaId],
      );
      expect(erro).toEqual(
        expect.objectContaining({ code: "23514", constraint: "ocorrencia_peso_valido" }),
      );
    });
  });

  describe("item_backlog", () => {
    it("aceita peso decimal e alto, e recusa zero ou negativo", async () => {
      const { rows } = await exigirPool().query<{ peso: number }>(
        `insert into item_backlog (usuario_id, titulo, peso, categoria_id, ordem)
         values ($1, 'Item decimal', $2,
           (select id from categoria where usuario_id = $1 and nome = 'Trabalho'), 999)
         returning peso`,
        [usuario, 250.5],
      );
      expect(rows[0]?.peso).toBe(250.5);

      const erro = await erroAoExecutar(
        `insert into item_backlog (usuario_id, titulo, peso, categoria_id, ordem)
         values ($1, 'Item invalido', $2,
           (select id from categoria where usuario_id = $1 and nome = 'Trabalho'), 1000)`,
        [usuario, -0.5],
      );
      expect(erro).toEqual(
        expect.objectContaining({ code: "23514", constraint: "item_backlog_peso_valido" }),
      );
    });
  });
});
