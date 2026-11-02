import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool, type PoolClient } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

// Usuario 1 da massa (api/sql/teste/005-usuarios-login.sql). As linhas daqui
// ficam em 2028, longe de qualquer listagem ancorada na massa.
const usuario = 1;
const regraDiaria = "FREQ=DAILY;INTERVAL=1;WKST=SU";
const CONCLUIDA_EM = "2028-04-03T12:00:00.000Z";
// Schema descartavel para aplicar a 014 sobre linhas que ja existiam (dentro
// de uma transacao desfeita no fim).
const schemaDescartavel = "migracao_014_spec";

type ErroPg = { code?: string; constraint?: string };

function lerMigracao(nome: string): Promise<string> {
  return readFile(path.join(raizApi, "sql", "migracoes", nome), "utf8");
}

/**
 * O schema da migracao 014 (fase 55): o tempo realizado
 * (`minutos_realizados`) e o que o banco garante sozinho, sem passar pela
 * API: de 1 a 1439 minutos, so com a conclusao, e na `tarefa` so na avulsa. A
 * migracao so acrescenta.
 */
describe("014-tempo-realizado", () => {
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

  /** Uma tarefa das 09:00 as 10:00, avulsa ou serie, concluida ou nao. */
  function inserirTarefa({
    regra = null,
    concluidaEm = CONCLUIDA_EM,
    minutos,
  }: {
    regra?: string | null;
    concluidaEm?: string | null;
    minutos: number | null;
  }): Promise<ErroPg | undefined> {
    return erroAoExecutar(
      `insert into tarefa
         (usuario_id, titulo, data, hora, hora_fim, regra, concluida_em, minutos_realizados,
          categoria_id)
       values ($1, 'Tarefa da migracao 014', '2028-04-03', '09:00', '10:00', $2, $3, $4,
         (select id from categoria where usuario_id = $1 and nome = 'Trabalho'))`,
      [usuario, regra, concluidaEm, minutos],
    );
  }

  /** A linha de uma ocorrencia de uma serie nova, concluida ou nao. */
  async function inserirOcorrencia(
    concluidaEm: string | null,
    minutos: number | null,
  ): Promise<ErroPg | undefined> {
    const { rows } = await exigirPool().query<{ id: string }>(
      `insert into tarefa (usuario_id, titulo, data, hora, hora_fim, regra, categoria_id)
       values ($1, 'Serie da migracao 014', '2028-04-03', '09:00', '10:00', $2,
         (select id from categoria where usuario_id = $1 and nome = 'Trabalho'))
       returning id`,
      [usuario, regraDiaria],
    );
    return erroAoExecutar(
      `insert into ocorrencia (tarefa_id, data_original, concluida_em, minutos_realizados)
       values ($1, '2028-04-04', $2, $3)`,
      [Number(rows[0]?.id), concluidaEm, minutos],
    );
  }

  function violou(constraint: string): unknown {
    return expect.objectContaining({ code: "23514", constraint });
  }

  describe("tarefa", () => {
    it("recusa o tempo na tarefa nao concluida", async () => {
      expect(await inserirTarefa({ concluidaEm: null, minutos: 50 })).toEqual(
        violou("tarefa_minutos_realizados_concluida"),
      );
    });

    it("recusa o tempo fora de 1 a 1439 minutos", async () => {
      expect(await inserirTarefa({ minutos: 0 })).toEqual(
        violou("tarefa_minutos_realizados_concluida"),
      );
      expect(await inserirTarefa({ minutos: 1440 })).toEqual(
        violou("tarefa_minutos_realizados_concluida"),
      );
    });

    it("recusa o tempo na serie", async () => {
      expect(await inserirTarefa({ regra: regraDiaria, concluidaEm: null, minutos: 50 })).toEqual(
        expect.objectContaining({ code: "23514" }),
      );
      expect(await inserirTarefa({ regra: regraDiaria, minutos: 50 })).toEqual(
        violou("tarefa_minutos_realizados_so_avulsa"),
      );
    });

    it("aceita a avulsa concluida com 1 e com 1439 minutos, e sem tempo", async () => {
      expect(await inserirTarefa({ minutos: 1 })).toBeUndefined();
      expect(await inserirTarefa({ minutos: 1439 })).toBeUndefined();
      expect(await inserirTarefa({ minutos: null })).toBeUndefined();
      expect(await inserirTarefa({ concluidaEm: null, minutos: null })).toBeUndefined();
    });
  });

  describe("ocorrencia", () => {
    it("recusa o tempo na ocorrencia nao concluida", async () => {
      expect(await inserirOcorrencia(null, 50)).toEqual(
        violou("ocorrencia_minutos_realizados_concluida"),
      );
    });

    it("recusa o tempo fora de 1 a 1439 minutos", async () => {
      expect(await inserirOcorrencia(CONCLUIDA_EM, 0)).toEqual(
        violou("ocorrencia_minutos_realizados_concluida"),
      );
      expect(await inserirOcorrencia(CONCLUIDA_EM, 1440)).toEqual(
        violou("ocorrencia_minutos_realizados_concluida"),
      );
    });

    it("aceita a concluida com tempo e sem ele", async () => {
      expect(await inserirOcorrencia(CONCLUIDA_EM, 1)).toBeUndefined();
      expect(await inserirOcorrencia(CONCLUIDA_EM, 1439)).toBeUndefined();
      expect(await inserirOcorrencia(CONCLUIDA_EM, null)).toBeUndefined();
    });
  });

  describe("migracao", () => {
    it("so acrescenta: as linhas que ja existiam ficam, sem tempo, e o diario fica", async () => {
      const cliente: PoolClient = await exigirPool().connect();
      try {
        await cliente.query("begin");
        // As tabelas de tarefa nascem no schema descartavel; o `usuario` e o
        // do banco de testes (o search_path cai nele).
        await cliente.query(`create schema ${schemaDescartavel}`);
        await cliente.query(`set local search_path to ${schemaDescartavel}, public`);
        for (const nome of ["002-tarefa.sql", "003-ocorrencia.sql", "004-alteracao.sql"]) {
          await cliente.query(await lerMigracao(nome));
        }
        await cliente.query(
          `insert into tarefa (id, usuario_id, titulo, data, hora, regra, concluida_em)
           values
             (1, $1, 'Concluida', '2028-04-03', '09:00', null, $3),
             (2, $1, 'Pendente', '2028-04-03', null, null, null),
             (3, $1, 'Serie', '2028-04-03', '09:00', $2, null)`,
          [usuario, regraDiaria, CONCLUIDA_EM],
        );
        await cliente.query(
          "insert into ocorrencia (tarefa_id, data_original, concluida_em) values (3, '2028-04-04', $1)",
          [CONCLUIDA_EM],
        );
        await cliente.query(
          "insert into alteracao (usuario_id, criada_em, antes) values ($1, now(), '{}')",
          [usuario],
        );

        await cliente.query(await lerMigracao("014-tempo-realizado.sql"));

        const tarefas = await cliente.query<{ id: string; minutos_realizados: number | null }>(
          "select id, minutos_realizados from tarefa order by id",
        );
        const ocorrencias = await cliente.query<{ minutos_realizados: number | null }>(
          "select minutos_realizados from ocorrencia",
        );
        const diario = await cliente.query<{ total: string }>(
          "select count(*) as total from alteracao",
        );

        expect(tarefas.rows).toEqual([
          { id: "1", minutos_realizados: null },
          { id: "2", minutos_realizados: null },
          { id: "3", minutos_realizados: null },
        ]);
        expect(ocorrencias.rows).toEqual([{ minutos_realizados: null }]);
        expect(diario.rows[0]?.total).toBe("1");
      } finally {
        await cliente.query("rollback");
        cliente.release();
      }
    });
  });
});
