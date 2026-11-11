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
import { RepositorioCategoriaEmBDR } from "../../../src/modulos/categoria/RepositorioCategoriaEmBDR.js";
import { GestorMeta } from "../../../src/modulos/meta/GestorMeta.js";
import { MetaDto } from "../../../src/modulos/meta/MetaDto.js";
import { RepositorioMetaEmBDR } from "../../../src/modulos/meta/RepositorioMetaEmBDR.js";
import { ValidadorMeta } from "../../../src/modulos/meta/ValidadorMeta.js";
import { type Relogio } from "../../../src/modulos/relogio/Relogio.js";
import { RepositorioTarefaEmBDR } from "../../../src/modulos/tarefa/RepositorioTarefaEmBDR.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

const agoraDoTeste = "2026-11-04T15:00:00.000Z";

// A lista inicial da massa (api/sql/teste/007-categorias.sql). O usuario 1
// cria, edita, encerra e exclui; o 2 e o "outro usuario"; o 3 so lista.
const usuario1 = 1;
const saude1 = 1;
const sono1 = 2;
const usuario2 = 2;
const saude2 = 13;
const usuario3 = 3;
const saude3 = 25;
const carreira3 = 33;
const idInexistente = 999_999;

// 01/11/2026 e um domingo. A semana de "hoje" vai de 01/11 a 07/11.
const hoje = "2026-11-04";
/** A hora do agora: a lista das metas (fase 57) a pede junto com o hoje. */
const hora = "10:00";
const domingoDeHoje = "2026-11-01";
const sabadoAnterior = "2026-10-31";

const MENSAGEM_NAO_ENCONTRADA = "Meta nao encontrada";

type Corpo = Record<string, unknown>;

describe("GestorMeta", () => {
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

  function criarGestor(): GestorMeta {
    const relogio: Relogio = { agora: () => new Date(agoraDoTeste) };

    return new GestorMeta(
      new RepositorioMetaEmBDR(exigirPool()),
      new RepositorioCategoriaEmBDR(exigirPool()),
      new RepositorioTarefaEmBDR(exigirPool()),
      new ValidadorMeta(),
      relogio,
    );
  }

  function criar(usuarioId: number, corpo: Corpo, hojeDoPedido = hoje): Promise<MetaDto> {
    return criarGestor().criar(usuarioId, { hoje: hojeDoPedido }, corpo);
  }

  function semanal(valor = 3, categoriaId: number | null = null): Corpo {
    return { categoriaId, medida: "vezes", periodo: "semanal", valor };
  }

  function fixa(de: string, ate: string, valor = 80, categoriaId: number | null = saude1): Corpo {
    return { categoriaId, medida: "produtividade", periodo: "fixo", valor, de, ate };
  }

  function editar(
    usuarioId: number,
    id: number,
    corpo: Corpo,
    hojeDoPedido = hoje,
  ): Promise<MetaDto> {
    return criarGestor().editar(usuarioId, { id: String(id) }, { hoje: hojeDoPedido }, corpo);
  }

  function encerrar(usuarioId: number, id: number, hojeDoPedido = hoje): Promise<MetaDto> {
    return criarGestor().encerrar(usuarioId, { id: String(id) }, { hoje: hojeDoPedido });
  }

  async function alteracoesDo(usuarioId: number): Promise<number> {
    const { rows } = await exigirPool().query<{ total: string }>(
      "select count(*) as total from alteracao where usuario_id = $1",
      [usuarioId],
    );
    return Number(rows[0]?.total);
  }

  async function criarCategoriaArquivada(usuarioId: number, nome: string): Promise<number> {
    const { rows } = await exigirPool().query<{ id: string }>(
      `insert into categoria (usuario_id, nome, cor, arquivada_em)
       values ($1, $2, 'cinza', $3)
       returning id`,
      [usuarioId, nome, agoraDoTeste],
    );
    return Number(rows[0]?.id);
  }

  async function esperarEntradaInvalida(
    promessa: Promise<unknown>,
    mensagens: string[],
  ): Promise<void> {
    const erro: unknown = await promessa.then(
      () => undefined,
      (falha: unknown) => falha,
    );
    expect(erro).toBeInstanceOf(EntradaInvalidaException);
    expect((erro as EntradaInvalidaException).status).toBe(422);
    expect((erro as EntradaInvalidaException).mensagens).toEqual(mensagens);
  }

  describe("criar", () => {
    it.each([
      ["no domingo", "2026-11-01"],
      ["no meio da semana", "2026-11-04"],
      ["no sabado", "2026-11-07"],
    ])("cria a semanal %s: de no domingo da semana de hoje, ate nulo e uma vigencia", async (_quando, hojeDoPedido) => {
      const meta = await criar(usuario1, semanal(3), hojeDoPedido);

      expect(meta).toBeInstanceOf(MetaDto);
      expect(meta).toEqual({
        id: expect.any(Number) as number,
        categoriaId: null,
        medida: "vezes",
        periodo: "semanal",
        de: domingoDeHoje,
        ate: null,
        valores: [{ desde: domingoDeHoje, valor: 3 }],
      });
    });

    it("cria a de periodo fixo com de e ate, comecando antes de hoje; o valor vale desde de", async () => {
      const meta = await criar(usuario1, fixa("2026-10-01", "2026-12-31", 80, sono1));

      expect(meta).toEqual({
        id: expect.any(Number) as number,
        categoriaId: sono1,
        medida: "produtividade",
        periodo: "fixo",
        de: "2026-10-01",
        ate: "2026-12-31",
        valores: [{ desde: "2026-10-01", valor: 80 }],
      });
    });

    it("aceita a fixa de um dia so e a de PERIODO_MAXIMO_DIAS", async () => {
      const umDia = await criar(usuario1, fixa("2026-11-10", "2026-11-10"));
      const maxima = await criar(usuario1, fixa("2026-01-01", "2036-01-09"));

      expect(umDia).toEqual(expect.objectContaining({ de: "2026-11-10", ate: "2026-11-10" }));
      expect(maxima).toEqual(expect.objectContaining({ de: "2026-01-01", ate: "2036-01-09" }));
    });

    it("recusa de ou ate na semanal", async () => {
      await esperarEntradaInvalida(
        criar(usuario1, { ...semanal(), de: "2026-11-01", ate: "2026-11-07" }),
        ["de: so a meta de periodo fixo tem de", "ate: so a meta de periodo fixo tem ate"],
      );
    });

    it("recusa a fixa sem de ou sem ate", async () => {
      const { de: _de, ate: _ate, ...semDatas } = fixa("2026-11-01", "2026-11-30");

      await esperarEntradaInvalida(criar(usuario1, semDatas), [
        "de: de e obrigatorio na meta de periodo fixo",
        "ate: ate e obrigatorio na meta de periodo fixo",
      ]);
      await esperarEntradaInvalida(criar(usuario1, { ...semDatas, de: "2026-11-01" }), [
        "ate: ate e obrigatorio na meta de periodo fixo",
      ]);
    });

    it("recusa a fixa com de depois de ate", async () => {
      await esperarEntradaInvalida(criar(usuario1, fixa("2026-11-30", "2026-11-29")), [
        "de deve ser anterior ou igual a ate",
      ]);
    });

    it("recusa a fixa com mais de PERIODO_MAXIMO_DIAS", async () => {
      await esperarEntradaInvalida(criar(usuario1, fixa("2026-01-01", "2036-01-10")), [
        "o periodo deve ter no maximo 3660 dias",
      ]);
    });

    it("recusa datas que nao sao data civil", async () => {
      await esperarEntradaInvalida(criar(usuario1, fixa("2026-02-30", "2026-11")), [
        "de: de deve ser uma data valida no formato AAAA-MM-DD",
        "ate: ate deve ser uma data valida no formato AAAA-MM-DD",
      ]);
    });

    it.each([
      ["produtividade", 1, 100, "valor: valor deve ser entre 1 e 100"],
      ["vezes", 1, 999, "valor: valor deve ser entre 1 e 999"],
      ["horas", 1, 59_940, "valor: valor deve ser entre 1 e 59940"],
    ])("aceita %s de %i a %i e recusa fora da faixa", async (medida, minimo, maximo, mensagem) => {
      const corpo = (valor: number): Corpo => ({ ...semanal(valor), medida });

      expect(await criar(usuario1, corpo(minimo))).toEqual(
        expect.objectContaining({ medida, valores: [{ desde: domingoDeHoje, valor: minimo }] }),
      );
      expect(await criar(usuario1, corpo(maximo))).toEqual(
        expect.objectContaining({ medida, valores: [{ desde: domingoDeHoje, valor: maximo }] }),
      );
      await esperarEntradaInvalida(criar(usuario1, corpo(minimo - 1)), [mensagem]);
      await esperarEntradaInvalida(criar(usuario1, corpo(maximo + 1)), [mensagem]);
    });

    it("recusa valor que nao e inteiro, medida e periodo fora da lista e o alvo ausente", async () => {
      await esperarEntradaInvalida(
        criar(usuario1, { medida: "pontos", periodo: "mensal", valor: 1.5 }),
        [
          "categoriaId: categoriaId deve ser um numero ou nulo",
          "medida: medida deve ser produtividade, vezes ou horas",
          "periodo: periodo deve ser semanal ou fixo",
          "valor: valor deve ser um numero inteiro",
        ],
      );
    });

    it("aceita uma subcategoria como alvo", async () => {
      const meta = await criar(usuario1, semanal(2, sono1));

      expect(meta.categoriaId).toBe(sono1);
    });

    it("recusa a categoria de outro usuario e a inexistente com 422", async () => {
      await esperarEntradaInvalida(criar(usuario1, semanal(3, saude2)), [
        "categoriaId: categoria nao encontrada",
      ]);
      await esperarEntradaInvalida(criar(usuario1, semanal(3, idInexistente)), [
        "categoriaId: categoria nao encontrada",
      ]);
    });

    it("recusa a categoria arquivada, como na tarefa", async () => {
      const arquivada = await criarCategoriaArquivada(usuario1, "Arquivada da meta");

      const promessa = criar(usuario1, semanal(3, arquivada));

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow('A categoria "Arquivada da meta" está arquivada.');
    });

    it("exige o hoje do navegador", async () => {
      await esperarEntradaInvalida(criarGestor().criar(usuario1, {}, semanal()), [
        "hoje: hoje deve ser uma data no formato AAAA-MM-DD",
      ]);
    });

    it("nao grava no diario do desfazer nem responde alteracaoId", async () => {
      const antes = await alteracoesDo(usuario1);

      const meta = await criar(usuario1, semanal());

      expect(await alteracoesDo(usuario1)).toBe(antes);
      expect(meta).not.toHaveProperty("alteracaoId");
    });
  });

  describe("listar", () => {
    it("lista as metas do usuario, em ordem de criacao, com as vigencias em ordem de desde", async () => {
      const primeira = await criar(usuario3, semanal(3, carreira3), "2026-10-14");
      await editar(usuario3, primeira.id, { valor: 5 }, "2026-11-04");
      await editar(usuario3, primeira.id, { valor: 4 }, "2026-10-21");
      const segunda = await criar(usuario3, {
        categoriaId: saude3,
        medida: "horas",
        periodo: "fixo",
        valor: 600,
        de: "2026-11-01",
        ate: "2026-12-31",
      });
      await criar(usuario2, semanal());

      const metas = await criarGestor().listar(usuario3, { hoje, hora });

      expect(metas).toHaveLength(2);
      expect(metas[0]).toBeInstanceOf(MetaDto);
      // Fase 57: cada meta traz tambem o progresso (GestorMeta.progresso.spec.ts).
      expect(metas).toEqual([
        expect.objectContaining({
          id: primeira.id,
          categoriaId: carreira3,
          medida: "vezes",
          periodo: "semanal",
          de: "2026-10-11",
          ate: null,
          valores: [
            { desde: "2026-10-11", valor: 3 },
            { desde: "2026-10-18", valor: 4 },
            { desde: "2026-11-01", valor: 5 },
          ],
        }),
        expect.objectContaining({
          id: segunda.id,
          categoriaId: saude3,
          medida: "horas",
          periodo: "fixo",
          de: "2026-11-01",
          ate: "2026-12-31",
          valores: [{ desde: "2026-11-01", valor: 600 }],
        }),
      ]);
    });
  });

  describe("editar", () => {
    it("muda o valor da semanal em duas semanas diferentes: duas vigencias, e as anteriores ficam", async () => {
      const meta = await criar(usuario1, semanal(3));

      await editar(usuario1, meta.id, { valor: 4 }, "2026-11-18");
      const editada = await editar(usuario1, meta.id, { valor: 5 }, "2026-11-25");

      expect(editada).toBeInstanceOf(MetaDto);
      expect(editada.valores).toEqual([
        { desde: "2026-11-01", valor: 3 },
        { desde: "2026-11-15", valor: 4 },
        { desde: "2026-11-22", valor: 5 },
      ]);
      expect(editada).toEqual(expect.objectContaining({ de: domingoDeHoje, ate: null }));
    });

    it("muda o valor da semanal duas vezes na mesma semana: uma vigencia, com o ultimo", async () => {
      const meta = await criar(usuario1, semanal(3));

      await editar(usuario1, meta.id, { valor: 4 }, "2026-11-16");
      const editada = await editar(usuario1, meta.id, { valor: 6 }, "2026-11-21");

      expect(editada.valores).toEqual([
        { desde: "2026-11-01", valor: 3 },
        { desde: "2026-11-15", valor: 6 },
      ]);
    });

    it("mudar o valor na semana em que a semanal comecou troca a primeira vigencia", async () => {
      const meta = await criar(usuario1, semanal(3));

      const editada = await editar(usuario1, meta.id, { valor: 7 }, "2026-11-06");

      expect(editada.valores).toEqual([{ desde: domingoDeHoje, valor: 7 }]);
    });

    it("um hoje antes do comeco da semanal vale desde o comeco", async () => {
      const meta = await criar(usuario1, semanal(3));

      const editada = await editar(usuario1, meta.id, { valor: 8 }, "2026-10-20");

      expect(editada.valores).toEqual([{ desde: domingoDeHoje, valor: 8 }]);
    });

    it("recusa de e ate na semanal", async () => {
      const meta = await criar(usuario1, semanal(3));

      await esperarEntradaInvalida(
        editar(usuario1, meta.id, { valor: 4, de: "2026-11-08", ate: "2026-11-14" }),
        ["de: so a meta de periodo fixo tem de", "ate: so a meta de periodo fixo tem ate"],
      );
    });

    it("recusa o valor fora da faixa da medida da meta", async () => {
      const meta = await criar(usuario1, fixa("2026-11-01", "2026-11-30", 80));

      await esperarEntradaInvalida(editar(usuario1, meta.id, { valor: 101 }), [
        "valor: valor deve ser entre 1 e 100",
      ]);
    });

    it("edita o valor da fixa: a vigencia unica troca", async () => {
      const meta = await criar(usuario1, fixa("2026-11-01", "2026-12-31", 80));

      const editada = await editar(usuario1, meta.id, { valor: 70 });

      expect(editada).toEqual(
        expect.objectContaining({
          de: "2026-11-01",
          ate: "2026-12-31",
          valores: [{ desde: "2026-11-01", valor: 70 }],
        }),
      );
    });

    it("edita as datas da fixa: o valor passa a valer desde o de novo", async () => {
      const meta = await criar(usuario1, fixa("2026-11-01", "2026-12-31", 80));

      const deNovo = await editar(usuario1, meta.id, { de: "2026-10-15" });
      const tudoNovo = await editar(usuario1, meta.id, {
        de: "2026-12-01",
        ate: "2027-01-31",
        valor: 90,
      });

      expect(deNovo).toEqual(
        expect.objectContaining({
          de: "2026-10-15",
          ate: "2026-12-31",
          valores: [{ desde: "2026-10-15", valor: 80 }],
        }),
      );
      expect(tudoNovo).toEqual(
        expect.objectContaining({
          de: "2026-12-01",
          ate: "2027-01-31",
          valores: [{ desde: "2026-12-01", valor: 90 }],
        }),
      );
    });

    it("recusa na fixa um de depois do ate guardado e um periodo maior que o maximo", async () => {
      const meta = await criar(usuario1, fixa("2026-11-01", "2026-11-30", 80));

      await esperarEntradaInvalida(editar(usuario1, meta.id, { de: "2026-12-01" }), [
        "de deve ser anterior ou igual a ate",
      ]);
      await esperarEntradaInvalida(editar(usuario1, meta.id, { ate: "2036-11-09" }), [
        "o periodo deve ter no maximo 3660 dias",
      ]);
    });

    it("recusa mandar o alvo, a medida ou o periodo", async () => {
      const meta = await criar(usuario1, fixa("2026-11-01", "2026-11-30", 80));

      await esperarEntradaInvalida(
        editar(usuario1, meta.id, { categoriaId: sono1, medida: "vezes", periodo: "semanal" }),
        [
          "categoriaId: o alvo da meta nao se edita",
          "medida: a medida da meta nao se edita",
          "periodo: o periodo da meta nao se edita",
        ],
      );
      await esperarEntradaInvalida(editar(usuario1, meta.id, { categoriaId: null }), [
        "categoriaId: o alvo da meta nao se edita",
      ]);
    });

    it("recusa editar a semanal encerrada", async () => {
      const meta = await criar(usuario1, semanal(3), "2026-10-14");
      await encerrar(usuario1, meta.id);

      const promessa = editar(usuario1, meta.id, { valor: 4 });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow("A meta encerrada não se edita.");
    });

    it("a meta de outro usuario responde nao encontrada e nao muda", async () => {
      const doOutro = await criar(usuario2, semanal(3));

      const promessa = editar(usuario1, doOutro.id, { valor: 9 });

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow(MENSAGEM_NAO_ENCONTRADA);
      const [daLista] = (await criarGestor().listar(usuario2, { hoje, hora })).filter((m) => m.id === doOutro.id);
      expect(daLista?.valores).toEqual([{ desde: domingoDeHoje, valor: 3 }]);
    });

    it("exige o hoje do navegador e um id valido", async () => {
      const meta = await criar(usuario1, semanal(3));

      await esperarEntradaInvalida(
        criarGestor().editar(usuario1, { id: String(meta.id) }, { hoje: "2026-13-01" }, { valor: 4 }),
        ["hoje: hoje deve ser uma data valida no formato AAAA-MM-DD"],
      );
      await esperarEntradaInvalida(
        criarGestor().editar(usuario1, { id: "0" }, { hoje }, { valor: 4 }),
        ["id: id deve ser maior que zero"],
      );
    });

    it("nao grava no diario do desfazer", async () => {
      const meta = await criar(usuario1, semanal(3));
      const antes = await alteracoesDo(usuario1);

      const editada = await editar(usuario1, meta.id, { valor: 4 }, "2026-11-18");

      expect(await alteracoesDo(usuario1)).toBe(antes);
      expect(editada).not.toHaveProperty("alteracaoId");
    });
  });

  describe("encerrar", () => {
    it("encerra a semanal antiga no sabado da semana anterior a de hoje", async () => {
      const meta = await criar(usuario1, semanal(3), "2026-10-14");

      const encerrada = await encerrar(usuario1, meta.id);

      expect(encerrada).toBeInstanceOf(MetaDto);
      expect(encerrada).toEqual(
        expect.objectContaining({
          id: meta.id,
          de: "2026-10-11",
          ate: sabadoAnterior,
          valores: [{ desde: "2026-10-11", valor: 3 }],
        }),
      );
    });

    it("encerrar apaga a vigencia que so comecaria depois da ultima semana", async () => {
      const meta = await criar(usuario1, semanal(3), "2026-10-14");
      await editar(usuario1, meta.id, { valor: 4 }, "2026-10-21");
      await editar(usuario1, meta.id, { valor: 5 }, hoje);

      const encerrada = await encerrar(usuario1, meta.id);

      expect(encerrada.valores).toEqual([
        { desde: "2026-10-11", valor: 3 },
        { desde: "2026-10-18", valor: 4 },
      ]);
    });

    it("recusa a semanal que comecou na semana de hoje", async () => {
      const meta = await criar(usuario1, semanal(3));

      const promessa = encerrar(usuario1, meta.id, "2026-11-07");

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        "A meta começou nesta semana e não pode ser encerrada: exclua-a.",
      );
    });

    it("recusa a semanal com um hoje antes do comeco dela", async () => {
      const meta = await criar(usuario1, semanal(3));

      const promessa = encerrar(usuario1, meta.id, "2026-10-20");

      await expect(promessa).rejects.toThrow(
        "A meta começou nesta semana e não pode ser encerrada: exclua-a.",
      );
    });

    it("recusa a de periodo fixo", async () => {
      const meta = await criar(usuario1, fixa("2026-10-01", "2026-10-31"));

      const promessa = encerrar(usuario1, meta.id);

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow("Só a meta semanal se encerra.");
    });

    it("recusa a ja encerrada", async () => {
      const meta = await criar(usuario1, semanal(3), "2026-10-14");
      await encerrar(usuario1, meta.id);

      const promessa = encerrar(usuario1, meta.id, "2026-11-25");

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow("A meta já está encerrada.");
    });

    it("a meta de outro usuario responde nao encontrada", async () => {
      const doOutro = await criar(usuario2, semanal(3), "2026-10-14");

      const promessa = encerrar(usuario1, doOutro.id);

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow(MENSAGEM_NAO_ENCONTRADA);
    });

    it("exige o hoje do navegador e nao grava no diario do desfazer", async () => {
      const meta = await criar(usuario1, semanal(3), "2026-10-14");
      const antes = await alteracoesDo(usuario1);

      await esperarEntradaInvalida(
        criarGestor().encerrar(usuario1, { id: String(meta.id) }, {}),
        ["hoje: hoje deve ser uma data no formato AAAA-MM-DD"],
      );
      const encerrada = await encerrar(usuario1, meta.id);

      expect(await alteracoesDo(usuario1)).toBe(antes);
      expect(encerrada).not.toHaveProperty("alteracaoId");
    });
  });

  describe("excluir", () => {
    it("apaga a meta e as vigencias, sem gravar no diario do desfazer", async () => {
      const meta = await criar(usuario1, semanal(3), "2026-10-14");
      await editar(usuario1, meta.id, { valor: 4 }, hoje);
      const antes = await alteracoesDo(usuario1);

      const resultado = await criarGestor().excluir(usuario1, { id: String(meta.id) });

      expect(resultado).toBeUndefined();
      expect((await criarGestor().listar(usuario1, { hoje, hora })).map((m) => m.id)).not.toContain(meta.id);
      const { rows } = await exigirPool().query<{ total: string }>(
        "select count(*) as total from meta_valor where meta_id = $1",
        [meta.id],
      );
      expect(Number(rows[0]?.total)).toBe(0);
      expect(await alteracoesDo(usuario1)).toBe(antes);
    });

    it("exclui a encerrada e a fixa", async () => {
      const encerrada = await criar(usuario1, semanal(3), "2026-10-14");
      await encerrar(usuario1, encerrada.id);
      const fixaCriada = await criar(usuario1, fixa("2026-11-01", "2026-11-30"));

      await criarGestor().excluir(usuario1, { id: String(encerrada.id) });
      await criarGestor().excluir(usuario1, { id: String(fixaCriada.id) });

      const ids = (await criarGestor().listar(usuario1, { hoje, hora })).map((m) => m.id);
      expect(ids).not.toContain(encerrada.id);
      expect(ids).not.toContain(fixaCriada.id);
    });

    it("a meta de outro usuario responde nao encontrada e continua la", async () => {
      const doOutro = await criar(usuario2, semanal(3));

      const promessa = criarGestor().excluir(usuario1, { id: String(doOutro.id) });

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow(MENSAGEM_NAO_ENCONTRADA);
      expect((await criarGestor().listar(usuario2, { hoje, hora })).map((m) => m.id)).toContain(doOutro.id);
    });

    it("a meta inexistente responde nao encontrada", async () => {
      const promessa = criarGestor().excluir(usuario1, { id: String(idInexistente) });

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
    });
  });
});
