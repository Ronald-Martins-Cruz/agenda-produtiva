import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { Client, type Pool } from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";

type Resultado = { aplicadas: string[]; adotadas: string[] };
type Migrar = (
  arquivoEnv: string,
  opcoes?: { diretorio?: string; schema?: string },
) => Promise<Resultado>;

const exigir = createRequire(import.meta.url);
const { migrar } = exigir("../../../scripts/migrar.cjs") as { migrar: Migrar };

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const pastaMigracoes = path.join(raizApi, "sql", "migracoes");
const env = carregarEnv();
const ARQUIVO_ENV = ".env.test";

const MIGRACAO_007 = "007-categoria-obrigatoria.sql";
// As migracoes que vieram antes da 007, num schema a parte: e o banco de quem
// ainda nao a aplicou.
const ATE_A_006 = [
  "001-usuario.sql",
  "002-tarefa.sql",
  "003-ocorrencia.sql",
  "004-alteracao.sql",
  "005-categoria.sql",
  "006-hora-fim.sql",
];
const schema = "spec_migracao_007";

// Usuario 1 da massa (api/sql/teste/005-usuarios-login.sql). As linhas daqui
// ficam em 2028, longe de qualquer listagem ancorada na massa.
const usuario = 1;
const regraDiaria = "FREQ=DAILY;INTERVAL=1;WKST=SU";

type ErroPg = { code?: string; constraint?: string; column?: string };

/**
 * A migracao 007 (fase 27; escopo v2 1 e 7): a guarda, que so a deixa rodar
 * na agenda sem tarefas, e as regras que ela poe no banco (a categoria
 * obrigatoria na tarefa e na ocorrencia editada).
 */
describe("007-categoria-obrigatoria", () => {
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

  describe("a guarda", () => {
    let diretorio = "";
    let cliente: Client;

    const rodar = (): Promise<Resultado> => migrar(ARQUIVO_ENV, { diretorio, schema });

    /** O schema com as migracoes ate a 006, e o cliente apontado para ele. */
    async function bancoAteA006(): Promise<void> {
      for (const nome of ATE_A_006) {
        await fs.copyFile(path.join(pastaMigracoes, nome), path.join(diretorio, nome));
      }
      expect((await rodar()).aplicadas).toEqual(ATE_A_006);
      await cliente.query(`set search_path to ${schema}`);
    }

    /** Um usuario com a lista inicial e uma linha no diario: o que existe antes de qualquer tarefa. */
    async function usuarioComCategorias(): Promise<{ usuarioId: number; categoriaId: number }> {
      const { rows } = await cliente.query<{ id: string }>(
        `insert into usuario (nome, email)
         values ('Dono da agenda', 'dono.migracao007@example.com')
         returning id`,
      );
      const usuarioId = Number(rows[0]?.id);
      await cliente.query("select criar_categorias_iniciais($1)", [usuarioId]);
      await cliente.query(
        "insert into alteracao (usuario_id, criada_em, antes) values ($1, now(), '{}')",
        [usuarioId],
      );
      const categoria = await cliente.query<{ id: string }>(
        "select id from categoria where usuario_id = $1 and nome = 'Sono'",
        [usuarioId],
      );

      return { usuarioId, categoriaId: Number(categoria.rows[0]?.id) };
    }

    async function contar(tabela: "tarefa" | "ocorrencia" | "alteracao"): Promise<number> {
      const { rows } = await cliente.query<{ total: string }>(
        `select count(*) as total from ${tabela}`,
      );

      return Number(rows[0]?.total);
    }

    async function categoriaDaTarefaAceitaNula(): Promise<boolean> {
      const { rows } = await cliente.query<{ nula: string }>(
        `select is_nullable as nula
         from information_schema.columns
         where table_schema = $1 and table_name = 'tarefa' and column_name = 'categoria_id'`,
        [schema],
      );

      return rows[0]?.nula === "YES";
    }

    async function temRestricaoDaEditada(): Promise<boolean> {
      const { rows } = await cliente.query(
        `select 1
         from pg_constraint c
         join pg_namespace n on n.oid = c.connamespace
         where n.nspname = $1 and c.conname = 'ocorrencia_categoria_na_editada'`,
        [schema],
      );

      return rows.length > 0;
    }

    async function migracoesRegistradas(): Promise<string[]> {
      const { rows } = await cliente.query<{ nome: string }>(
        "select nome from migracao order by nome",
      );

      return rows.map((linha) => linha.nome);
    }

    beforeEach(async () => {
      if (env.environment !== "test") {
        throw new Error("Testes com banco so podem usar ENVIRONMENT=test");
      }
      diretorio = await fs.mkdtemp(path.join(os.tmpdir(), "migracao-007-"));
      cliente = new Client({
        database: env.dbName,
        host: env.dbHost,
        port: env.dbPort,
        user: env.dbUser,
        password: env.dbPassword,
      });
      await cliente.connect();
      await cliente.query(`drop schema if exists ${schema} cascade`);
    });

    afterEach(async () => {
      await cliente.query(`drop schema if exists ${schema} cascade`);
      await cliente.end();
      await fs.rm(diretorio, { recursive: true, force: true });
    });

    it("com tarefas no banco, falha dizendo quantas e o que fazer, e nao muda nada", async () => {
      await bancoAteA006();
      const { usuarioId, categoriaId } = await usuarioComCategorias();
      // Todas ja tem categoria: sem a guarda, a 007 passaria.
      const { rows } = await cliente.query<{ id: string }>(
        `insert into tarefa (usuario_id, titulo, data, regra, categoria_id)
         values
           ($1, 'Serie de antes da v2', '2028-03-06', $2, $3),
           ($1, 'Avulsa de antes da v2', '2028-03-07', null, $3)
         returning id`,
        [usuarioId, regraDiaria, categoriaId],
      );
      await cliente.query(
        `insert into ocorrencia
           (tarefa_id, data_original, editada, titulo, descricao, data, peso, categoria_id)
         values ($1, '2028-03-08', true, 'Editada', '', '2028-03-08', 3, $2)`,
        [Number(rows[0]?.id), categoriaId],
      );
      await fs.copyFile(path.join(pastaMigracoes, MIGRACAO_007), path.join(diretorio, MIGRACAO_007));

      const erro: unknown = await rodar().then(
        () => undefined,
        (e: unknown) => e,
      );

      expect(erro).toBeInstanceOf(Error);
      expect((erro as Error).message).toBe(
        `Erro ao aplicar ${MIGRACAO_007}: A migração 007 exige a agenda sem tarefas (v2): ` +
          "o banco tem 2 tarefas. Na v2 toda tarefa tem categoria, e a agenda começa vazia, " +
          "com as categorias prontas. Apague as tarefas (delete from tarefa; as ocorrências " +
          "vão junto) e rode pnpm db:migrar de novo. Nada foi alterado.",
      );
      expect(await migracoesRegistradas()).toEqual(ATE_A_006);
      expect(await contar("tarefa")).toBe(2);
      expect(await contar("ocorrencia")).toBe(1);
      expect(await contar("alteracao")).toBe(1);
      expect(await categoriaDaTarefaAceitaNula()).toBe(true);
      expect(await temRestricaoDaEditada()).toBe(false);
    });

    it("diz 1 tarefa no singular", async () => {
      await bancoAteA006();
      const { usuarioId, categoriaId } = await usuarioComCategorias();
      await cliente.query(
        `insert into tarefa (usuario_id, titulo, data, categoria_id)
         values ($1, 'A unica', '2028-03-07', $2)`,
        [usuarioId, categoriaId],
      );
      await fs.copyFile(path.join(pastaMigracoes, MIGRACAO_007), path.join(diretorio, MIGRACAO_007));

      await expect(rodar()).rejects.toThrow(
        "A migração 007 exige a agenda sem tarefas (v2): o banco tem 1 tarefa. ",
      );
      expect(await migracoesRegistradas()).toEqual(ATE_A_006);
    });

    it("sem tarefas, torna a categoria obrigatoria e apaga o diario", async () => {
      await bancoAteA006();
      await usuarioComCategorias();
      await fs.copyFile(path.join(pastaMigracoes, MIGRACAO_007), path.join(diretorio, MIGRACAO_007));

      expect((await rodar()).aplicadas).toEqual([MIGRACAO_007]);
      expect(await migracoesRegistradas()).toEqual([...ATE_A_006, MIGRACAO_007]);
      expect(await categoriaDaTarefaAceitaNula()).toBe(false);
      expect(await temRestricaoDaEditada()).toBe(true);
      expect(await contar("alteracao")).toBe(0);
    });
  });

  describe("ocorrencia", () => {
    async function criarSerie(): Promise<number> {
      const { rows } = await exigirPool().query<{ id: string }>(
        `insert into tarefa (usuario_id, titulo, data, regra, categoria_id)
         values ($1, 'Serie da migracao 007', '2028-03-06', $2,
           (select id from categoria where usuario_id = $1 and nome = 'Aparência'))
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

    it("recusa a editada sem categoria", async () => {
      const serie = await criarSerie();

      const erro = await erroAoInserir(
        `insert into ocorrencia (tarefa_id, data_original, editada, titulo, descricao, data, peso)
         values ($1, '2028-03-07', true, 'Editada', '', '2028-03-07', 4)`,
        [serie],
      );

      expect(erro).toEqual(
        expect.objectContaining({ code: "23514", constraint: "ocorrencia_categoria_na_editada" }),
      );
    });

    it("aceita a linha so excluida ou so concluida, que nao tem categoria", async () => {
      const serie = await criarSerie();

      const erro = await erroAoInserir(
        `insert into ocorrencia (tarefa_id, data_original, excluida, concluida_em)
         values ($1, '2028-03-07', true, null), ($1, '2028-03-08', false, '2028-03-08 12:00:00+00')`,
        [serie],
      );

      expect(erro).toBeUndefined();
    });
  });
});
