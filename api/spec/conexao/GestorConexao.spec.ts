import { type Pool } from "pg";
import { afterEach, describe, expect, it } from "vitest";
import { carregarEnv } from "../../src/config/env.js";
import { GestorConexao } from "../../src/conexao/GestorConexao.js";

const env = carregarEnv();

describe("GestorConexao", () => {
  const fusoOriginal = process.env.TZ;
  let pool: Pool | undefined;

  afterEach(async () => {
    await pool?.end();
    pool = undefined;
    if (fusoOriginal === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = fusoOriginal;
    }
  });

  it.each(["America/Sao_Paulo", "UTC"])(
    "devolve date como string AAAA-MM-DD com TZ=%s",
    async (fuso) => {
      process.env.TZ = fuso;
      pool = await new GestorConexao().conexaoPostgres({
        database: env.dbName,
        host: env.dbHost,
        port: env.dbPort,
        user: env.dbUser,
        password: env.dbPassword,
      });

      const resultado = await pool.query<{
        d: unknown;
        a: unknown;
        v: unknown;
      }>(
        "select '2026-10-06'::date as d, $1::date as a, array['2026-10-06', '2026-12-31']::date[] as v",
        ["2026-10-06"],
      );

      expect(resultado.rows[0]?.d).toBe("2026-10-06");
      expect(resultado.rows[0]?.a).toBe("2026-10-06");
      expect(resultado.rows[0]?.v).toEqual(["2026-10-06", "2026-12-31"]);
    },
  );
});
