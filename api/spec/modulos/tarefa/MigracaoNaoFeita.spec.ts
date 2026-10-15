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
const instante = "2028-04-03T12:00:00.000Z";
// Schema descartavel para aplicar a 008 sobre linhas que ja existiam (dentro
// de uma transacao desfeita no fim).
const schemaDescartavel = "migracao_008_spec";

type ErroPg = { code?: string; constraint?: string };

function lerMigracao(nome: string): Promise<string> {
  return readFile(path.join(raizApi, "sql", "migracoes", nome), "utf8");
}

/**
 * O schema da migracao 008 (fase 33): o "Nao fiz" (`nao_feita_em`) e as regras
 * que o banco garante sozinho, sem passar pela API: ele nunca convive com a
 * conclusao e, na `tarefa`, so existe na avulsa. A migracao so acrescenta.
 */
describe("008-nao-feita", () => {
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
    regra: string | null,
    concluidaEm: string | null,
    naoFeitaEm: string | null,
  ): Promise<ErroPg | undefined> {
    return erroAoExecutar(
      `insert into tarefa (usuario_id, titulo, data, regra, concluida_em, nao_feita_em, categoria_id)
       values ($1, 'Tarefa da migracao 008', '2028-04-03', $2, $3, $4,
         (select id from categoria where usuario_id = $1 and nome = 'Trabalho'))`,
      [usuario, regra, concluidaEm, naoFeitaEm],
    );
  }

  async function inserirOcorrencia(linha: {
    excluida?: boolean;
    editada?: boolean;
    concluidaEm: string | null;
    naoFeitaEm: string | null;
  }): Promise<ErroPg | undefined> {
    const { rows } = await exigirPool().query<{ id: string }>(
      `insert into tarefa (usuario_id, titulo, data, regra, categoria_id)
       values ($1, 'Serie da migracao 008', '2028-04-03', $2,
         (select id from categoria where usuario_id = $1 and nome = 'Trabalho'))
       returning id`,
      [usuario, regraDiaria],
    );
    const editada = linha.editada ?? false;
    return erroAoExecutar(
      `insert into ocorrencia
         (tarefa_id, data_original, excluida, concluida_em, nao_feita_em, editada,
          titulo, descricao, data, peso, categoria_id)
       values ($1, '2028-04-04', $2, $3, $4, $5,
         case when $5 then 'Editada' end, case when $5 then '' end,
         case when $5 then date '2028-04-05' end, case when $5 then 4 end,
         case when $5 then (select categoria_id from tarefa where id = $1) end)`,
      [Number(rows[0]?.id), linha.excluida ?? false, linha.concluidaEm, linha.naoFeitaEm, editada],
    );
  }

  function violou(constraint: string): unknown {
    return expect.objectContaining({ code: "23514", constraint });
  }

  describe("tarefa", () => {
    it("recusa o nao fiz junto com a conclusao", async () => {
      expect(await inserirTarefa(null, instante, instante)).toEqual(
        violou("tarefa_nao_feita_sem_conclusao"),
      );
    });

    it("recusa o nao fiz na serie, como a conclusao so vale na avulsa", async () => {
      expect(await inserirTarefa(regraDiaria, null, instante)).toEqual(
        violou("tarefa_nao_feita_so_avulsa"),
      );
    });

    it("aceita a avulsa nao feita, a concluida e a pendente", async () => {
      expect(await inserirTarefa(null, null, instante)).toBeUndefined();
      expect(await inserirTarefa(null, instante, null)).toBeUndefined();
      expect(await inserirTarefa(null, null, null)).toBeUndefined();
    });
  });

  describe("ocorrencia", () => {
    it("recusa o nao fiz junto com a conclusao", async () => {
      expect(await inserirOcorrencia({ concluidaEm: instante, naoFeitaEm: instante })).toEqual(
        violou("ocorrencia_nao_feita_sem_conclusao"),
      );
    });

    it("aceita a linha so com o nao fiz, a excluida com ele e a editada com ele", async () => {
      expect(await inserirOcorrencia({ concluidaEm: null, naoFeitaEm: instante })).toBeUndefined();
      expect(
        await inserirOcorrencia({ excluida: true, concluidaEm: null, naoFeitaEm: instante }),
      ).toBeUndefined();
      expect(
        await inserirOcorrencia({ editada: true, concluidaEm: null, naoFeitaEm: instante }),
      ).toBeUndefined();
    });
  });

  describe("migracao", () => {
    it("so acrescenta: as linhas que ja existiam ficam, sem o nao fiz, e o diario fica", async () => {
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
          `insert into tarefa (id, usuario_id, titulo, data, regra, concluida_em)
           values
             (1, $1, 'Concluida', '2028-04-03', null, '2028-04-03 12:00:00+00'),
             (2, $1, 'Pendente', '2028-04-03', null, null),
             (3, $1, 'Serie', '2028-04-03', $2, null)`,
          [usuario, regraDiaria],
        );
        await cliente.query(
          `insert into ocorrencia (tarefa_id, data_original, excluida, concluida_em)
           values
             (3, '2028-04-04', false, '2028-04-04 12:00:00+00'),
             (3, '2028-04-05', true, null)`,
        );
        await cliente.query(
          "insert into alteracao (usuario_id, criada_em, antes) values ($1, now(), '{}')",
          [usuario],
        );

        await cliente.query(await lerMigracao("008-nao-feita.sql"));

        const tarefas = await cliente.query<{ id: string; concluida: boolean; nao_feita_em: Date | null }>(
          `select id, concluida_em is not null as concluida, nao_feita_em
           from tarefa order by id`,
        );
        const ocorrencias = await cliente.query<{
          data_original: string;
          excluida: boolean;
          concluida: boolean;
          nao_feita_em: Date | null;
        }>(
          `select to_char(data_original, 'YYYY-MM-DD') as data_original, excluida,
                  concluida_em is not null as concluida, nao_feita_em
           from ocorrencia order by data_original`,
        );
        const diario = await cliente.query<{ total: string }>(
          "select count(*) as total from alteracao",
        );

        expect(tarefas.rows).toEqual([
          { id: "1", concluida: true, nao_feita_em: null },
          { id: "2", concluida: false, nao_feita_em: null },
          { id: "3", concluida: false, nao_feita_em: null },
        ]);
        expect(ocorrencias.rows).toEqual([
          { data_original: "2028-04-04", excluida: false, concluida: true, nao_feita_em: null },
          { data_original: "2028-04-05", excluida: true, concluida: false, nao_feita_em: null },
        ]);
        expect(diario.rows[0]?.total).toBe("1");
      } finally {
        await cliente.query("rollback");
        cliente.release();
      }
    });
  });
});
