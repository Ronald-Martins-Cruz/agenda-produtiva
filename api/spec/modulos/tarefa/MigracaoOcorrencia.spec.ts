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

// Usuario 1 da massa (api/sql/teste/005-usuarios-login.sql). As series daqui
// ficam em 2028, longe de qualquer listagem ancorada na massa.
const usuario = 1;
const regraDiaria = "FREQ=DAILY;INTERVAL=1;WKST=SU";

type ErroPg = { code?: string; constraint?: string };

/**
 * O schema da migracao 003 (design 8.3): as regras que o banco garante sozinho,
 * sem passar pela API.
 */
describe("003-ocorrencia", () => {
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
       values ($1, 'Serie da migracao', '2028-01-03', $2,
         (select id from categoria where usuario_id = $1 and nome = 'Trabalho'))
       returning id`,
      [usuario, regraDiaria],
    );

    return Number(rows[0]?.id);
  }

  async function erroAoInserir(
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

  describe("ocorrencia", () => {
    it("recusa campo editado numa linha com editada falsa", async () => {
      const id = await criarSerie();

      const erro = await erroAoInserir(
        `insert into ocorrencia (tarefa_id, data_original, editada, titulo)
         values ($1, '2028-01-04', false, 'Titulo sem edicao')`,
        [id],
      );

      expect(erro).toEqual(
        expect.objectContaining({
          code: "23514",
          constraint: "ocorrencia_campos_so_editada",
        }),
      );
    });

    it("recusa uma linha editada sem os campos da edicao", async () => {
      const id = await criarSerie();

      const erro = await erroAoInserir(
        `insert into ocorrencia (tarefa_id, data_original, editada, titulo, categoria_id)
         values ($1, '2028-01-04', true, 'So o titulo',
           (select categoria_id from tarefa where id = $1))`,
        [id],
      );

      expect(erro).toEqual(
        expect.objectContaining({
          code: "23514",
          constraint: "ocorrencia_editada_completa",
        }),
      );
    });

    it("aceita uma linha editada de dia inteiro (hora nula)", async () => {
      const id = await criarSerie();

      const erro = await erroAoInserir(
        `insert into ocorrencia
           (tarefa_id, data_original, editada, titulo, descricao, data, hora, peso, categoria_id)
         values ($1, '2028-01-04', true, 'Editada', '', '2028-01-10', null, 4,
           (select categoria_id from tarefa where id = $1))`,
        [id],
      );

      expect(erro).toBeUndefined();
    });

    it("recusa a mesma data original duas vezes na mesma serie", async () => {
      const id = await criarSerie();
      await exigirPool().query(
        "insert into ocorrencia (tarefa_id, data_original, excluida) values ($1, '2028-01-05', true)",
        [id],
      );

      const erro = await erroAoInserir(
        "insert into ocorrencia (tarefa_id, data_original, excluida) values ($1, '2028-01-05', true)",
        [id],
      );

      expect(erro).toEqual(expect.objectContaining({ code: "23505" }));
    });

    it("some junto com a serie (on delete cascade)", async () => {
      const id = await criarSerie();
      await exigirPool().query(
        "insert into ocorrencia (tarefa_id, data_original, excluida) values ($1, '2028-01-06', true)",
        [id],
      );

      await exigirPool().query("delete from tarefa where id = $1", [id]);

      const { rows } = await exigirPool().query<{ total: string }>(
        "select count(*) as total from ocorrencia where tarefa_id = $1",
        [id],
      );
      expect(rows[0]?.total).toBe("0");
    });
  });
});
