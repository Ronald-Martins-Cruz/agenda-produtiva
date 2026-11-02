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

// A lista inicial do usuario 1 (api/sql/teste/007-categorias.sql).
const usuario = 1;
const saude = 1;
const sono = 2;

// 01/11/2026 e um domingo; 07/11/2026, o sabado da mesma semana.
const domingo = "2026-11-01";
const segunda = "2026-11-02";
const sabado = "2026-11-07";
const sexta = "2026-11-06";

type ErroPg = { code?: string; constraint?: string };

type DadosMeta = {
  categoriaId?: number | null;
  medida?: string;
  periodo?: string;
  de?: string;
  ate?: string | null;
};

describe("013-metas", () => {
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

  function violou(constraint: string, code = "23514"): unknown {
    return expect.objectContaining({ code, constraint });
  }

  async function inserirMeta(dados: DadosMeta): Promise<{ id: number; erro?: ErroPg }> {
    try {
      const { rows } = await exigirPool().query<{ id: string }>(
        `insert into meta (usuario_id, categoria_id, medida, periodo, de, ate)
         values ($1, $2, $3, $4, $5, $6)
         returning id`,
        [
          usuario,
          dados.categoriaId === undefined ? null : dados.categoriaId,
          dados.medida ?? "vezes",
          dados.periodo ?? "semanal",
          dados.de ?? domingo,
          dados.ate === undefined ? null : dados.ate,
        ],
      );
      return { id: Number(rows[0]?.id) };
    } catch (erro) {
      return { id: 0, erro: erro as ErroPg };
    }
  }

  async function inserirValor(
    metaId: number,
    desde: string,
    valor: number,
  ): Promise<ErroPg | undefined> {
    return erroAoExecutar(
      "insert into meta_valor (meta_id, desde, valor) values ($1, $2, $3)",
      [metaId, desde, valor],
    );
  }

  describe("tabela meta", () => {
    it("aceita a semanal em andamento, a encerrada e a fixa, com ou sem categoria", async () => {
      expect((await inserirMeta({})).erro).toBeUndefined();
      expect((await inserirMeta({ categoriaId: sono, ate: sabado })).erro).toBeUndefined();
      expect(
        (
          await inserirMeta({
            categoriaId: saude,
            medida: "horas",
            periodo: "fixo",
            de: segunda,
            ate: segunda,
          })
        ).erro,
      ).toBeUndefined();
    });

    it("recusa medida e periodo fora da lista", async () => {
      expect((await inserirMeta({ medida: "pontos" })).erro).toEqual(
        violou("meta_medida_valida"),
      );
      expect((await inserirMeta({ periodo: "mensal", ate: sabado })).erro).toEqual(
        violou("meta_periodo_valido"),
      );
    });

    it("recusa ate antes de de", async () => {
      const { erro } = await inserirMeta({ periodo: "fixo", de: sexta, ate: segunda });
      expect(erro).toEqual(violou("meta_ate_nao_antes_de_de"));
    });

    it("recusa a fixa sem ate", async () => {
      const { erro } = await inserirMeta({ periodo: "fixo", de: segunda, ate: null });
      expect(erro).toEqual(violou("meta_fixa_com_ate"));
    });

    it("recusa a semanal que nao comeca num domingo ou nao termina num sabado", async () => {
      expect((await inserirMeta({ de: segunda })).erro).toEqual(
        violou("meta_semanal_de_domingo_a_sabado"),
      );
      expect((await inserirMeta({ ate: sexta })).erro).toEqual(
        violou("meta_semanal_de_domingo_a_sabado"),
      );
    });

    it("recusa excluir a categoria alvo de uma meta", async () => {
      const { rows } = await exigirPool().query<{ id: string }>(
        "insert into categoria (usuario_id, nome, cor) values ($1, 'Alvo da meta', 'cinza') returning id",
        [usuario],
      );
      const categoriaId = Number(rows[0]?.id);
      await inserirMeta({ categoriaId });

      const erro = await erroAoExecutar("delete from categoria where id = $1", [categoriaId]);

      expect(erro).toEqual(violou("meta_categoria_fk", "23001"));
    });
  });

  describe("tabela meta_valor", () => {
    it("guarda uma vigencia por data, com valor positivo", async () => {
      const { id } = await inserirMeta({});

      expect(await inserirValor(id, domingo, 3)).toBeUndefined();
      expect(await inserirValor(id, "2026-11-08", 4)).toBeUndefined();
      expect(await inserirValor(id, domingo, 5)).toEqual(violou("meta_valor_pkey", "23505"));
      expect(await inserirValor(id, "2026-11-15", 0)).toEqual(violou("meta_valor_positivo"));
    });

    it("excluir a meta apaga as vigencias", async () => {
      const { id } = await inserirMeta({});
      await inserirValor(id, domingo, 3);

      await exigirPool().query("delete from meta where id = $1", [id]);

      const { rows } = await exigirPool().query<{ total: string }>(
        "select count(*) as total from meta_valor where meta_id = $1",
        [id],
      );
      expect(Number(rows[0]?.total)).toBe(0);
    });
  });
});
