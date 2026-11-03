import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import { NaoEncontradoException } from "../../../src/excecoes/NaoEncontradoException.js";
import { RegraNegocioException } from "../../../src/excecoes/RegraNegocioException.js";
import { CategoriaDto } from "../../../src/modulos/categoria/CategoriaDto.js";
import { GestorCategoria } from "../../../src/modulos/categoria/GestorCategoria.js";
import { RepositorioCategoriaEmBDR } from "../../../src/modulos/categoria/RepositorioCategoriaEmBDR.js";
import { ValidadorCategoria } from "../../../src/modulos/categoria/ValidadorCategoria.js";
import { GestorMeta } from "../../../src/modulos/meta/GestorMeta.js";
import { RepositorioMetaEmBDR } from "../../../src/modulos/meta/RepositorioMetaEmBDR.js";
import { ValidadorMeta } from "../../../src/modulos/meta/ValidadorMeta.js";
import { type Relogio } from "../../../src/modulos/relogio/Relogio.js";
import { GestorTarefa } from "../../../src/modulos/tarefa/GestorTarefa.js";
import { RepositorioTarefaEmBDR } from "../../../src/modulos/tarefa/RepositorioTarefaEmBDR.js";
import { ValidadorTarefa } from "../../../src/modulos/tarefa/ValidadorTarefa.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

const agoraDoTeste = "2026-10-06T15:00:00.000Z";
const agoraAntes = "2026-10-05T08:00:00.000Z";
const agoraDepois = "2026-10-07T09:30:00.000Z";

// A lista inicial da massa (api/sql/teste/007-categorias.sql): 12 ids
// seguidos por usuario. O usuario 1 so e lido aqui; os testes que escrevem
// usam os usuarios 2, 3 e 4, e cada um mexe em categorias proprias.
const usuario1 = 1;
const saude1 = 1;

const usuario2 = 2;
const saude2 = 13;
const sono2 = 14;
const alimentacao2 = 17;
const far2 = 18;
const aparencia2 = 19;
const habilidadesSociais2 = 20;
const carreira2 = 21;
const faculdade2 = 22;
const trabalho2 = 24;

const usuario3 = 3;
const saude3 = 25;
const sono3 = 26;
const tratamentoDaDor3 = 27;
const carreira3 = 33;
const faculdade3 = 34;
const concursos3 = 35;
const trabalho3 = 36;

const usuario4 = 4;
const saude4 = 37;
const sono4 = 38;
const tratamentoDaDor4 = 39;
const atividadeFisica4 = 40;
const alimentacao4 = 41;
const far4 = 42;
const aparencia4 = 43;
const habilidadesSociais4 = 44;
const carreira4 = 45;
const faculdade4 = 46;
const concursos4 = 47;
const trabalho4 = 48;

const idInexistente = 999_999;

function sub(id: number, nome: string, paiId: number, arquivada = false) {
  return { id, nome, cor: null, paiId, arquivada, subcategorias: [] };
}

describe("GestorCategoria", () => {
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

  function criarGestor(agoraIso = agoraDoTeste): GestorCategoria {
    const relogio: Relogio = { agora: () => new Date(agoraIso) };

    return new GestorCategoria(
      new RepositorioCategoriaEmBDR(exigirPool()),
      new ValidadorCategoria(),
      relogio,
    );
  }

  async function criarCategoria(
    usuarioId: number,
    nome: string,
    cor = "cinza",
  ): Promise<number> {
    return (await criarGestor().criar(usuarioId, { nome, cor })).id;
  }

  async function criarSubcategoria(
    usuarioId: number,
    nome: string,
    paiId: number,
  ): Promise<number> {
    return (await criarGestor().criar(usuarioId, { nome, paiId })).id;
  }

  async function arquivar(
    usuarioId: number,
    id: number,
    agoraIso = agoraDoTeste,
  ): Promise<void> {
    await criarGestor(agoraIso).editar(
      usuarioId,
      { id: String(id) },
      { arquivada: true },
    );
  }

  // A tarefa ainda nao conhece a categoria pela API (fase 22): a massa destes
  // testes entra por SQL.
  async function criarTarefaNa(
    usuarioId: number,
    categoriaId: number | null,
  ): Promise<number> {
    const { rows } = await exigirPool().query<{ id: string }>(
      `insert into tarefa (usuario_id, titulo, data, categoria_id)
       values ($1, 'Tarefa com categoria', '2027-03-01', $2)
       returning id`,
      [usuarioId, categoriaId],
    );

    return Number(rows[0]?.id);
  }

  // Fase 22: a tarefa que entra pela API, com a categoria no corpo.
  function gestorTarefa(): GestorTarefa {
    return new GestorTarefa(
      new RepositorioTarefaEmBDR(exigirPool()),
      new RepositorioCategoriaEmBDR(exigirPool()),
      new ValidadorTarefa(),
      { agora: () => new Date(agoraDoTeste) },
    );
  }

  // Fase 54: a meta que entra pela API, com a categoria como alvo.
  function gestorMeta(): GestorMeta {
    return new GestorMeta(
      new RepositorioMetaEmBDR(exigirPool()),
      new RepositorioCategoriaEmBDR(exigirPool()),
      new RepositorioTarefaEmBDR(exigirPool()),
      new ValidadorMeta(),
      { agora: () => new Date(agoraDoTeste) },
    );
  }

  function metaSemanalEm(categoriaId: number): Record<string, unknown> {
    return { categoriaId, medida: "vezes", periodo: "semanal", valor: 3 };
  }

  async function arquivadasEm(ids: number[]): Promise<Record<number, string | null>> {
    const { rows } = await exigirPool().query<{
      id: string;
      arquivada_em: Date | null;
    }>("select id, arquivada_em from categoria where id = any($1::bigint[])", [
      ids,
    ]);

    return Object.fromEntries(
      rows.map((linha) => [
        Number(linha.id),
        linha.arquivada_em?.toISOString() ?? null,
      ]),
    );
  }

  async function existentes(ids: number[]): Promise<number[]> {
    const { rows } = await exigirPool().query<{ id: string }>(
      "select id from categoria where id = any($1::bigint[]) order by id",
      [ids],
    );

    return rows.map((linha) => Number(linha.id));
  }

  describe("listar", () => {
    it("devolve a lista inicial em arvore, na ordem do pt-BR, com as subcategorias dentro", async () => {
      const categorias = await criarGestor().listar(usuario1);

      expect(categorias[0]).toBeInstanceOf(CategoriaDto);
      expect(categorias[0]?.subcategorias[0]).toBeInstanceOf(CategoriaDto);
      expect(categorias).toEqual([
        {
          id: 9,
          nome: "Carreira",
          cor: "azul",
          paiId: null,
          arquivada: false,
          subcategorias: [
            sub(11, "Concursos", 9),
            sub(10, "Faculdade", 9),
            sub(12, "Trabalho", 9),
          ],
        },
        {
          id: 6,
          nome: "FAR",
          cor: "rosa",
          paiId: null,
          arquivada: false,
          subcategorias: [sub(7, "Aparência", 6), sub(8, "Habilidades sociais", 6)],
        },
        {
          id: saude1,
          nome: "Saúde",
          cor: "verde",
          paiId: null,
          arquivada: false,
          subcategorias: [
            sub(5, "Alimentação", 1),
            sub(4, "Atividade física", 1),
            sub(2, "Sono", 1),
            sub(3, "Tratamento da dor", 1),
          ],
        },
      ]);
    });

    it("ordena como se le em pt-BR: sem diferenca de maiusculas, com o acento no lugar da letra", async () => {
      await criarCategoria(usuario3, "Zelo");
      await criarCategoria(usuario3, "Ética");
      await criarCategoria(usuario3, "estudos");
      await criarSubcategoria(usuario3, "ética profissional", carreira3);
      await criarSubcategoria(usuario3, "Estágio", carreira3);

      const categorias = await criarGestor().listar(usuario3);

      expect(categorias.map((categoria) => categoria.nome)).toEqual([
        "Carreira",
        "estudos",
        "Ética",
        "FAR",
        "Saúde",
        "Zelo",
      ]);
      expect(categorias[0]?.subcategorias.map((sub) => sub.nome)).toEqual([
        "Concursos",
        "Estágio",
        "ética profissional",
        "Faculdade",
        "Trabalho",
      ]);
    });
  });

  describe("criar", () => {
    it("cria uma categoria com a cor, sem os espacos das pontas", async () => {
      const criada = await criarGestor().criar(usuario2, {
        nome: "  Lazer  ",
        cor: "laranja",
      });

      expect(criada).toBeInstanceOf(CategoriaDto);
      expect(criada).toEqual({
        id: expect.any(Number) as number,
        nome: "Lazer",
        cor: "laranja",
        paiId: null,
        arquivada: false,
        subcategorias: [],
      });
      expect(await criarGestor().listar(usuario2)).toContainEqual(criada);
    });

    it("cria uma subcategoria sem cor, dentro da categoria", async () => {
      const criada = await criarGestor().criar(usuario2, {
        nome: "Meditação",
        paiId: saude2,
      });

      expect(criada).toEqual(
        sub(expect.any(Number) as number, "Meditação", saude2),
      );
      const saude = (await criarGestor().listar(usuario2)).find(
        (categoria) => categoria.id === saude2,
      );
      expect(saude?.subcategorias).toContainEqual(criada);
    });

    it("aceita paiId nulo na categoria e cor nula na subcategoria, como o GET mostra", async () => {
      const categoria = await criarGestor().criar(usuario2, {
        nome: "Viagens",
        cor: "anil",
        paiId: null,
      });
      const subcategoria = await criarGestor().criar(usuario2, {
        nome: "Roteiros",
        cor: null,
        paiId: categoria.id,
      });

      expect(categoria).toEqual(expect.objectContaining({ paiId: null, cor: "anil" }));
      expect(subcategoria).toEqual(
        expect.objectContaining({ paiId: categoria.id, cor: null }),
      );
    });

    it("aceita o mesmo nome em pais diferentes", async () => {
      const naSaude = await criarGestor().criar(usuario2, {
        nome: "Geral",
        paiId: saude2,
      });
      const naCarreira = await criarGestor().criar(usuario2, {
        nome: "Geral",
        paiId: carreira2,
      });

      expect(naSaude).toEqual(sub(naSaude.id, "Geral", saude2));
      expect(naCarreira).toEqual(sub(naCarreira.id, "Geral", carreira2));
    });

    it("aceita o nome de uma categoria de outro usuario", async () => {
      const criada = await criarGestor().criar(usuario2, {
        nome: "Finanças",
        cor: "amarelo",
      });
      const doOutro = await criarGestor().criar(usuario3, {
        nome: "Finanças",
        cor: "amarelo",
      });

      expect(doOutro.id).not.toBe(criada.id);
    });

    it("recusa o nome de uma categoria irma, com outra caixa", async () => {
      const promessa = criarGestor().criar(usuario2, {
        nome: "SAÚDE",
        cor: "azul",
      });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        'Já existe uma categoria chamada "Saúde".',
      );
    });

    it("recusa o nome de uma subcategoria irma, com outra caixa", async () => {
      const promessa = criarGestor().criar(usuario2, {
        nome: "sono",
        paiId: saude2,
      });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        '"Saúde" já tem uma subcategoria chamada "Sono".',
      );
    });

    it("recusa o nome de uma irma arquivada", async () => {
      const antiga = await criarSubcategoria(usuario2, "Antiga", carreira2);
      await arquivar(usuario2, antiga);

      const promessa = criarGestor().criar(usuario2, {
        nome: "ANTIGA",
        paiId: carreira2,
      });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        '"Carreira" já tem uma subcategoria chamada "Antiga".',
      );
    });

    it("aceita um nome de 40 caracteres", async () => {
      const nome = "a".repeat(40);

      const criada = await criarGestor().criar(usuario2, { nome, cor: "roxo" });

      expect(criada.nome).toBe(nome);
    });

    it("recusa uma subcategoria numa categoria arquivada", async () => {
      const arquivada = await criarCategoria(usuario2, "Arquivada na criação");
      await arquivar(usuario2, arquivada);

      const promessa = criarGestor().criar(usuario2, {
        nome: "Nova",
        paiId: arquivada,
      });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        'A categoria "Arquivada na criação" está arquivada.',
      );
    });

    it("recusa uma subcategoria dentro de uma subcategoria", async () => {
      const promessa = criarGestor().criar(usuario2, {
        nome: "Neta",
        paiId: sono2,
      });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        '"Sono" é uma subcategoria e não pode ter subcategorias.',
      );
    });

    it.each([
      ["de outro usuario", saude1],
      ["inexistente", idInexistente],
    ])("recusa um pai %s como nao encontrado", async (_caso, paiId) => {
      const promessa = criarGestor().criar(usuario2, {
        nome: "Intrusa",
        paiId,
      });

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow("Categoria nao encontrada");
    });

    it.each([
      ["nome so de espacos", { nome: "   ", cor: "azul" }, "nome: nome nao pode ser vazio"],
      ["nome ausente", { cor: "azul" }, "nome: nome deve ser um texto"],
      [
        "nome com 41 caracteres",
        { nome: "a".repeat(41), cor: "azul" },
        "nome: nome deve ter no maximo 40 caracteres",
      ],
      [
        "cor fora da paleta",
        { nome: "Dourada", cor: "dourado" },
        "cor: cor deve ser uma das cores da paleta",
      ],
      ["categoria sem cor", { nome: "Sem cor" }, "cor: a categoria precisa de uma cor"],
      [
        "cor numa subcategoria",
        { nome: "Com cor", cor: "azul", paiId: saude2 },
        "cor: a subcategoria nao tem cor",
      ],
      [
        "paiId fracionario",
        { nome: "Meia", paiId: 1.5 },
        "paiId: paiId deve ser um numero inteiro",
      ],
      ["paiId em texto", { nome: "Texto", paiId: "13" }, "paiId: paiId deve ser um numero"],
      ["corpo que nao e objeto", "Saúde", "Dados da categoria devem formar um objeto"],
    ])("recusa %s com 422", async (_caso, corpo, mensagem) => {
      const promessa = criarGestor().criar(usuario2, corpo);

      await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(promessa).rejects.toThrow(mensagem);
      await expect(promessa).rejects.toMatchObject({ status: 422 });
    });
  });

  describe("editar", () => {
    it("renomeia e troca a cor de uma categoria", async () => {
      const id = await criarCategoria(usuario2, "Projeto", "azul");

      const editada = await criarGestor().editar(
        usuario2,
        { id: String(id) },
        { nome: " Projetos ", cor: "turquesa" },
      );

      expect(editada).toBeInstanceOf(CategoriaDto);
      expect(editada).toEqual({
        id,
        nome: "Projetos",
        cor: "turquesa",
        paiId: null,
        arquivada: false,
        subcategorias: [],
      });
    });

    it("devolve a categoria com as subcategorias, e aceita mudar so a caixa do proprio nome", async () => {
      const editada = await criarGestor().editar(
        usuario4,
        { id: String(carreira4) },
        { nome: "CARREIRA" },
      );

      expect(editada).toEqual({
        id: carreira4,
        nome: "CARREIRA",
        cor: "azul",
        paiId: null,
        arquivada: false,
        subcategorias: [
          sub(concursos4, "Concursos", carreira4),
          sub(faculdade4, "Faculdade", carreira4),
          sub(trabalho4, "Trabalho", carreira4),
        ],
      });
    });

    it("corpo vazio nao muda nada", async () => {
      const editada = await criarGestor().editar(
        usuario4,
        { id: String(far4) },
        {},
      );

      expect(editada).toEqual({
        id: far4,
        nome: "FAR",
        cor: "rosa",
        paiId: null,
        arquivada: false,
        subcategorias: [
          sub(aparencia4, "Aparência", far4),
          sub(habilidadesSociais4, "Habilidades sociais", far4),
        ],
      });
    });

    it("recusa renomear para o nome de uma categoria irma, com outra caixa", async () => {
      const promessa = criarGestor().editar(
        usuario2,
        { id: String(far2) },
        { nome: "carreira" },
      );

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        'Já existe uma categoria chamada "Carreira".',
      );
    });

    it("recusa renomear para o nome de uma subcategoria irma, com outra caixa", async () => {
      const promessa = criarGestor().editar(
        usuario2,
        { id: String(aparencia2) },
        { nome: "habilidades SOCIAIS" },
      );

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        '"FAR" já tem uma subcategoria chamada "Habilidades sociais".',
      );
    });

    it("move a subcategoria para outra categoria ativa", async () => {
      const movida = await criarGestor().editar(
        usuario2,
        { id: String(faculdade2) },
        { paiId: saude2 },
      );

      expect(movida).toEqual(sub(faculdade2, "Faculdade", saude2));
      const categorias = await criarGestor().listar(usuario2);
      const saude = categorias.find((categoria) => categoria.id === saude2);
      const carreira = categorias.find((categoria) => categoria.id === carreira2);
      expect(saude?.subcategorias).toContainEqual(movida);
      expect(carreira?.subcategorias.map((sub) => sub.id)).not.toContain(
        faculdade2,
      );
    });

    it("mover a subcategoria leva os itens dela no quadro para o fim da lista nova, na ordem que tinham", async () => {
      const origem = await criarCategoria(usuario3, "Origem do backlog");
      const movida = await criarSubcategoria(usuario3, "Leva os itens", origem);
      const destino = await criarCategoria(usuario3, "Destino do backlog");
      const jaNoDestino = await criarSubcategoria(usuario3, "Ja no destino", destino);
      const item = async (
        categoriaId: number,
        ordem: number,
        descartado = false,
      ): Promise<number> => {
        const { rows } = await exigirPool().query<{ id: string }>(
          `insert into item_backlog (usuario_id, titulo, categoria_id, ordem, situacao, descartado_em)
           values ($1, 'Item da mudanca', $2, $3, $4, $5)
           returning id`,
          [
            usuario3,
            categoriaId,
            ordem,
            descartado ? "descartado" : "quadro",
            descartado ? agoraAntes : null,
          ],
        );
        return Number(rows[0]?.id);
      };
      const doDestino = await item(destino, 0);
      const daSubDoDestino = await item(jaNoDestino, 4);
      const descartadoNoDestino = await item(destino, 10, true);
      const segundo = await item(movida, 7);
      const primeiro = await item(movida, 2);
      const descartadoNaMovida = await item(movida, 3, true);
      const ficaNaOrigem = await item(origem, 1);

      await criarGestor().editar(usuario3, { id: String(movida) }, { paiId: destino });

      const { rows } = await exigirPool().query<{ id: string; ordem: number }>(
        "select id, ordem from item_backlog where id = any($1::bigint[])",
        [
          [
            doDestino,
            daSubDoDestino,
            descartadoNoDestino,
            segundo,
            primeiro,
            descartadoNaMovida,
            ficaNaOrigem,
          ],
        ],
      );
      expect(
        Object.fromEntries(rows.map((linha) => [Number(linha.id), linha.ordem])),
      ).toEqual({
        [doDestino]: 0,
        [daSubDoDestino]: 4,
        [descartadoNoDestino]: 10,
        [primeiro]: 5,
        [segundo]: 6,
        [descartadoNaMovida]: 3,
        [ficaNaOrigem]: 1,
      });
    });

    it("recusa mover para uma categoria arquivada", async () => {
      const arquivo = await criarCategoria(usuario3, "Arquivo morto");
      await arquivar(usuario3, arquivo);

      const promessa = criarGestor().editar(
        usuario3,
        { id: String(sono3) },
        { paiId: arquivo },
      );

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        'A categoria "Arquivo morto" está arquivada.',
      );
    });

    it("recusa mover para uma subcategoria", async () => {
      const promessa = criarGestor().editar(
        usuario3,
        { id: String(sono3) },
        { paiId: tratamentoDaDor3 },
      );

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        '"Tratamento da dor" é uma subcategoria e não pode ter subcategorias.',
      );
    });

    it("recusa mover para uma categoria que ja tem uma subcategoria com o mesmo nome", async () => {
      await criarSubcategoria(usuario3, "SONO", carreira3);

      const promessa = criarGestor().editar(
        usuario3,
        { id: String(sono3) },
        { paiId: carreira3 },
      );

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        '"Carreira" já tem uma subcategoria chamada "SONO".',
      );
    });

    it("recusa mover para a categoria de outro usuario como nao encontrada", async () => {
      const promessa = criarGestor().editar(
        usuario3,
        { id: String(sono3) },
        { paiId: saude1 },
      );

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow("Categoria nao encontrada");
    });

    it("a categoria de outro usuario responde nao encontrada", async () => {
      const promessa = criarGestor().editar(
        usuario2,
        { id: String(saude1) },
        { nome: "Tomada" },
      );

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow("Categoria nao encontrada");
    });

    it.each([
      ["cor numa subcategoria", sono3, { cor: "azul" }, "cor: a subcategoria nao tem cor"],
      [
        "paiId numa categoria",
        saude3,
        { paiId: carreira3 },
        "paiId: a categoria nao vira subcategoria",
      ],
      [
        "paiId nulo numa subcategoria",
        sono3,
        { paiId: null },
        "paiId: paiId deve ser o id de uma categoria",
      ],
      [
        "paiId nulo numa categoria",
        saude3,
        { paiId: null },
        "paiId: paiId deve ser o id de uma categoria",
      ],
      ["cor nula", saude3, { cor: null }, "cor: cor deve ser uma das cores da paleta"],
      ["nome vazio", saude3, { nome: "" }, "nome: nome nao pode ser vazio"],
      [
        "arquivada que nao e booleana",
        saude3,
        { arquivada: "sim" },
        "arquivada: arquivada deve ser verdadeiro ou falso",
      ],
    ])("recusa %s com 422", async (_caso, id, corpo, mensagem) => {
      const promessa = criarGestor().editar(usuario3, { id: String(id) }, corpo);

      await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(promessa).rejects.toThrow(mensagem);
      await expect(promessa).rejects.toMatchObject({ status: 422 });
    });

    it("recusa um id que nao e numero com 422", async () => {
      const promessa = criarGestor().editar(usuario3, { id: "abc" }, {});

      await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(promessa).rejects.toThrow("id: id deve ser um numero");
    });

    it("arquivar a categoria arquiva as subcategorias ativas no mesmo instante; a arquivada antes guarda o seu", async () => {
      await arquivar(usuario4, sono4, agoraAntes);

      const arquivada = await criarGestor(agoraDoTeste).editar(
        usuario4,
        { id: String(saude4) },
        { arquivada: true },
      );

      expect(arquivada).toEqual({
        id: saude4,
        nome: "Saúde",
        cor: "verde",
        paiId: null,
        arquivada: true,
        subcategorias: [
          sub(alimentacao4, "Alimentação", saude4, true),
          sub(atividadeFisica4, "Atividade física", saude4, true),
          sub(sono4, "Sono", saude4, true),
          sub(tratamentoDaDor4, "Tratamento da dor", saude4, true),
        ],
      });
      // O GET mostra as arquivadas junto, marcadas.
      expect(await criarGestor().listar(usuario4)).toContainEqual(arquivada);

      // Arquivar de novo nao muda o instante: e ele que liga as subcategorias
      // ao desarquivar.
      await arquivar(usuario4, saude4, agoraDepois);

      expect(
        await arquivadasEm([
          saude4,
          sono4,
          tratamentoDaDor4,
          atividadeFisica4,
          alimentacao4,
        ]),
      ).toEqual({
        [saude4]: agoraDoTeste,
        [sono4]: agoraAntes,
        [tratamentoDaDor4]: agoraDoTeste,
        [atividadeFisica4]: agoraDoTeste,
        [alimentacao4]: agoraDoTeste,
      });
    });

    it("desarquivar a categoria devolve as subcategorias que sairam com ela; a arquivada antes continua arquivada", async () => {
      await arquivar(usuario4, aparencia4, agoraAntes);
      await arquivar(usuario4, far4, agoraDoTeste);

      const desarquivada = await criarGestor(agoraDepois).editar(
        usuario4,
        { id: String(far4) },
        { arquivada: false },
      );

      expect(desarquivada).toEqual({
        id: far4,
        nome: "FAR",
        cor: "rosa",
        paiId: null,
        arquivada: false,
        subcategorias: [
          sub(aparencia4, "Aparência", far4, true),
          sub(habilidadesSociais4, "Habilidades sociais", far4),
        ],
      });
    });

    it("recusa desarquivar uma subcategoria cuja categoria esta arquivada", async () => {
      const temporaria = await criarCategoria(usuario2, "Temporária");
      const parte = await criarSubcategoria(usuario2, "Parte", temporaria);
      await arquivar(usuario2, temporaria);

      const promessa = criarGestor().editar(
        usuario2,
        { id: String(parte) },
        { arquivada: false },
      );

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        'A categoria "Temporária" está arquivada.',
      );
    });

    it("arquiva e desarquiva uma subcategoria de categoria ativa, sem tocar nas irmas", async () => {
      await arquivar(usuario2, alimentacao2);

      const desarquivada = await criarGestor().editar(
        usuario2,
        { id: String(alimentacao2) },
        { arquivada: false },
      );

      expect(desarquivada).toEqual(sub(alimentacao2, "Alimentação", saude2));
      expect(await arquivadasEm([saude2, sono2, alimentacao2])).toEqual({
        [saude2]: null,
        [sono2]: null,
        [alimentacao2]: null,
      });
    });
  });

  describe("excluir", () => {
    it("exclui uma categoria com subcategorias sem tarefa, e as subcategorias saem junto", async () => {
      await criarGestor().excluir(usuario3, { id: String(carreira3) });

      const nomes = (await criarGestor().listar(usuario3)).map(
        (categoria) => categoria.nome,
      );
      expect(nomes).not.toContain("Carreira");
      expect(
        await existentes([carreira3, faculdade3, concursos3, trabalho3]),
      ).toEqual([]);
    });

    it("exclui uma categoria arquivada", async () => {
      const descartavel = await criarCategoria(usuario2, "Descartável");
      await arquivar(usuario2, descartavel);

      await criarGestor().excluir(usuario2, { id: String(descartavel) });

      expect(await existentes([descartavel])).toEqual([]);
    });

    it("exclui uma subcategoria sem tarefa", async () => {
      await criarGestor().excluir(usuario2, { id: String(trabalho2) });

      expect(await existentes([trabalho2, carreira2])).toEqual([carreira2]);
    });

    it("recusa excluir a categoria quando uma subcategoria tem uma tarefa, e diz qual", async () => {
      await criarTarefaNa(usuario2, habilidadesSociais2);

      const promessa = criarGestor().excluir(usuario2, { id: String(far2) });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        '"FAR" não pode ser excluída: há tarefas em "Habilidades sociais".',
      );
      expect(
        await existentes([far2, aparencia2, habilidadesSociais2]),
      ).toEqual([far2, aparencia2, habilidadesSociais2]);
    });

    it("recusa excluir a subcategoria apontada por uma ocorrencia editada, e a categoria dela", async () => {
      // A serie fica em outra categoria (fase 22: toda tarefa tem uma), fora
      // de Saude, para so a editada estar em Sono.
      const serie = await exigirPool().query<{ id: string }>(
        `insert into tarefa (usuario_id, titulo, data, regra, categoria_id)
         values ($1, 'Serie em Aparencia', '2027-03-01', 'FREQ=DAILY;INTERVAL=1;WKST=SU', $2)
         returning id`,
        [usuario2, aparencia2],
      );
      await exigirPool().query(
        `insert into ocorrencia
           (tarefa_id, data_original, editada, titulo, descricao, data, peso, categoria_id)
         values ($1, '2027-03-02', true, 'Editada', '', '2027-03-02', 5, $2)`,
        [Number(serie.rows[0]?.id), sono2],
      );

      const daSubcategoria = criarGestor().excluir(usuario2, {
        id: String(sono2),
      });
      const daCategoria = criarGestor().excluir(usuario2, {
        id: String(saude2),
      });

      await expect(daSubcategoria).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(daSubcategoria).rejects.toThrow(
        '"Sono" tem tarefas e não pode ser excluída.',
      );
      await expect(daCategoria).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(daCategoria).rejects.toThrow(
        '"Saúde" não pode ser excluída: há tarefas em "Sono".',
      );
    });

    it("recusa excluir a categoria que tem tarefa nela e em subcategorias, e diz todas", async () => {
      const estudos = await criarCategoria(usuario4, "Estudos");
      await criarSubcategoria(usuario4, "Cursos", estudos);
      const leitura = await criarSubcategoria(usuario4, "Leitura", estudos);
      const idiomas = await criarSubcategoria(usuario4, "Idiomas", estudos);
      await criarTarefaNa(usuario4, leitura);
      await criarTarefaNa(usuario4, estudos);
      await criarTarefaNa(usuario4, idiomas);

      const promessa = criarGestor().excluir(usuario4, {
        id: String(estudos),
      });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        '"Estudos" não pode ser excluída: há tarefas em "Estudos", "Idiomas" e "Leitura".',
      );
    });

    it("recusa excluir a categoria que so ela tem tarefa", async () => {
      await criarTarefaNa(usuario2, carreira2);

      const promessa = criarGestor().excluir(usuario2, {
        id: String(carreira2),
      });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        '"Carreira" tem tarefas e não pode ser excluída.',
      );
    });

    it("recusa excluir a categoria de uma tarefa criada pela API", async () => {
      const daApi = await criarCategoria(usuario4, "Tarefa pela API");
      await gestorTarefa().criar(usuario4, {
        categoriaId: daApi,
        titulo: "Criada pela API",
        data: "2027-03-01",
      });

      const promessa = criarGestor().excluir(usuario4, { id: String(daApi) });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        '"Tarefa pela API" tem tarefas e não pode ser excluída.',
      );
      expect(await existentes([daApi])).toEqual([daApi]);
    });

    it("recusa excluir a categoria de uma ocorrencia editada pela API", async () => {
      const daSerie = await criarCategoria(usuario4, "Serie pela API");
      const daOcorrencia = await criarCategoria(usuario4, "Ocorrencia pela API");
      const { tarefa: serie } = await gestorTarefa().criar(usuario4, {
        categoriaId: daSerie,
        titulo: "Serie criada pela API",
        data: "2027-03-01",
        repeticao: { frequencia: "diaria", intervalo: 1, termino: { tipo: "apos", ocorrencias: 3 } },
      });
      await gestorTarefa().editar(
        usuario4,
        { id: String(serie.id) },
        { escopo: "esta", dataOriginal: "2027-03-02", categoriaId: daOcorrencia },
      );

      const promessa = criarGestor().excluir(usuario4, { id: String(daOcorrencia) });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        '"Ocorrencia pela API" tem tarefas e não pode ser excluída.',
      );
      expect(await existentes([daOcorrencia])).toEqual([daOcorrencia]);
    });

    it("aceita excluir a categoria cuja unica ocorrencia editada foi excluida com esta", async () => {
      const daSerie = await criarCategoria(usuario4, "Serie que fica");
      const daOcorrencia = await criarCategoria(usuario4, "So da ocorrencia excluida");
      const { tarefa: serie } = await gestorTarefa().criar(usuario4, {
        categoriaId: daSerie,
        titulo: "Serie com a ocorrencia excluida",
        data: "2027-03-08",
        repeticao: { frequencia: "diaria", intervalo: 1, termino: { tipo: "apos", ocorrencias: 3 } },
      });
      const parametros = { id: String(serie.id) };
      const ocorrencia = { escopo: "esta", dataOriginal: "2027-03-09" };
      await gestorTarefa().editar(usuario4, parametros, { ...ocorrencia, categoriaId: daOcorrencia });
      await gestorTarefa().excluir(usuario4, parametros, ocorrencia);

      await criarGestor().excluir(usuario4, { id: String(daOcorrencia) });

      expect(await existentes([daSerie, daOcorrencia])).toEqual([daSerie]);
    });

    it("recusa excluir uma categoria que tem itens no backlog", async () => {
      const cat = await criarCategoria(usuario2, "Com Backlog");
      await exigirPool().query(
        `insert into item_backlog (usuario_id, titulo, categoria_id, ordem, situacao)
         values ($1, 'Item teste', $2, 0, 'quadro')`,
        [usuario2, cat],
      );

      const promessa = criarGestor().excluir(usuario2, { id: String(cat) });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        "Não é possível excluir uma categoria com itens no backlog.",
      );
      expect(await existentes([cat])).toEqual([cat]);
    });

    it("recusa excluir a categoria quando uma subcategoria tem item no backlog", async () => {
      const pai = await criarCategoria(usuario2, "Pai com Backlog na Filha");
      const subcat = await criarSubcategoria(usuario2, "Filha com Backlog", pai);
      await exigirPool().query(
        `insert into item_backlog (usuario_id, titulo, categoria_id, ordem, situacao, descartado_em)
         values ($1, 'Item descartado', $2, 0, 'descartado', now())`,
        [usuario2, subcat],
      );

      const promessa = criarGestor().excluir(usuario2, { id: String(pai) });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        "Não é possível excluir uma categoria com itens no backlog.",
      );
      expect(await existentes([pai, subcat])).toEqual([pai, subcat]);
    });

    it("recusa excluir a categoria alvo de uma meta", async () => {
      const cat = await criarCategoria(usuario2, "Com Meta");
      await gestorMeta().criar(usuario2, { hoje: "2026-11-04" }, metaSemanalEm(cat));

      const promessa = criarGestor().excluir(usuario2, { id: String(cat) });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow("Não é possível excluir uma categoria com metas.");
      expect(await existentes([cat])).toEqual([cat]);
    });

    it("recusa excluir a categoria cuja subcategoria e alvo de uma meta encerrada", async () => {
      const pai = await criarCategoria(usuario2, "Pai com Meta na Filha");
      const subcat = await criarSubcategoria(usuario2, "Filha com Meta", pai);
      const meta = await gestorMeta().criar(
        usuario2,
        { hoje: "2026-10-14" },
        metaSemanalEm(subcat),
      );
      await gestorMeta().encerrar(usuario2, { id: String(meta.id) }, { hoje: "2026-11-04" });

      const promessa = criarGestor().excluir(usuario2, { id: String(pai) });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow("Não é possível excluir uma categoria com metas.");
      expect(await existentes([pai, subcat])).toEqual([pai, subcat]);
    });

    it("exclui a categoria depois de excluir a meta dela", async () => {
      const cat = await criarCategoria(usuario2, "Meta Excluida");
      const meta = await gestorMeta().criar(usuario2, { hoje: "2026-11-04" }, metaSemanalEm(cat));
      await gestorMeta().excluir(usuario2, { id: String(meta.id) });

      await criarGestor().excluir(usuario2, { id: String(cat) });

      expect(await existentes([cat])).toEqual([]);
    });

    it("a categoria de outro usuario responde nao encontrada e continua la", async () => {
      const promessa = criarGestor().excluir(usuario2, { id: String(saude1) });

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow("Categoria nao encontrada");
      expect(await existentes([saude1])).toEqual([saude1]);
    });

    it("recusa um id que nao e positivo com 422", async () => {
      const promessa = criarGestor().excluir(usuario2, { id: "0" });

      await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(promessa).rejects.toThrow("id: id deve ser maior que zero");
    });
  });
});
