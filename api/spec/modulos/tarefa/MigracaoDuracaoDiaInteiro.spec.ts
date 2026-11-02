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
// Schema descartavel para aplicar a 012 sobre linhas que ja existiam (dentro
// de uma transacao desfeita no fim).
const schemaDescartavel = "migracao_012_spec";

type ErroPg = { code?: string; constraint?: string };

function lerMigracao(nome: string): Promise<string> {
  return readFile(path.join(raizApi, "sql", "migracoes", nome), "utf8");
}

/**
 * O schema da migracao 012 (fase 53): a duracao da tarefa de dia inteiro
 * (`duracao_minutos`) e o que o banco garante sozinho, sem passar pela API: ela
 * so existe sem hora, de 1 a 1439 minutos. A migracao so acrescenta.
 */
describe("012-duracao-dia-inteiro", () => {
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

  async function erroAoExecutar(
    sql: string,
    valores: unknown[],
  ): Promise<ErroPg | undefined> {
    return exigirPool()
      .query(sql, valores)
      .then(
        () => undefined,
        (erro: unknown) => erro as ErroPg,
      );
  }

  function inserirTarefa(
    hora: string | null,
    duracaoMinutos: number | null,
  ): Promise<ErroPg | undefined> {
    return erroAoExecutar(
      `insert into tarefa (usuario_id, titulo, data, hora, hora_fim, duracao_minutos, categoria_id)
       values ($1, 'Tarefa da migracao 012', '2028-04-03', $2::time,
         $2::time + interval '1 hour', $3,
         (select id from categoria where usuario_id = $1 and nome = 'Trabalho'))`,
      [usuario, hora, duracaoMinutos],
    );
  }

  /** Uma linha editada de uma serie nova, com o horario e a duracao pedidos. */
  async function inserirOcorrencia(
    hora: string | null,
    duracaoMinutos: number | null,
  ): Promise<ErroPg | undefined> {
    const { rows } = await exigirPool().query<{ id: string }>(
      `insert into tarefa (usuario_id, titulo, data, regra, categoria_id)
       values ($1, 'Serie da migracao 012', '2028-04-03', $2,
         (select id from categoria where usuario_id = $1 and nome = 'Trabalho'))
       returning id`,
      [usuario, regraDiaria],
    );
    return erroAoExecutar(
      `insert into ocorrencia
         (tarefa_id, data_original, editada, titulo, descricao, data, hora, hora_fim,
          duracao_minutos, peso, categoria_id)
       values ($1, '2028-04-04', true, 'Editada', '', '2028-04-05', $2::time,
         $2::time + interval '1 hour', $3, 4,
         (select categoria_id from tarefa where id = $1))`,
      [Number(rows[0]?.id), hora, duracaoMinutos],
    );
  }

  function violou(constraint: string): unknown {
    return expect.objectContaining({ code: "23514", constraint });
  }

  describe("tarefa", () => {
    it("recusa a duracao na tarefa com hora", async () => {
      expect(await inserirTarefa("09:00", 60)).toEqual(
        violou("tarefa_duracao_minutos_dia_inteiro"),
      );
    });

    it("recusa a duracao fora de 1 a 1439 minutos", async () => {
      expect(await inserirTarefa(null, 0)).toEqual(violou("tarefa_duracao_minutos_dia_inteiro"));
      expect(await inserirTarefa(null, 1440)).toEqual(
        violou("tarefa_duracao_minutos_dia_inteiro"),
      );
    });

    it("aceita a de dia inteiro com 1 e com 1439 minutos, a sem duracao e a com hora sem ela", async () => {
      expect(await inserirTarefa(null, 1)).toBeUndefined();
      expect(await inserirTarefa(null, 1439)).toBeUndefined();
      expect(await inserirTarefa(null, null)).toBeUndefined();
      expect(await inserirTarefa("09:00", null)).toBeUndefined();
    });
  });

  describe("ocorrencia", () => {
    it("recusa a duracao na editada com hora", async () => {
      expect(await inserirOcorrencia("09:00", 60)).toEqual(
        violou("ocorrencia_duracao_minutos_dia_inteiro"),
      );
    });

    it("recusa a duracao fora de 1 a 1439 minutos", async () => {
      expect(await inserirOcorrencia(null, 0)).toEqual(
        violou("ocorrencia_duracao_minutos_dia_inteiro"),
      );
      expect(await inserirOcorrencia(null, 1440)).toEqual(
        violou("ocorrencia_duracao_minutos_dia_inteiro"),
      );
    });

    it("aceita a editada de dia inteiro com duracao e sem ela, e a com hora sem ela", async () => {
      expect(await inserirOcorrencia(null, 120)).toBeUndefined();
      expect(await inserirOcorrencia(null, null)).toBeUndefined();
      expect(await inserirOcorrencia("09:00", null)).toBeUndefined();
    });
  });

  describe("migracao", () => {
    it("so acrescenta: as linhas que ja existiam ficam, sem duracao, e o diario fica", async () => {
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
          `insert into tarefa (id, usuario_id, titulo, data, hora, regra)
           values
             (1, $1, 'Dia inteiro', '2028-04-03', null, null),
             (2, $1, 'Com hora', '2028-04-03', '09:00', null),
             (3, $1, 'Serie', '2028-04-03', null, $2)`,
          [usuario, regraDiaria],
        );
        await cliente.query(
          `insert into ocorrencia
             (tarefa_id, data_original, editada, titulo, descricao, data, peso)
           values (3, '2028-04-04', true, 'Editada', '', '2028-04-05', 4)`,
        );
        await cliente.query(
          "insert into alteracao (usuario_id, criada_em, antes) values ($1, now(), '{}')",
          [usuario],
        );

        await cliente.query(await lerMigracao("012-duracao-dia-inteiro.sql"));

        const tarefas = await cliente.query<{ id: string; duracao_minutos: number | null }>(
          "select id, duracao_minutos from tarefa order by id",
        );
        const ocorrencias = await cliente.query<{ titulo: string; duracao_minutos: number | null }>(
          "select titulo, duracao_minutos from ocorrencia",
        );
        const diario = await cliente.query<{ total: string }>(
          "select count(*) as total from alteracao",
        );

        expect(tarefas.rows).toEqual([
          { id: "1", duracao_minutos: null },
          { id: "2", duracao_minutos: null },
          { id: "3", duracao_minutos: null },
        ]);
        expect(ocorrencias.rows).toEqual([{ titulo: "Editada", duracao_minutos: null }]);
        expect(diario.rows[0]?.total).toBe("1");
      } finally {
        await cliente.query("rollback");
        cliente.release();
      }
    });
  });
});
