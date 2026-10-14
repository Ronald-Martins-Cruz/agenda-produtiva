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
// Schema descartavel para aplicar as migracoes de tarefa sobre linhas que ja
// existiam (dentro de uma transacao desfeita no fim).
const schemaDescartavel = "migracao_006_spec";

type ErroPg = { code?: string; constraint?: string };

function lerMigracao(nome: string): Promise<string> {
  return readFile(path.join(raizApi, "sql", "migracoes", nome), "utf8");
}

/**
 * O schema da migracao 006 (fase 21): o horario de termino e as regras que o
 * banco garante sozinho, sem passar pela API, e o que ela faz com as linhas
 * que ja existiam.
 */
describe("006-hora-fim", () => {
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

  async function criarSerie(): Promise<number> {
    const { rows } = await exigirPool().query<{ id: string }>(
      `insert into tarefa (usuario_id, titulo, data, regra, categoria_id)
       values ($1, 'Serie da migracao 006', '2028-03-06', $2,
         (select id from categoria where usuario_id = $1 and nome = 'Trabalho'))
       returning id`,
      [usuario, regraDiaria],
    );

    return Number(rows[0]?.id);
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

  function inserirTarefa(hora: string | null, horaFim: string | null): Promise<ErroPg | undefined> {
    return erroAoExecutar(
      `insert into tarefa (usuario_id, titulo, data, hora, hora_fim, categoria_id)
       values ($1, 'Avulsa da migracao 006', '2028-03-07', $2, $3,
         (select id from categoria where usuario_id = $1 and nome = 'Trabalho'))`,
      [usuario, hora, horaFim],
    );
  }

  async function inserirEditada(
    hora: string | null,
    horaFim: string | null,
    editada = true,
  ): Promise<ErroPg | undefined> {
    const id = await criarSerie();
    return erroAoExecutar(
      `insert into ocorrencia
         (tarefa_id, data_original, editada, titulo, descricao, data, hora, hora_fim, peso,
          categoria_id)
       values ($1, '2028-03-07', $2, $3, $4, $5, $6, $7, $8,
         case when $2 then (select categoria_id from tarefa where id = $1) end)`,
      editada
        ? [id, true, "Editada", "", "2028-03-08", hora, horaFim, 4]
        : [id, false, null, null, null, hora, horaFim, null],
    );
  }

  function violou(constraint: string): unknown {
    return expect.objectContaining({ code: "23514", constraint });
  }

  describe("tarefa", () => {
    it("recusa o termino sem a hora", async () => {
      expect(await inserirTarefa(null, "10:00")).toEqual(violou("tarefa_hora_fim_com_hora"));
    });

    it("recusa a hora sem o termino", async () => {
      expect(await inserirTarefa("09:00", null)).toEqual(violou("tarefa_hora_fim_com_hora"));
    });

    it("recusa o termino igual a hora", async () => {
      expect(await inserirTarefa("09:00", "09:00")).toEqual(
        violou("tarefa_hora_fim_diferente"),
      );
    });

    it("aceita o dia inteiro sem os dois e o termino no dia seguinte (23:00 - 07:00)", async () => {
      expect(await inserirTarefa(null, null)).toBeUndefined();
      expect(await inserirTarefa("23:00", "07:00")).toBeUndefined();
    });
  });

  describe("ocorrencia", () => {
    // A 003 obriga a hora nula na linha nao editada; o termino sem hora cai
    // na restricao da 006, sem que ela reescreva o check da 003.
    it("recusa o termino numa linha com editada falsa", async () => {
      expect(await inserirEditada(null, "10:00", false)).toEqual(
        violou("ocorrencia_hora_fim_com_hora"),
      );
    });

    it("recusa a editada com a hora e sem o termino", async () => {
      expect(await inserirEditada("09:00", null)).toEqual(
        violou("ocorrencia_hora_fim_com_hora"),
      );
    });

    it("recusa a editada com o termino e sem a hora", async () => {
      expect(await inserirEditada(null, "10:00")).toEqual(
        violou("ocorrencia_hora_fim_com_hora"),
      );
    });

    it("recusa o termino igual a hora", async () => {
      expect(await inserirEditada("09:00", "09:00")).toEqual(
        violou("ocorrencia_hora_fim_diferente"),
      );
    });

    it("aceita a editada de dia inteiro e a que termina no dia seguinte", async () => {
      expect(await inserirEditada(null, null)).toBeUndefined();
      expect(await inserirEditada("22:30", "01:15")).toBeUndefined();
    });
  });

  describe("migracao", () => {
    it("da as linhas que ja existiam a hora mais 1 h, dando a volta na meia-noite, e apaga o diario", async () => {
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
             (1, $1, 'Com hora', '2028-03-06', '09:15', null),
             (2, $1, 'Tarde da noite', '2028-03-06', '23:30', null),
             (3, $1, 'Dia inteiro', '2028-03-06', null, null),
             (4, $1, 'Serie', '2028-03-06', '07:00', $2)`,
          [usuario, regraDiaria],
        );
        await cliente.query(
          `insert into ocorrencia
             (tarefa_id, data_original, excluida, concluida_em, editada, titulo, descricao, data, hora, peso)
           values
             (4, '2028-03-07', false, null, true, 'Movida', '', '2028-03-09', '23:45', 3),
             (4, '2028-03-08', false, null, true, 'Dia inteiro', '', '2028-03-08', null, 3),
             (4, '2028-03-10', false, '2028-03-10 12:00:00+00', false, null, null, null, null, null)`,
        );
        await cliente.query(
          "insert into alteracao (usuario_id, criada_em, antes) values ($1, now(), '{}')",
          [usuario],
        );

        await cliente.query(await lerMigracao("006-hora-fim.sql"));

        const tarefas = await cliente.query<{ id: string; hora_fim: string | null }>(
          "select id, to_char(hora_fim, 'HH24:MI') as hora_fim from tarefa order by id",
        );
        const ocorrencias = await cliente.query<{ data_original: string; hora_fim: string | null }>(
          `select to_char(data_original, 'YYYY-MM-DD') as data_original,
                  to_char(hora_fim, 'HH24:MI') as hora_fim
           from ocorrencia order by data_original`,
        );
        const diario = await cliente.query<{ total: string }>(
          "select count(*) as total from alteracao",
        );

        expect(tarefas.rows).toEqual([
          { id: "1", hora_fim: "10:15" },
          { id: "2", hora_fim: "00:30" },
          { id: "3", hora_fim: null },
          { id: "4", hora_fim: "08:00" },
        ]);
        expect(ocorrencias.rows).toEqual([
          { data_original: "2028-03-07", hora_fim: "00:45" },
          { data_original: "2028-03-08", hora_fim: null },
          { data_original: "2028-03-10", hora_fim: null },
        ]);
        expect(diario.rows[0]?.total).toBe("0");
      } finally {
        await cliente.query("rollback");
        cliente.release();
      }
    });
  });
});
