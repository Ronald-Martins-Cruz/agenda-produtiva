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
const instante = "2028-05-10T12:00:00.000Z";

type ErroPg = { code?: string; constraint?: string };

describe("011-backlog", () => {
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

  async function obterCategoriaId(nome = "Trabalho"): Promise<number> {
    const { rows } = await exigirPool().query<{ id: string }>(
      "select id from categoria where usuario_id = $1 and nome = $2",
      [usuario, nome],
    );
    return Number(rows[0]?.id);
  }

  async function inserirItemBacklog(dados: {
    titulo?: string;
    peso?: number;
    categoriaId?: number;
    ordem?: number;
    situacao?: string;
    descartadoEm?: string | null;
    concluidoEm?: string | null;
  }): Promise<{ id: number; erro?: ErroPg }> {
    const categoriaId = dados.categoriaId ?? (await obterCategoriaId());
    try {
      const { rows } = await exigirPool().query<{ id: string }>(
        `insert into item_backlog (usuario_id, titulo, peso, categoria_id, ordem, situacao, descartado_em, concluido_em)
         values ($1, $2, $3, $4, $5, $6, $7, $8)
         returning id`,
        [
          usuario,
          dados.titulo ?? "Item do backlog de teste",
          dados.peso ?? 5,
          categoriaId,
          dados.ordem ?? 0,
          dados.situacao ?? "quadro",
          dados.descartadoEm ?? null,
          dados.concluidoEm ?? null,
        ],
      );
      return { id: Number(rows[0]?.id) };
    } catch (erro) {
      return { id: 0, erro: erro as ErroPg };
    }
  }

  describe("tabela item_backlog", () => {
    it("recusa titulo vazio ou composto apenas por espacos", async () => {
      const resVazio = await inserirItemBacklog({ titulo: "" });
      expect(resVazio.erro).toEqual(violou("item_backlog_titulo_nao_vazio"));

      const resEspacos = await inserirItemBacklog({ titulo: "   " });
      expect(resEspacos.erro).toEqual(violou("item_backlog_titulo_nao_vazio"));
    });

    it("recusa peso menor ou igual a zero e aceita decimal e acima de 10", async () => {
      const resZero = await inserirItemBacklog({ peso: 0 });
      expect(resZero.erro).toEqual(violou("item_backlog_peso_valido"));

      const resNegativo = await inserirItemBacklog({ peso: -1 });
      expect(resNegativo.erro).toEqual(violou("item_backlog_peso_valido"));

      const resDecimal = await inserirItemBacklog({ peso: 0.5 });
      expect(resDecimal.erro).toBeUndefined();

      const resAlto = await inserirItemBacklog({ peso: 1000 });
      expect(resAlto.erro).toBeUndefined();
    });

    it("recusa situacao desconhecida", async () => {
      const resInvalida = await inserirItemBacklog({ situacao: "invalida" });
      expect(resInvalida.erro).toEqual(violou("item_backlog_situacao_valida"));
    });

    it("exige coerencia de descartado_em com situacao descartado", async () => {
      const semData = await inserirItemBacklog({
        situacao: "descartado",
        descartadoEm: null,
      });
      expect(semData.erro).toEqual(violou("item_backlog_descartado_coerente"));

      const comDataEmQuadro = await inserirItemBacklog({
        situacao: "quadro",
        descartadoEm: instante,
      });
      expect(comDataEmQuadro.erro).toEqual(violou("item_backlog_descartado_coerente"));
    });

    it("exige coerencia de concluido_em com situacao concluido", async () => {
      const semData = await inserirItemBacklog({
        situacao: "concluido",
        concluidoEm: null,
      });
      expect(semData.erro).toEqual(violou("item_backlog_concluido_coerente"));

      const comDataEmQuadro = await inserirItemBacklog({
        situacao: "quadro",
        concluidoEm: instante,
      });
      expect(comDataEmQuadro.erro).toEqual(violou("item_backlog_concluido_coerente"));
    });

    it("recusa exclusao de categoria referenciada por item_backlog", async () => {
      const catId = await obterCategoriaId("Sono");
      await inserirItemBacklog({ categoriaId: catId });

      const erro = await erroAoExecutar(
        "delete from categoria where id = $1",
        [catId],
      );
      // on delete restrict responde 23001
      expect(erro?.code).toBe("23001");
    });
  });

  describe("tabela tarefa e ligacao com backlog", () => {
    it("recusa associar repeticao a tarefa do backlog", async () => {
      const { id: itemId } = await inserirItemBacklog({ titulo: "Item para tarefa" });
      const catId = await obterCategoriaId();

      const erro = await erroAoExecutar(
        `insert into tarefa (usuario_id, titulo, data, regra, item_backlog_id, categoria_id)
         values ($1, 'Tarefa repetida com backlog', '2028-05-10', $2, $3, $4)`,
        [usuario, regraDiaria, itemId, catId],
      );

      expect(erro).toEqual(violou("tarefa_do_backlog_sem_repeticao"));
    });

    it("impede mais de um agendamento pendente para o mesmo item de backlog", async () => {
      const { id: itemId } = await inserirItemBacklog({ titulo: "Item com pendente" });
      const catId = await obterCategoriaId();

      const primeiro = await erroAoExecutar(
        `insert into tarefa (usuario_id, titulo, data, item_backlog_id, categoria_id)
         values ($1, 'Primeira tarefa pendente', '2028-05-10', $2, $3)`,
        [usuario, itemId, catId],
      );
      expect(primeiro).toBeUndefined();

      const segundo = await erroAoExecutar(
        `insert into tarefa (usuario_id, titulo, data, item_backlog_id, categoria_id)
         values ($1, 'Segunda tarefa pendente', '2028-05-11', $2, $3)`,
        [usuario, itemId, catId],
      );
      expect(segundo).toEqual(violou("tarefa_item_backlog_pendente", "23505"));
    });

    it("permite tarefa concluida ou nao feita coexistir com agendamento pendente do mesmo item", async () => {
      const { id: itemId } = await inserirItemBacklog({ titulo: "Item historico" });
      const catId = await obterCategoriaId();

      // Tarefa ja concluida no passado
      const concluida = await erroAoExecutar(
        `insert into tarefa (usuario_id, titulo, data, item_backlog_id, categoria_id, concluida_em)
         values ($1, 'Concluida no passado', '2028-05-01', $2, $3, $4)`,
        [usuario, itemId, catId, instante],
      );
      expect(concluida).toBeUndefined();

      // Tarefa nao feita no passado
      const naoFeita = await erroAoExecutar(
        `insert into tarefa (usuario_id, titulo, data, item_backlog_id, categoria_id, nao_feita_em)
         values ($1, 'Nao feita no passado', '2028-05-02', $2, $3, $4)`,
        [usuario, itemId, catId, instante],
      );
      expect(naoFeita).toBeUndefined();

      // Nova pendente
      const pendente = await erroAoExecutar(
        `insert into tarefa (usuario_id, titulo, data, item_backlog_id, categoria_id)
         values ($1, 'Nova pendente', '2028-05-10', $2, $3)`,
        [usuario, itemId, catId],
      );
      expect(pendente).toBeUndefined();
    });

    it("ao excluir item de backlog, tarefa.item_backlog_id vira null (on delete set null)", async () => {
      const { id: itemId } = await inserirItemBacklog({ titulo: "Item a ser excluido" });
      const catId = await obterCategoriaId();

      const { rows } = await exigirPool().query<{ id: string }>(
        `insert into tarefa (usuario_id, titulo, data, item_backlog_id, categoria_id)
         values ($1, 'Tarefa que perdera vinculo', '2028-05-10', $2, $3)
         returning id`,
        [usuario, itemId, catId],
      );
      const tarefaId = Number(rows[0]?.id);

      await exigirPool().query("delete from item_backlog where id = $1", [itemId]);

      const tarefa = await exigirPool().query<{ item_backlog_id: string | null }>(
        "select item_backlog_id from tarefa where id = $1",
        [tarefaId],
      );
      expect(tarefa.rows[0]?.item_backlog_id).toBeNull();
    });
  });
});
