import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import { NaoEncontradoException } from "../../../src/excecoes/NaoEncontradoException.js";
import { Analise, type Numeros } from "../../../src/modulos/analise/Analise.js";
import { CargaDoDia } from "../../../src/modulos/analise/Carga.js";
import { FatiasDaAnalise } from "../../../src/modulos/analise/Fatias.js";
import { GestorAnalise } from "../../../src/modulos/analise/GestorAnalise.js";
import { ValidadorAnalise } from "../../../src/modulos/analise/ValidadorAnalise.js";
import { GestorCategoria } from "../../../src/modulos/categoria/GestorCategoria.js";
import { RepositorioCategoriaEmBDR } from "../../../src/modulos/categoria/RepositorioCategoriaEmBDR.js";
import { ValidadorCategoria } from "../../../src/modulos/categoria/ValidadorCategoria.js";
import { GestorProdutividade } from "../../../src/modulos/produtividade/GestorProdutividade.js";
import { ValidadorProdutividade } from "../../../src/modulos/produtividade/ValidadorProdutividade.js";
import { type Relogio } from "../../../src/modulos/relogio/Relogio.js";
import { GestorTarefa } from "../../../src/modulos/tarefa/GestorTarefa.js";
import { RepositorioTarefaEmBDR } from "../../../src/modulos/tarefa/RepositorioTarefaEmBDR.js";
import { ValidadorTarefa } from "../../../src/modulos/tarefa/ValidadorTarefa.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");

// Ancorado na massa de api/sql/teste/ (usuario 1; o agora e terca, 06/10/2026,
// as 10:00, o relogio do E2E): a semana do design 4.1 (010-tarefas.sql), as
// series (020) e a semana da duracao (040-grade-duracao.sql, junho de 2026).
// Ids da lista inicial (007). O concluido e o que conta sao so o que ja
// terminou no agora (design 4.1, 2); o planejado, tudo do periodo.
const usuario = 1;
const hoje = "2026-10-06";
const hora = "10:00";
const semana = { de: "2026-10-04", ate: "2026-10-10", hoje, hora };
/** Depois da semana do design: tudo dela ja terminou. */
const depoisDaSemana = { hoje: "2026-10-11", hora: "00:00" };
/** Depois de outubro: tudo dele ja terminou. */
const emNovembro = { hoje: "2026-11-01", hora: "00:00" };
const SAUDE = 1;
const SONO = 2;
const TRATAMENTO_DA_DOR = 3;
const ATIVIDADE_FISICA = 4;
const FAR = 6;
const APARENCIA = 7;
const HABILIDADES_SOCIAIS = 8;
const CARREIRA = 9;
const CONCURSOS = 11;
/** "Saude" do usuario 2. */
const CATEGORIA_DE_OUTRO_USUARIO = 13;

const n = (planejado: number, concluido: number, contam: number, cumprimento: number | null): Numeros => ({
  planejado,
  concluido,
  contam,
  cumprimento,
});
const SEM_HORAS = n(0, 0, 0, null);

// Fase 53: a semana de dom 02 a sab 08/05/2027, sem nada na massa. Na terca,
// 04/05, 2 h de Concursos sem hora (concluida) e Saude sem hora nem duracao; na
// quarta, Concursos das 09:00 as 10:30. O agora e quarta, a 00:00: as de
// terca, sem hora, acabaram de terminar, e a de quarta ainda nao.
const semanaDaDuracao = { de: "2027-05-02", ate: "2027-05-08", hoje: "2027-05-05", hora: "00:00" };

describe("GestorAnalise", () => {
  let pool: Pool | undefined;

  beforeAll(async () => {
    const env = carregarEnv();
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

  function criarGestor(): GestorAnalise {
    if (!pool) {
      throw new Error("Pool PostgreSQL nao inicializado");
    }

    return new GestorAnalise(
      new RepositorioTarefaEmBDR(pool),
      new RepositorioCategoriaEmBDR(pool),
      new ValidadorAnalise(),
    );
  }

  /** As acoes da tela Categorias, para mudar a arvore. */
  function criarGestorCategoria(): GestorCategoria {
    if (!pool) {
      throw new Error("Pool PostgreSQL nao inicializado");
    }

    const relogio: Relogio = { agora: () => new Date("2026-10-06T12:00:00.000Z") };
    return new GestorCategoria(new RepositorioCategoriaEmBDR(pool), new ValidadorCategoria(), relogio);
  }

  let semanaDaDuracaoCriada: Promise<void> | undefined;

  /** Cria uma vez so, pela API, as tarefas de `semanaDaDuracao`. */
  function prepararSemanaDaDuracao(): Promise<void> {
    semanaDaDuracaoCriada ??= (async () => {
      if (!pool) {
        throw new Error("Pool PostgreSQL nao inicializado");
      }
      const tarefas = new GestorTarefa(
        new RepositorioTarefaEmBDR(pool),
        new RepositorioCategoriaEmBDR(pool),
        new ValidadorTarefa(),
        { agora: () => new Date("2027-05-04T12:00:00.000Z") },
      );
      const estudar = await tarefas.criar(usuario, {
        titulo: "Estudar",
        data: "2027-05-04",
        duracaoMinutos: 120,
        peso: 3,
        categoriaId: CONCURSOS,
      });
      await tarefas.definirConclusao(usuario, { id: String(estudar.tarefa.id) }, { concluida: true });
      await tarefas.criar(usuario, { titulo: "Ler", data: "2027-05-04", peso: 2, categoriaId: SAUDE });
      await tarefas.criar(usuario, {
        titulo: "Simulado",
        data: "2027-05-05",
        hora: "09:00",
        horaFim: "10:30",
        peso: 4,
        categoriaId: CONCURSOS,
      });
    })();
    return semanaDaDuracaoCriada;
  }

  async function mensagensDe(promessa: Promise<unknown>): Promise<string[]> {
    const erro: unknown = await promessa.then(
      () => undefined,
      (e: unknown) => e,
    );
    expect(erro).toBeInstanceOf(EntradaInvalidaException);
    return (erro as EntradaInvalidaException).mensagens;
  }

  describe("doPeriodo", () => {
    it("da os numeros por categoria e subcategoria na semana do design 4.1", async () => {
      const analise = await criarGestor().doPeriodo(usuario, semana);

      // As 10:00 de terca so terminaram a A (Tratamento da dor, concluida) e a
      // B (Atividade fisica). A C (sem hora) e a D (ate 14:30), de terca, e a
      // E e a F, futuras, so ficam no planejado.
      expect(analise).toBeInstanceOf(Analise);
      expect(analise.categorias).toEqual([
        {
          id: FAR,
          nome: "FAR",
          cor: "rosa",
          arquivada: false,
          pontos: n(20, 0, 0, null),
          minutos: n(30, 0, 0, null),
          diaInteiro: 2,
          subcategorias: [
            { id: APARENCIA, nome: "Aparência", geral: false, arquivada: false, pontos: n(10, 0, 0, null), minutos: SEM_HORAS, diaInteiro: 1 },
            { id: HABILIDADES_SOCIAIS, nome: "Habilidades sociais", geral: false, arquivada: false, pontos: n(10, 0, 0, null), minutos: n(30, 0, 0, null), diaInteiro: 1 },
          ],
        },
        {
          id: SAUDE,
          nome: "Saúde",
          cor: "verde",
          arquivada: false,
          pontos: n(13, 5, 8, 62),
          minutos: SEM_HORAS,
          diaInteiro: 3,
          subcategorias: [
            { id: SAUDE, nome: "Saúde", geral: true, arquivada: false, pontos: n(5, 0, 0, null), minutos: SEM_HORAS, diaInteiro: 1 },
            { id: ATIVIDADE_FISICA, nome: "Atividade física", geral: false, arquivada: false, pontos: n(3, 0, 3, 0), minutos: SEM_HORAS, diaInteiro: 1 },
            { id: TRATAMENTO_DA_DOR, nome: "Tratamento da dor", geral: false, arquivada: false, pontos: n(5, 5, 5, 100), minutos: SEM_HORAS, diaInteiro: 1 },
          ],
        },
      ]);
      expect(analise.total).toEqual({ pontos: n(33, 5, 8, 62), minutos: n(30, 0, 0, null), diaInteiro: 5 });
    });

    it("a hora muda o resultado: a D entra as 14:30, em pontos e em horas, e a semana inteira depois dela", async () => {
      const as1430 = await criarGestor().doPeriodo(usuario, { ...semana, hora: "14:30" });
      const depois = await criarGestor().doPeriodo(usuario, { ...semana, ...depoisDaSemana });

      const habilidades = (analise: Analise) =>
        analise.categorias.find((c) => c.id === FAR)?.subcategorias.find((s) => s.id === HABILIDADES_SOCIAIS);
      expect(habilidades(as1430)).toEqual(expect.objectContaining({ pontos: n(10, 0, 2, 0), minutos: n(30, 0, 30, 0) }));
      expect(as1430.total).toEqual({ pontos: n(33, 5, 10, 50), minutos: n(30, 0, 30, 0), diaInteiro: 5 });
      // Depois do sabado, tudo conta, e a C (concluida) entra: 8 de 10 em Habilidades sociais.
      expect(habilidades(depois)).toEqual(expect.objectContaining({ pontos: n(10, 8, 10, 80), minutos: n(30, 0, 30, 0) }));
      expect(depois.categorias.map((c) => [c.nome, c.pontos])).toEqual([
        ["FAR", n(20, 8, 20, 40)],
        ["Saúde", n(13, 10, 13, 76)],
      ]);
      expect(depois.total).toEqual({ pontos: n(33, 18, 33, 54), minutos: n(30, 0, 30, 0), diaInteiro: 5 });
    });

    it("soma o mesmo que o painel, com as series, a movida para dentro e as futuras no planejado", async () => {
      if (!pool) {
        throw new Error("Pool PostgreSQL nao inicializado");
      }
      const outubro = { de: "2026-10-01", ate: "2026-10-31", hoje, hora };
      const painel = await new GestorProdutividade(
        new RepositorioTarefaEmBDR(pool),
        new ValidadorProdutividade(),
      ).doPeriodo(usuario, outubro);

      const analise = await criarGestor().doPeriodo(usuario, outubro);

      // As 10:00 de 06/10, de outubro so terminou o que e de 01 a 05/10 (12 de
      // 27); o planejado e o mes inteiro.
      expect(painel).toEqual({ pontosConcluidos: 12, pontosTotais: 27, percentual: 44 });
      expect(analise.total.pontos).toEqual(n(114, 12, 27, 44));
      expect(analise.categorias.reduce((soma, c) => soma + c.pontos.concluido, 0)).toBe(12);
      expect(analise.categorias.reduce((soma, c) => soma + c.pontos.contam, 0)).toBe(27);
    });

    it("conta inteira no dia do inicio a tarefa que atravessa a meia-noite, e nao conta a vespera", async () => {
      // A Viagem de onibus (040): sabado 27/06, 23:00 - 07:00, em Aparencia.
      const daSemana = await criarGestor().doPeriodo(usuario, { de: "2026-06-21", ate: "2026-06-27", hoje, hora });
      const daSeguinte = await criarGestor().doPeriodo(usuario, { de: "2026-06-28", ate: "2026-07-04", hoje, hora });

      expect(daSemana.total).toEqual({ pontos: n(55, 0, 55, 0), minutos: n(1645, 0, 1645, 0), diaInteiro: 0 });
      expect(daSemana.categorias.map((c) => [c.nome, c.pontos.planejado, c.minutos.planejado])).toEqual([
        ["FAR", 25, 975],
        ["Saúde", 30, 670],
      ]);
      expect(daSemana.categorias[0]?.subcategorias.map((s) => [s.nome, s.minutos.planejado])).toEqual([
        ["Aparência", 480],
        ["Habilidades sociais", 495],
      ]);
      // Na semana seguinte, so o Desfazer a mala (sem hora, 28/06).
      expect(daSeguinte.categorias).toEqual([
        {
          id: FAR,
          nome: "FAR",
          cor: "rosa",
          arquivada: false,
          pontos: n(5, 0, 5, 0),
          minutos: SEM_HORAS,
          diaInteiro: 1,
          subcategorias: [
            { id: APARENCIA, nome: "Aparência", geral: false, arquivada: false, pontos: n(5, 0, 5, 0), minutos: SEM_HORAS, diaInteiro: 1 },
          ],
        },
      ]);
    });

    it("a que atravessa a meia-noite so entra no contam quando termina, na manha seguinte", async () => {
      // A Viagem de onibus (040), sabado 27/06, 23:00 - 07:00 (5 pontos, 480
      // min), termina as 07:00 de domingo, 28/06; o resto da semana ja terminou.
      const semanaDeJunho = { de: "2026-06-21", ate: "2026-06-27", hoje: "2026-06-28" };

      const antes = await criarGestor().doPeriodo(usuario, { ...semanaDeJunho, hora: "06:59" });
      const depois = await criarGestor().doPeriodo(usuario, { ...semanaDeJunho, hora: "07:00" });

      expect(antes.total).toEqual({ pontos: n(55, 0, 50, 0), minutos: n(1645, 0, 1165, 0), diaInteiro: 0 });
      expect(depois.total).toEqual({ pontos: n(55, 0, 55, 0), minutos: n(1645, 0, 1645, 0), diaInteiro: 0 });
    });

    it("mover uma subcategoria muda a analise de um periodo passado", async () => {
      const categorias = criarGestorCategoria();
      try {
        await categorias.editar(usuario, { id: String(APARENCIA) }, { paiId: SAUDE });

        const analise = await criarGestor().doPeriodo(usuario, { ...semana, hoje: "2026-10-20", hora });

        expect(analise.categorias.map((c) => [c.nome, c.pontos.planejado, c.subcategorias.map((s) => s.nome)])).toEqual([
          ["FAR", 10, ["Habilidades sociais"]],
          ["Saúde", 23, ["Saúde", "Aparência", "Atividade física", "Tratamento da dor"]],
        ]);
      } finally {
        await categorias.editar(usuario, { id: String(APARENCIA) }, { paiId: FAR });
      }
    });

    it("mostra a categoria arquivada que tem tarefa no periodo", async () => {
      const categorias = criarGestorCategoria();
      try {
        await categorias.editar(usuario, { id: String(FAR) }, { arquivada: true });

        const analise = await criarGestor().doPeriodo(usuario, semana);

        expect(analise.categorias.map((c) => [c.nome, c.arquivada, c.pontos.planejado, c.subcategorias.map((s) => s.arquivada)])).toEqual([
          ["FAR", true, 20, [true, true]],
          ["Saúde", false, 13, [false, false, false]],
        ]);
      } finally {
        await categorias.editar(usuario, { id: String(FAR) }, { arquivada: false });
      }
    });

    it("a futura nao feita so entra no contam quando termina, como a pendente, e fica fora do concluido; o planejado nao muda", async () => {
      if (!pool) {
        throw new Error("Pool PostgreSQL nao inicializado");
      }
      // Fase 33: a F (qui 08, peso 10, Aparência) marcada "Nao fiz".
      const gestorTarefa = new GestorTarefa(
        new RepositorioTarefaEmBDR(pool),
        new RepositorioCategoriaEmBDR(pool),
        new ValidadorTarefa(),
        { agora: () => new Date("2026-10-06T12:00:00.000Z") },
      );
      const painel = new GestorProdutividade(new RepositorioTarefaEmBDR(pool), new ValidadorProdutividade());
      try {
        await gestorTarefa.definirNaoFeita(usuario, { id: "6" }, { naoFeita: true });
        // Na sexta, a 00:00, a F (qui 08, sem hora) terminou.
        const naSexta = { ...semana, hoje: "2026-10-09", hora: "00:00" };

        const analise = await criarGestor().doPeriodo(usuario, semana);
        const analiseNaSexta = await criarGestor().doPeriodo(usuario, naSexta);

        // As 10:00 de terca, a F ainda nao terminou: so o planejado a tem.
        const far = analise.categorias.find((c) => c.id === FAR);
        expect(far?.pontos).toEqual(n(20, 0, 0, null));
        expect(far?.subcategorias.find((s) => s.id === APARENCIA)?.pontos).toEqual(n(10, 0, 0, null));
        expect(analise.total.pontos).toEqual(n(33, 5, 8, 62));
        expect(await painel.doPeriodo(usuario, semana)).toEqual({
          pontosConcluidos: 5,
          pontosTotais: 8,
          percentual: 62,
        });
        // Na sexta, ela entra no contam, e nao no concluido.
        const farNaSexta = analiseNaSexta.categorias.find((c) => c.id === FAR);
        expect(farNaSexta?.pontos).toEqual(n(20, 8, 20, 40));
        expect(farNaSexta?.subcategorias.find((s) => s.id === APARENCIA)?.pontos).toEqual(n(10, 0, 10, 0));
        expect(analiseNaSexta.total.pontos).toEqual(n(33, 18, 33, 54));
        expect(await painel.doPeriodo(usuario, naSexta)).toEqual({
          pontosConcluidos: 18,
          pontosTotais: 33,
          percentual: 54,
        });
      } finally {
        await gestorTarefa.definirNaoFeita(usuario, { id: "6" }, { naoFeita: false });
      }
    });

    it("a de dia inteiro com duracao entra nas horas, e o dia inteiro conta so a sem duracao", async () => {
      await prepararSemanaDaDuracao();

      const analise = await criarGestor().doPeriodo(usuario, semanaDaDuracao);

      expect(analise.total).toEqual({
        pontos: n(9, 3, 5, 60),
        minutos: n(210, 120, 120, 100),
        diaInteiro: 1,
      });
      expect(analise.categorias.map((c) => [c.nome, c.pontos, c.minutos, c.diaInteiro])).toEqual([
        ["Carreira", n(7, 3, 3, 100), n(210, 120, 120, 100), 0],
        ["Saúde", n(2, 0, 2, 0), SEM_HORAS, 1],
      ]);
    });

    it("responde 422 com as mensagens do periodo da produtividade", async () => {
      const erro = await mensagensDe(
        criarGestor().doPeriodo(usuario, { de: "2026-10-10", ate: "2026-10-04" }),
      );

      expect(erro).toEqual([
        "de deve ser anterior ou igual a ate",
        "hoje: hoje deve ser uma data no formato AAAA-MM-DD",
        "hora: hora deve ser um texto no formato HH:mm",
      ]);
      expect(await mensagensDe(criarGestor().doPeriodo(usuario, { ...semana, hora: "25:00" }))).toEqual([
        "hora: hora deve estar no formato HH:mm",
      ]);
    });
  });

  describe("dasFatias", () => {
    it("fatia a semana por dia, com o concluido de cada categoria", async () => {
      // Depois da semana, todas as concluidas dela (A, C e E) ja terminaram.
      const fatias = await criarGestor().dasFatias(usuario, { de: semana.de, ate: semana.ate, ...depoisDaSemana });

      expect(fatias).toBeInstanceOf(FatiasDaAnalise);
      expect(fatias).toEqual({
        tipo: "dia",
        fatias: [
          { de: "2026-10-04", ate: "2026-10-04", concluido: [{ id: SAUDE, pontos: 5, minutos: 0 }] },
          { de: "2026-10-05", ate: "2026-10-05", concluido: [] },
          { de: "2026-10-06", ate: "2026-10-06", concluido: [{ id: FAR, pontos: 8, minutos: 0 }] },
          { de: "2026-10-07", ate: "2026-10-07", concluido: [{ id: SAUDE, pontos: 5, minutos: 0 }] },
          { de: "2026-10-08", ate: "2026-10-08", concluido: [] },
          { de: "2026-10-09", ate: "2026-10-09", concluido: [] },
          { de: "2026-10-10", ate: "2026-10-10", concluido: [] },
        ],
      });
    });

    it("so entra a concluida que ja terminou: as 10:00 de terca, so a A, de domingo", async () => {
      const fatias = await criarGestor().dasFatias(usuario, semana);

      // A C (terca, sem hora) so termina no fim do dia, e a E (quarta), depois.
      expect(fatias.fatias.map((f) => [f.de, f.concluido])).toEqual([
        ["2026-10-04", [{ id: SAUDE, pontos: 5, minutos: 0 }]],
        ["2026-10-05", []],
        ["2026-10-06", []],
        ["2026-10-07", []],
        ["2026-10-08", []],
        ["2026-10-09", []],
        ["2026-10-10", []],
      ]);
    });

    it("a hora muda o resultado: a Caminhada de 02/10, concluida, entra as 07:30, quando termina", async () => {
      const dia = { de: "2026-10-02", ate: "2026-10-02", hoje: "2026-10-02" };

      const antes = await criarGestor().dasFatias(usuario, { ...dia, hora: "07:29" });
      const depois = await criarGestor().dasFatias(usuario, { ...dia, hora: "07:30" });

      expect(antes.fatias).toEqual([{ de: "2026-10-02", ate: "2026-10-02", concluido: [] }]);
      expect(depois.fatias).toEqual([
        { de: "2026-10-02", ate: "2026-10-02", concluido: [{ id: SAUDE, pontos: 3, minutos: 30 }] },
      ]);
    });

    it("com uma categoria pedida, fatia o mes por semana e por subcategoria dela", async () => {
      // Em novembro, tudo de outubro ja terminou.
      const fatias = await criarGestor().dasFatias(usuario, {
        de: "2026-10-01",
        ate: "2026-10-31",
        ...emNovembro,
        categoria: String(SAUDE),
      });

      expect(fatias.tipo).toBe("semana");
      expect(fatias.fatias.map((f) => [f.de, f.ate, f.concluido])).toEqual([
        // A ocorrencia de 02/10 da Caminhada (020), concluida, de 07:00 a 07:30.
        ["2026-10-01", "2026-10-03", [{ id: ATIVIDADE_FISICA, pontos: 3, minutos: 30 }]],
        [
          "2026-10-04",
          "2026-10-10",
          [
            { id: SAUDE, pontos: 5, minutos: 0 },
            { id: TRATAMENTO_DA_DOR, pontos: 5, minutos: 0 },
          ],
        ],
        ["2026-10-11", "2026-10-17", []],
        ["2026-10-18", "2026-10-24", []],
        ["2026-10-25", "2026-10-31", []],
      ]);
    });

    it("a concluida de dia inteiro com duracao da os minutos dela, no dia dela", async () => {
      await prepararSemanaDaDuracao();

      const fatias = await criarGestor().dasFatias(usuario, semanaDaDuracao);

      expect(fatias.fatias.map((f) => [f.de, f.concluido])).toEqual([
        ["2027-05-02", []],
        ["2027-05-03", []],
        ["2027-05-04", [{ id: CARREIRA, pontos: 3, minutos: 120 }]],
        ["2027-05-05", []],
        ["2027-05-06", []],
        ["2027-05-07", []],
        ["2027-05-08", []],
      ]);
    });

    it("responde 404 para a categoria que nao existe ou e de outro usuario", async () => {
      for (const categoria of [String(CATEGORIA_DE_OUTRO_USUARIO), "99999"]) {
        const promessa = criarGestor().dasFatias(usuario, { ...semana, categoria });

        await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
        await expect(promessa).rejects.toThrow("Categoria nao encontrada");
      }
    });

    it("responde 422 para uma subcategoria e para a categoria que nao e numero", async () => {
      expect(await mensagensDe(criarGestor().dasFatias(usuario, { ...semana, categoria: String(SONO) }))).toEqual([
        "categoria: categoria deve ser uma categoria, e nao uma subcategoria",
      ]);
      expect(await mensagensDe(criarGestor().dasFatias(usuario, { ...semana, categoria: "Saude" }))).toEqual([
        "categoria: categoria deve ser um numero",
      ]);
      expect(await mensagensDe(criarGestor().dasFatias(usuario, { de: "2026-10-04", hoje, hora, categoria: "0" }))).toEqual([
        "ate: ate deve ser uma data no formato AAAA-MM-DD",
        "categoria: categoria deve ser maior que zero",
      ]);
    });

    it("responde 422 sem o hoje e a hora do navegador, e com a hora fora do formato", async () => {
      expect(await mensagensDe(criarGestor().dasFatias(usuario, { de: semana.de, ate: semana.ate }))).toEqual([
        "hoje: hoje deve ser uma data no formato AAAA-MM-DD",
        "hora: hora deve ser um texto no formato HH:mm",
      ]);
      expect(await mensagensDe(criarGestor().dasFatias(usuario, { ...semana, hora: "7:30" }))).toEqual([
        "hora: hora deve estar no formato HH:mm",
      ]);
    });
  });

  describe("dosDias", () => {
    it("da a carga de cada dia da semana do design 4.1, com as concluidas e sem os dias vazios", async () => {
      const dias = await criarGestor().dosDias(usuario, { de: semana.de, ate: semana.ate });

      expect(dias[0]).toBeInstanceOf(CargaDoDia);
      // A, C e E concluidas; D com hora (14:00 - 14:30) junto da C, sem hora,
      // na terca; F futura. Sabado e domingo seguinte (09 e 10/10) sem nada.
      expect(dias).toEqual([
        { data: "2026-10-04", pontos: 5, minutos: 0, diaInteiro: 1 },
        { data: "2026-10-05", pontos: 3, minutos: 0, diaInteiro: 1 },
        { data: "2026-10-06", pontos: 10, minutos: 30, diaInteiro: 1 },
        { data: "2026-10-07", pontos: 5, minutos: 0, diaInteiro: 1 },
        { data: "2026-10-08", pontos: 10, minutos: 0, diaInteiro: 1 },
      ]);
    });

    it("conta inteira no dia do inicio a que atravessa a meia-noite, tambem no ultimo dia, e nao conta a vespera", async () => {
      // A semana da duracao (040): o Plantao de quarta e a Viagem de onibus de
      // sabado 27/06, as duas das 23:00 as 07:00.
      const daSemana = await criarGestor().dosDias(usuario, { de: "2026-06-21", ate: "2026-06-27" });
      const daSeguinte = await criarGestor().dosDias(usuario, { de: "2026-06-28", ate: "2026-07-04" });

      expect(daSemana).toEqual([
        { data: "2026-06-22", pontos: 5, minutos: 150, diaInteiro: 0 },
        { data: "2026-06-23", pontos: 10, minutos: 150, diaInteiro: 0 },
        { data: "2026-06-24", pontos: 15, minutos: 600, diaInteiro: 0 },
        { data: "2026-06-25", pontos: 15, minutos: 85, diaInteiro: 0 },
        { data: "2026-06-26", pontos: 5, minutos: 180, diaInteiro: 0 },
        { data: "2026-06-27", pontos: 5, minutos: 480, diaInteiro: 0 },
      ]);
      // A manha da Viagem fica no domingo 28/06, mas a tarefa e de sabado.
      expect(daSeguinte).toEqual([{ data: "2026-06-28", pontos: 5, minutos: 0, diaInteiro: 1 }]);
    });

    it("tira a excluida e conta a movida na data nova, tambem a que vem de fora do periodo", async () => {
      // A Caminhada (020), 07:00 - 07:30, peso 3: a de 30/09 movida para 02/10,
      // a de 01/10 excluida, a de 02/10 concluida e a de 03/10 pendente.
      const dias = await criarGestor().dosDias(usuario, { de: "2026-09-30", ate: "2026-10-03" });
      const semAOrigem = await criarGestor().dosDias(usuario, { de: "2026-10-02", ate: "2026-10-03" });

      expect(dias).toEqual([
        { data: "2026-09-30", pontos: 5, minutos: 0, diaInteiro: 1 },
        { data: "2026-10-01", pontos: 4, minutos: 0, diaInteiro: 1 },
        // A Reuniao (6, 30 min) e as duas Caminhadas.
        { data: "2026-10-02", pontos: 12, minutos: 90, diaInteiro: 0 },
        { data: "2026-10-03", pontos: 3, minutos: 30, diaInteiro: 0 },
      ]);
      expect(semAOrigem).toEqual(dias.slice(2));
    });

    it("soma o planejado da Analise do mesmo periodo, com as series e as futuras", async () => {
      const outubro = { de: "2026-10-01", ate: "2026-10-31" };
      const { total } = await criarGestor().doPeriodo(usuario, { ...outubro, hoje, hora });

      const dias = await criarGestor().dosDias(usuario, outubro);

      expect({
        pontos: dias.reduce((soma, dia) => soma + dia.pontos, 0),
        minutos: dias.reduce((soma, dia) => soma + dia.minutos, 0),
        diaInteiro: dias.reduce((soma, dia) => soma + dia.diaInteiro, 0),
      }).toEqual({ pontos: 114, minutos: total.minutos.planejado, diaInteiro: total.diaInteiro });
      expect(total.pontos.planejado).toBe(114);
    });

    it("poe a de dia inteiro com duracao nos minutos do dia dela, conta so a sem duracao no dia inteiro e soma o planejado da Analise", async () => {
      await prepararSemanaDaDuracao();
      const periodo = { de: semanaDaDuracao.de, ate: semanaDaDuracao.ate };

      const dias = await criarGestor().dosDias(usuario, periodo);
      const { total } = await criarGestor().doPeriodo(usuario, semanaDaDuracao);

      expect(dias).toEqual([
        { data: "2027-05-04", pontos: 5, minutos: 120, diaInteiro: 1 },
        { data: "2027-05-05", pontos: 4, minutos: 90, diaInteiro: 0 },
      ]);
      expect({
        pontos: dias.reduce((soma, dia) => soma + dia.pontos, 0),
        minutos: dias.reduce((soma, dia) => soma + dia.minutos, 0),
        diaInteiro: dias.reduce((soma, dia) => soma + dia.diaInteiro, 0),
      }).toEqual({
        pontos: total.pontos.planejado,
        minutos: total.minutos.planejado,
        diaInteiro: total.diaInteiro,
      });
    });

    it("responde 422 com as mensagens do periodo, sem pedir o hoje", async () => {
      expect(await mensagensDe(criarGestor().dosDias(usuario, { de: "2026-10-10", ate: "2026-10-04" }))).toEqual([
        "de deve ser anterior ou igual a ate",
      ]);
      expect(await mensagensDe(criarGestor().dosDias(usuario, { de: "2026-10-04" }))).toEqual([
        "ate: ate deve ser uma data no formato AAAA-MM-DD",
      ]);
      expect(await mensagensDe(criarGestor().dosDias(usuario, { de: "2026-01-01", ate: "2036-01-10" }))).toEqual([
        "o periodo deve ter no maximo 3660 dias",
      ]);
    });
  });
});
