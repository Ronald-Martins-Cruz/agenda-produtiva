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

// Usuario 2 da massa (api/sql/teste/005-usuarios-login.sql): as categorias
// criadas aqui sao dele, com nomes que a lista inicial nao tem.
const usuario = 2;
// Lista inicial do usuario 2 (api/sql/teste/007-categorias.sql).
const saudeDoUsuario2 = 13;
const sonoDoUsuario2 = 14;
// Lista inicial do usuario 1.
const saudeDoUsuario1 = 1;

type ErroPg = { code?: string; constraint?: string; column?: string };
type LinhaCategoria = {
  id: string;
  usuario_id: string;
  nome: string;
  cor: string | null;
  pai_id: string | null;
};

/**
 * O schema da migracao 005 (escopo v2 1 e 7): as regras que o banco garante
 * sozinho, sem passar pela API, e a funcao da lista inicial.
 */
describe("005-categoria", () => {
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

  async function criarCategoria(nome: string, cor: string): Promise<number> {
    const { rows } = await exigirPool().query<{ id: string }>(
      `insert into categoria (usuario_id, nome, cor)
       values ($1, $2, $3)
       returning id`,
      [usuario, nome, cor],
    );

    return Number(rows[0]?.id);
  }

  async function criarSubcategoria(nome: string, paiId: number): Promise<number> {
    const { rows } = await exigirPool().query<{ id: string }>(
      `insert into categoria (usuario_id, nome, pai_id)
       values ($1, $2, $3)
       returning id`,
      [usuario, nome, paiId],
    );

    return Number(rows[0]?.id);
  }

  async function categoriasDo(usuarioId: number): Promise<LinhaCategoria[]> {
    const { rows } = await exigirPool().query<LinhaCategoria>(
      `select id, usuario_id, nome, cor, pai_id
       from categoria
       where usuario_id = $1
       order by id`,
      [usuarioId],
    );

    return rows;
  }

  describe("categoria", () => {
    it("recusa uma categoria sem cor", async () => {
      const erro = await erroAo(
        "insert into categoria (usuario_id, nome) values ($1, 'Sem cor')",
        [usuario],
      );

      expect(erro).toEqual(
        expect.objectContaining({
          code: "23514",
          constraint: "categoria_cor_so_na_categoria",
        }),
      );
    });

    it("recusa uma cor numa subcategoria", async () => {
      const erro = await erroAo(
        `insert into categoria (usuario_id, nome, cor, pai_id)
         values ($1, 'Com cor', 'azul', $2)`,
        [usuario, saudeDoUsuario2],
      );

      expect(erro).toEqual(
        expect.objectContaining({
          code: "23514",
          constraint: "categoria_cor_so_na_categoria",
        }),
      );
    });

    it("recusa uma cor fora da paleta", async () => {
      const erro = await erroAo(
        "insert into categoria (usuario_id, nome, cor) values ($1, 'Dourada', 'dourado')",
        [usuario],
      );

      expect(erro).toEqual(
        expect.objectContaining({
          code: "23514",
          constraint: "categoria_cor_da_paleta",
        }),
      );
    });

    it("recusa um nome so de espacos", async () => {
      const erro = await erroAo(
        "insert into categoria (usuario_id, nome, cor) values ($1, '   ', 'azul')",
        [usuario],
      );

      expect(erro).toEqual(
        expect.objectContaining({
          code: "23514",
          constraint: "categoria_nome_nao_vazio",
        }),
      );
    });

    it("recusa duas categorias do usuario com o mesmo nome, sem diferenca de maiusculas", async () => {
      const erro = await erroAo(
        "insert into categoria (usuario_id, nome, cor) values ($1, 'SAÚDE', 'azul')",
        [usuario],
      );

      expect(erro).toEqual(
        expect.objectContaining({
          code: "23505",
          constraint: "categoria_nome_unico_entre_categorias",
        }),
      );
    });

    it("recusa duas subcategorias do mesmo pai com o mesmo nome, sem diferenca de maiusculas", async () => {
      const erro = await erroAo(
        "insert into categoria (usuario_id, nome, pai_id) values ($1, 'sono', $2)",
        [usuario, saudeDoUsuario2],
      );

      expect(erro).toEqual(
        expect.objectContaining({
          code: "23505",
          constraint: "categoria_nome_unico_entre_subcategorias",
        }),
      );
    });

    it("aceita o mesmo nome em pais diferentes e no outro nivel", async () => {
      const lazer = await criarCategoria("Lazer da migracao", "laranja");
      const viagem = await criarCategoria("Viagem da migracao", "anil");

      await criarSubcategoria("Geral", lazer);
      await criarSubcategoria("Geral", viagem);
      await criarSubcategoria("Viagem da migracao", lazer);

      const nomes = (await categoriasDo(usuario)).map((linha) => linha.nome);
      expect(nomes.filter((nome) => nome === "Geral")).toHaveLength(2);
      expect(nomes.filter((nome) => nome === "Viagem da migracao")).toHaveLength(2);
    });

    it("aceita o mesmo nome para usuarios diferentes", async () => {
      // O usuario 2 criou "Lazer da migracao" no teste anterior; o 3 cria uma
      // com o mesmo nome.
      await exigirPool().query(
        "insert into categoria (usuario_id, nome, cor) values (3, 'Lazer da migracao', 'verde')",
      );

      const { rows } = await exigirPool().query<{ total: string }>(
        "select count(*) as total from categoria where nome = 'Lazer da migracao'",
      );
      expect(Number(rows[0]?.total)).toBe(2);
    });

    it("recusa uma subcategoria sob a categoria de outro usuario", async () => {
      const erro = await erroAo(
        "insert into categoria (usuario_id, nome, pai_id) values ($1, 'Intrusa', $2)",
        [usuario, saudeDoUsuario1],
      );

      expect(erro).toEqual(
        expect.objectContaining({
          code: "23503",
          constraint: "categoria_pai_do_mesmo_usuario",
        }),
      );
    });

    it("apagar a categoria apaga as subcategorias dela", async () => {
      const pai = await criarCategoria("Pai da migracao", "cinza");
      const filha = await criarSubcategoria("Filha da migracao", pai);

      await exigirPool().query("delete from categoria where id = $1", [pai]);

      const { rows } = await exigirPool().query(
        "select id from categoria where id = any($1::bigint[])",
        [[pai, filha]],
      );
      expect(rows).toHaveLength(0);
    });
  });

  describe("tarefa e ocorrencia", () => {
    async function criarTarefa(categoriaId: number): Promise<number> {
      const { rows } = await exigirPool().query<{ id: string }>(
        `insert into tarefa (usuario_id, titulo, data, regra, categoria_id)
         values ($1, 'Tarefa da migracao', '2028-02-07',
                 'FREQ=DAILY;INTERVAL=1;WKST=SU', $2)
         returning id`,
        [usuario, categoriaId],
      );

      return Number(rows[0]?.id);
    }

    // A 005 criou a coluna nula; a 007 (fase 27) a tornou obrigatoria.
    it("recusa a tarefa sem categoria (007)", async () => {
      const erro = await erroAo(
        `insert into tarefa (usuario_id, titulo, data, regra, categoria_id)
         values ($1, 'Tarefa da migracao', '2028-02-07',
                 'FREQ=DAILY;INTERVAL=1;WKST=SU', null)`,
        [usuario],
      );

      expect(erro).toEqual(
        expect.objectContaining({
          // not_null_violation
          code: "23502",
          column: "categoria_id",
        }),
      );
    });

    it("nao deixa apagar uma categoria usada por uma tarefa", async () => {
      const categoria = await criarCategoria("Usada pela tarefa", "roxo");
      await criarTarefa(categoria);

      const erro = await erroAo("delete from categoria where id = $1", [
        categoria,
      ]);

      expect(erro).toEqual(
        expect.objectContaining({
          // restrict_violation: a chave e `on delete restrict`.
          code: "23001",
          constraint: "tarefa_categoria_fk",
        }),
      );
    });

    it("nao deixa apagar a categoria cuja subcategoria e usada por uma ocorrencia editada", async () => {
      const categoria = await criarCategoria("Pai da ocorrencia", "rosa");
      const subcategoria = await criarSubcategoria("Usada pela ocorrencia", categoria);
      // A serie em outra categoria (fase 22: toda tarefa tem uma).
      const tarefa = await criarTarefa(sonoDoUsuario2);
      await exigirPool().query(
        `insert into ocorrencia
           (tarefa_id, data_original, editada, titulo, descricao, data, peso, categoria_id)
         values ($1, '2028-02-08', true, 'Editada', '', '2028-02-08', 5, $2)`,
        [tarefa, subcategoria],
      );

      const erro = await erroAo("delete from categoria where id = $1", [
        categoria,
      ]);

      expect(erro).toEqual(
        expect.objectContaining({
          // restrict_violation: a chave e `on delete restrict`.
          code: "23001",
          constraint: "ocorrencia_categoria_fk",
        }),
      );
    });

    it("recusa a categoria numa ocorrencia que nao e editada", async () => {
      const tarefa = await criarTarefa(sonoDoUsuario2);

      const erro = await erroAo(
        `insert into ocorrencia (tarefa_id, data_original, excluida, categoria_id)
         values ($1, '2028-02-09', true, $2)`,
        [tarefa, sonoDoUsuario2],
      );

      expect(erro).toEqual(
        expect.objectContaining({
          code: "23514",
          constraint: "ocorrencia_categoria_so_editada",
        }),
      );
    });
  });

  describe("criar_categorias_iniciais", () => {
    const listaInicial = [
      { nome: "Saúde", cor: "verde", pai: null },
      { nome: "Sono", cor: null, pai: "Saúde" },
      { nome: "Tratamento da dor", cor: null, pai: "Saúde" },
      { nome: "Atividade física", cor: null, pai: "Saúde" },
      { nome: "Alimentação", cor: null, pai: "Saúde" },
      { nome: "FAR", cor: "rosa", pai: null },
      { nome: "Aparência", cor: null, pai: "FAR" },
      { nome: "Habilidades sociais", cor: null, pai: "FAR" },
      { nome: "Carreira", cor: "azul", pai: null },
      { nome: "Faculdade", cor: null, pai: "Carreira" },
      { nome: "Concursos", cor: null, pai: "Carreira" },
      { nome: "Trabalho", cor: null, pai: "Carreira" },
    ];

    function comNomeDoPai(linhas: LinhaCategoria[]) {
      return linhas.map((linha) => ({
        nome: linha.nome,
        cor: linha.cor,
        pai:
          linha.pai_id === null
            ? null
            : (linhas.find((outra) => outra.id === linha.pai_id)?.nome ?? "?"),
      }));
    }

    it("a massa da a lista inicial aos usuarios 1 a 4, com os ids em ordem", async () => {
      const doUsuario1 = await categoriasDo(1);
      expect(doUsuario1.map((linha) => Number(linha.id))).toEqual([
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
      ]);
      expect(comNomeDoPai(doUsuario1)).toEqual(listaInicial);

      const doUsuario4 = await categoriasDo(4);
      expect(doUsuario4.map((linha) => Number(linha.id))).toEqual([
        37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48,
      ]);
      expect(comNomeDoPai(doUsuario4)).toEqual(listaInicial);
    });

    it("da a lista inicial a um usuario novo, e apagar o usuario apaga a lista", async () => {
      const { rows } = await exigirPool().query<{ id: string }>(
        `insert into usuario (nome, email)
         values ('Usuario da migracao', 'usuario.migracao@example.com')
         returning id`,
      );
      const id = Number(rows[0]?.id);

      await exigirPool().query("select criar_categorias_iniciais($1)", [id]);

      expect(comNomeDoPai(await categoriasDo(id))).toEqual(listaInicial);

      await exigirPool().query("delete from usuario where id = $1", [id]);
      expect(await categoriasDo(id)).toEqual([]);
    });
  });
});
