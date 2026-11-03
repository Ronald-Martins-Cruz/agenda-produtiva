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

// Os usuarios da massa vao de 1 a 7 (api/sql/teste/005, 006, 050, 070 e 080).
const usuariosDaMassa = 7;
const usuario1 = 1;
const usuario2 = 2;

type ErroPg = { code?: string; constraint?: string };

/**
 * O schema da migracao 009 (escopo v2.1 3): uma linha por usuario, so com as
 * visoes que existem, que some com o usuario. A migracao e a massa nao gravam
 * preferencia para ninguem. A 010 (escopo v3 8) tirou o `mes` das visoes: a
 * restricao refeita aceita so `dia` e `semana`.
 */
describe("009-preferencia", () => {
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

  async function erroAo(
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

  async function quantasDe(usuarioId: number): Promise<number> {
    const { rows } = await exigirPool().query<{ quantas: string }>(
      "select count(*) as quantas from preferencia where usuario_id = $1",
      [usuarioId],
    );

    return Number(rows[0]?.quantas);
  }

  describe("tabela preferencia", () => {
    it("nenhum usuario da massa tem preferencia gravada", async () => {
      const { rows } = await exigirPool().query<{ quantas: string }>(
        "select count(*) as quantas from preferencia",
      );
      const usuarios = await exigirPool().query<{ quantos: string }>(
        "select count(*) as quantos from usuario",
      );

      expect(Number(usuarios.rows[0]?.quantos)).toBe(usuariosDaMassa);
      expect(Number(rows[0]?.quantas)).toBe(0);
    });

    it.each(["dia", "semana"])("aceita a visao %s", async (visao) => {
      const cliente = await exigirPool().connect();
      try {
        await cliente.query("begin");
        await cliente.query(
          "insert into preferencia (usuario_id, visao_inicial, atualizado_em) values ($1, $2, now())",
          [usuario1, visao],
        );
        const { rows } = await cliente.query<{ visao_inicial: string }>(
          "select visao_inicial from preferencia where usuario_id = $1",
          [usuario1],
        );
        expect(rows).toEqual([{ visao_inicial: visao }]);
      } finally {
        await cliente.query("rollback");
        cliente.release();
      }
    });

    it.each(["ano", "Semana", ""])("recusa a visao %j", async (visao) => {
      const erro = await erroAo(
        "insert into preferencia (usuario_id, visao_inicial, atualizado_em) values ($1, $2, now())",
        [usuario1, visao],
      );

      expect(erro).toEqual(
        expect.objectContaining({
          code: "23514",
          constraint: "preferencia_visao_inicial_valida",
        }),
      );
    });

    it("recusa a visao mes, que saiu da agenda na 010", async () => {
      const erro = await erroAo(
        "insert into preferencia (usuario_id, visao_inicial, atualizado_em) values ($1, 'mes', now())",
        [usuario1],
      );

      expect(erro).toEqual(
        expect.objectContaining({
          code: "23514",
          constraint: "preferencia_visao_inicial_valida",
        }),
      );
    });

    it("tem uma linha so por usuario", async () => {
      await exigirPool().query(
        "insert into preferencia (usuario_id, visao_inicial, atualizado_em) values ($1, 'semana', now())",
        [usuario2],
      );

      const erro = await erroAo(
        "insert into preferencia (usuario_id, visao_inicial, atualizado_em) values ($1, 'dia', now())",
        [usuario2],
      );

      expect(erro).toEqual(
        expect.objectContaining({ code: "23505", constraint: "preferencia_pkey" }),
      );
      expect(await quantasDe(usuario2)).toBe(1);
    });

    it("so existe para um usuario que existe", async () => {
      const erro = await erroAo(
        "insert into preferencia (usuario_id, visao_inicial, atualizado_em) values ($1, 'dia', now())",
        [999_999],
      );

      expect(erro).toEqual(
        expect.objectContaining({
          code: "23503",
          constraint: "preferencia_usuario_id_fkey",
        }),
      );
    });

    it("apagar o usuario apaga as preferencias dele", async () => {
      const { rows } = await exigirPool().query<{ id: string }>(
        `
          insert into usuario (nome, email, senha_hash, ativo)
          values ('Usuario Preferencia', 'usuario.preferencia@example.com', null, true)
          returning id
        `,
      );
      const usuarioNovo = Number(rows[0]?.id);
      await exigirPool().query(
        "insert into preferencia (usuario_id, visao_inicial, atualizado_em) values ($1, 'dia', now())",
        [usuarioNovo],
      );

      await exigirPool().query("delete from usuario where id = $1", [usuarioNovo]);

      expect(await quantasDe(usuarioNovo)).toBe(0);
    });
  });
});
