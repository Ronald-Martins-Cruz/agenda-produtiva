import { describe, expect, it } from "vitest";
import { type OcorrenciaDaAnalise } from "../../../src/modulos/analise/Analise.js";
import { type MedidaMeta, Meta, type PeriodoMeta } from "../../../src/modulos/meta/Meta.js";
import { type Agora } from "../../../src/modulos/produtividade/Produtividade.js";
import {
  MetaComProgresso,
  MetaDaSemana,
  MetasDaSemana,
  metasDaSemana,
  type Progresso,
  ProgressoDasMetas,
  progressoDasMetas,
  SomaDasMetas,
  type Veredito,
} from "../../../src/modulos/meta/ProgressoMeta.js";
import {
  ALIMENTACAO,
  arvore,
  CARREIRA,
  CONCURSOS,
  d,
  FAR,
  o,
  SAUDE,
  SONO,
} from "../analise/arvoreDeExemplo.js";
import { criarPrng } from "../produtividade/massaGerada.js";
import {
  alimentar,
  type CenarioDasMetas,
  gerarCenarioDasMetas,
  listaIngenua,
  semanaIngenua,
} from "./referenciaDoProgresso.js";

// A lista inicial do usuario 1 (`arvoreDeExemplo.ts`): Atividade fisica e
// Faculdade nao tem constante la.
const ATIVIDADE_FISICA = 4;
const FACULDADE = 10;

// 01/11/2026 e um domingo: as semanas de outubro e novembro comecam em 11/10,
// 18/10, 25/10, 01/11, 08/11 e 15/11.

type DadosDaMeta = {
  id?: number;
  categoriaId?: number | null;
  medida?: MedidaMeta;
  periodo?: PeriodoMeta;
  de: string;
  ate?: string | null;
  valores: [string, number][];
};

function meta({
  id = 1,
  categoriaId = null,
  medida = "vezes",
  periodo = "semanal",
  de,
  ate = null,
  valores,
}: DadosDaMeta): Meta {
  return new Meta({
    id,
    usuarioId: 1,
    categoriaId,
    medida,
    periodo,
    de: d(de),
    ate: ate === null ? null : d(ate),
    valores: valores.map(([desde, valor]) => ({ desde: d(desde), valor })),
  });
}

const naoFeita = (ocorrencia: OcorrenciaDaAnalise): OcorrenciaDaAnalise & { naoFeita: boolean } => ({
  ...ocorrencia,
  naoFeita: true,
});

const p = (
  de: string,
  ate: string,
  valor: number,
  numero: number | null,
  veredito: Veredito,
): Progresso => ({ de: d(de), ate: d(ate), valor, numero, veredito });

/**
 * O agora do navegador: "AAAA-MM-DD HH:mm", ou so o dia, as 10:00 (a hora dos
 * specs). Conta o que ja terminou nele (design 4.1, 2).
 */
function agoraDe(quando: string): Agora {
  const [hoje = quando, hora = "10:00"] = quando.split(" ");
  return { hoje: d(hoje), hora };
}

function listar(
  ocorrencias: readonly OcorrenciaDaAnalise[],
  metas: readonly Meta[],
  quando: string,
  categorias = arvore(),
): MetaComProgresso[] {
  return progressoDasMetas(ocorrencias, metas, categorias, agoraDe(quando));
}

function daSemana(
  ocorrencias: readonly OcorrenciaDaAnalise[],
  metas: readonly Meta[],
  data: string,
  quando: string,
): MetaDaSemana[] {
  return metasDaSemana(ocorrencias, metas, arvore(), d(data), agoraDe(quando));
}

/** Duas concluidas de Atividade fisica em cada semana, de 11/10 a 07/11. */
const duasPorSemana = [
  "2026-10-12",
  "2026-10-13",
  "2026-10-19",
  "2026-10-20",
  "2026-10-26",
  "2026-10-27",
  "2026-11-02",
  "2026-11-03",
].map((data) => o(data, ATIVIDADE_FISICA, 2, true));

const SEMENTE = 20261102;
const CENARIOS = 300;

/** Igualdade profunda, sem depender de classe nem da ordem das chaves. */
function iguais(obtido: unknown, esperado: unknown): boolean {
  try {
    expect(obtido).toEqual(esperado);
    return true;
  } catch {
    return false;
  }
}

/** Falha com a semente e o primeiro cenario divergente inteiro. */
function semDivergencias(
  divergencias: { cenario: CenarioDasMetas; esperado: unknown; obtido: unknown }[],
): void {
  const [primeira] = divergencias;
  const mensagem = primeira
    ? `semente ${String(SEMENTE)}: ${String(divergencias.length)} de ${String(CENARIOS)} cenarios ` +
      `divergem da referencia. Primeiro: esperado ${JSON.stringify(primeira.esperado)}, ` +
      `obtido ${JSON.stringify(primeira.obtido)}, cenario ${JSON.stringify(primeira.cenario)}`
    : "";
  expect(divergencias.length, mensagem).toBe(0);
}

const emJson = (valor: unknown): unknown => JSON.parse(JSON.stringify(valor)) as unknown;

describe("ProgressoMeta", () => {
  describe("progressoDasMetas", () => {
    it("Atividade fisica, 3 vezes por semana: contam as concluidas, tambem a feita em menos tempo, e a Nao fiz nao (escopo 3.1)", () => {
      const semana = [
        o("2026-11-02", ATIVIDADE_FISICA, 3, true, "07:00-07:30"), // Corrida
        o("2026-11-02", ATIVIDADE_FISICA, 2, true), // Alongamento
        o("2026-11-04", ATIVIDADE_FISICA, 3, true, "07:00-07:40", 20), // Corrida em 20 de 40 min
        naoFeita(o("2026-11-06", ATIVIDADE_FISICA, 4, false, "18:00-19:00")), // Musculacao
        o("2026-11-03", FAR, 5, true), // outro alvo
      ];
      const atividade = meta({
        categoriaId: ATIVIDADE_FISICA,
        de: "2026-11-01",
        valores: [["2026-11-01", 3]],
      });

      const [naSemana] = listar(semana, [atividade], "2026-11-07");
      const [depois] = listar(semana, [atividade], "2026-11-09");

      expect(naSemana).toBeInstanceOf(MetaComProgresso);
      expect(naSemana).toEqual({
        id: 1,
        categoriaId: ATIVIDADE_FISICA,
        medida: "vezes",
        periodo: "semanal",
        de: "2026-11-01",
        ate: null,
        valores: [{ desde: "2026-11-01", valor: 3 }],
        situacao: "em_andamento",
        periodoAtual: p("2026-11-01", "2026-11-07", 3, 3, "atingida"),
        historico: [],
      });
      expect(depois).toEqual(
        expect.objectContaining({
          situacao: "em_andamento",
          periodoAtual: p("2026-11-08", "2026-11-14", 3, 0, "em_andamento"),
          historico: [p("2026-11-01", "2026-11-07", 3, 3, "atingida")],
        }),
      );
    });

    it("a produtividade acima do valor fica em andamento ate a semana acabar; depois, atingida ou nao atingida", () => {
      const ocorrencias = [
        o("2026-11-02", SAUDE, 5, true),
        o("2026-11-03", SONO, 5, true),
        o("2026-11-06", SAUDE, 1, false), // futura pendente na quarta; conta depois
      ];
      const metas = [
        meta({ id: 1, medida: "produtividade", de: "2026-11-01", valores: [["2026-11-01", 80]] }),
        meta({ id: 2, medida: "produtividade", de: "2026-11-01", valores: [["2026-11-01", 95]] }),
      ];

      const naQuarta = listar(ocorrencias, metas, "2026-11-04");
      const depois = listar(ocorrencias, metas, "2026-11-10");

      expect(naQuarta.map((m) => m.periodoAtual)).toEqual([
        p("2026-11-01", "2026-11-07", 80, 100, "em_andamento"),
        p("2026-11-01", "2026-11-07", 95, 100, "em_andamento"),
      ]);
      // 10 de 11 pontos: 90%.
      expect(depois.map((m) => m.historico)).toEqual([
        [p("2026-11-01", "2026-11-07", 80, 90, "atingida")],
        [p("2026-11-01", "2026-11-07", 95, 90, "nao_atingida")],
      ]);
    });

    it("a produtividade sem nada que conte no alvo fica neutra, em andamento e depois", () => {
      const ocorrencias = [
        o("2026-10-27", SAUDE, 5, true),
        o("2026-11-06", FACULDADE, 3, false), // so a futura pendente: nao conta
      ];
      const faculdade = meta({
        categoriaId: FACULDADE,
        medida: "produtividade",
        de: "2026-10-25",
        valores: [["2026-10-25", 80]],
      });

      const [resultado] = listar(ocorrencias, [faculdade], "2026-11-04");

      expect(resultado).toEqual(
        expect.objectContaining({
          periodoAtual: p("2026-11-01", "2026-11-07", 80, null, "neutra"),
          historico: [p("2026-10-25", "2026-10-31", 80, null, "neutra")],
        }),
      );
    });

    it("as horas somam o tempo realizado, sem teto: a feita em mais tempo soma o realizado", () => {
      const ocorrencias = [
        o("2026-11-02", CONCURSOS, 5, true, "08:00-09:00", 90), // 1 h feita em 1 h 30
        o("2026-11-03", CONCURSOS, 5, true, 60), // dia inteiro com 1 h, sem tempo informado
        o("2026-11-03", CONCURSOS, 2, true), // sem duracao: nao soma
        o("2026-11-04", CONCURSOS, 5, false, "10:00-11:00"), // pendente: nao soma
      ];
      const metas = [
        meta({ id: 1, categoriaId: CONCURSOS, medida: "horas", de: "2026-11-01", valores: [["2026-11-01", 150]] }),
        meta({ id: 2, categoriaId: CONCURSOS, medida: "horas", de: "2026-11-01", valores: [["2026-11-01", 151]] }),
      ];

      const resultado = listar(ocorrencias, metas, "2026-11-04");

      expect(resultado.map((m) => m.periodoAtual)).toEqual([
        p("2026-11-01", "2026-11-07", 150, 150, "atingida"),
        p("2026-11-01", "2026-11-07", 151, 150, "em_andamento"),
      ]);
    });

    it("a vez so conta quando a concluida termina: a corrida no termino, o alongamento no dia seguinte", () => {
      const segunda = [
        o("2026-11-02", ATIVIDADE_FISICA, 3, true, "07:00-07:30"), // Corrida
        o("2026-11-02", ATIVIDADE_FISICA, 2, true), // Alongamento, sem hora
      ];
      const atividade = meta({ categoriaId: ATIVIDADE_FISICA, de: "2026-11-01", valores: [["2026-11-01", 3]] });
      const vezes = (quando: string) => listar(segunda, [atividade], quando)[0]?.periodoAtual.numero;

      expect(vezes("2026-11-02 07:29")).toBe(0);
      expect(vezes("2026-11-02 07:30")).toBe(1);
      expect(vezes("2026-11-02 23:59")).toBe(1);
      expect(vezes("2026-11-03 00:00")).toBe(2);
    });

    it("as horas so somam a concluida que ja terminou, mesmo feita antes do termino", () => {
      const estudo = [o("2026-11-02", CONCURSOS, 5, true, "14:00-16:00", 60)]; // 2 h feita em 1 h
      const horas = meta({ categoriaId: CONCURSOS, medida: "horas", de: "2026-11-01", valores: [["2026-11-01", 60]] });
      const [antes] = listar(estudo, [horas], "2026-11-02 15:59");
      const [depois] = listar(estudo, [horas], "2026-11-02 16:00");

      expect(antes?.periodoAtual).toEqual(p("2026-11-01", "2026-11-07", 60, 0, "em_andamento"));
      expect(depois?.periodoAtual).toEqual(p("2026-11-01", "2026-11-07", 60, 60, "atingida"));
    });

    it("o alvo categoria soma as subcategorias, a subcategoria so ela e todas as tarefas tudo, na arvore atual", () => {
      const ocorrencias = [
        o("2026-11-02", SAUDE, 1, true),
        o("2026-11-02", SONO, 1, true),
        o("2026-11-03", SONO, 1, true),
        o("2026-11-03", ALIMENTACAO, 1, true),
        o("2026-11-04", FAR, 1, true),
        o("2026-11-04", CARREIRA, 1, false),
      ];
      const metas = [SAUDE, SONO, null, FAR].map((categoriaId, i) =>
        meta({ id: i + 1, categoriaId, de: "2026-11-01", valores: [["2026-11-01", 9]] }),
      );

      // Na quinta, tudo o que e de ate quarta ja terminou.
      const naArvoreDaMassa = listar(ocorrencias, metas, "2026-11-05");
      const comSonoMovido = listar(ocorrencias, metas, "2026-11-05", arvore({ paiDe: { [SONO]: FAR } }));

      expect(naArvoreDaMassa.map((m) => m.periodoAtual.numero)).toEqual([4, 2, 5, 1]);
      expect(comSonoMovido.map((m) => m.periodoAtual.numero)).toEqual([2, 2, 5, 3]);
    });

    it("o historico vai da semana mais recente a mais antiga, cada uma julgada pelo valor que valia nela", () => {
      const atividade = meta({
        categoriaId: ATIVIDADE_FISICA,
        de: "2026-10-11",
        valores: [
          ["2026-10-11", 2],
          ["2026-10-25", 3],
        ],
      });

      const [resultado] = listar(duasPorSemana, [atividade], "2026-11-04");

      expect(resultado).toEqual(
        expect.objectContaining({
          situacao: "em_andamento",
          periodoAtual: p("2026-11-01", "2026-11-07", 3, 2, "em_andamento"),
          historico: [
            p("2026-10-25", "2026-10-31", 3, 2, "nao_atingida"),
            p("2026-10-18", "2026-10-24", 2, 2, "atingida"),
            p("2026-10-11", "2026-10-17", 2, 2, "atingida"),
          ],
        }),
      );
    });

    it("a semanal encerrada tem como atual a ultima semana, e o historico vai ate a anterior a ela, sem repetir", () => {
      const encerrada = meta({
        id: 1,
        categoriaId: ATIVIDADE_FISICA,
        de: "2026-10-11",
        ate: "2026-10-24",
        valores: [["2026-10-11", 2]],
      });
      const deUmaSemana = meta({
        id: 2,
        categoriaId: ATIVIDADE_FISICA,
        de: "2026-10-11",
        ate: "2026-10-17",
        valores: [["2026-10-11", 2]],
      });

      const [resultado, curta] = listar(duasPorSemana, [encerrada, deUmaSemana], "2026-11-04");

      expect(resultado).toEqual(
        expect.objectContaining({
          situacao: "encerrada",
          periodoAtual: p("2026-10-18", "2026-10-24", 2, 2, "atingida"),
          historico: [p("2026-10-11", "2026-10-17", 2, 2, "atingida")],
        }),
      );
      expect(curta).toEqual(
        expect.objectContaining({
          situacao: "encerrada",
          periodoAtual: p("2026-10-11", "2026-10-17", 2, 2, "atingida"),
          historico: [],
        }),
      );
    });

    it("em vezes e horas, zero e zero: a semana que acabou sem nada nao foi atingida", () => {
      const metas = [
        meta({ id: 1, categoriaId: SONO, medida: "vezes", de: "2026-10-25", valores: [["2026-10-25", 1]] }),
        meta({ id: 2, categoriaId: SONO, medida: "horas", de: "2026-10-25", valores: [["2026-10-25", 30]] }),
      ];

      const resultado = listar([o("2026-10-27", SAUDE, 5, true, "07:00-08:00")], metas, "2026-11-04");

      expect(resultado.map((m) => m.historico)).toEqual([
        [p("2026-10-25", "2026-10-31", 1, 0, "nao_atingida")],
        [p("2026-10-25", "2026-10-31", 30, 0, "nao_atingida")],
      ]);
      expect(resultado.map((m) => m.periodoAtual.veredito)).toEqual(["em_andamento", "em_andamento"]);
    });

    it("a de periodo fixo esta em andamento ate o ate e encerrada depois, com o resultado final", () => {
      // As 10:00 de 20/10 so a de 05/10 terminou: 4 de 4, 100%. Depois do
      // periodo, tudo terminou, a adiantada de 28/10 e as pendentes de 20 e
      // 25/10: 9 de 12, 75%.
      const ocorrencias = [
        o("2026-10-05", SAUDE, 4, true),
        o("2026-10-20", SONO, 1, false),
        o("2026-10-25", SAUDE, 2, false),
        o("2026-10-28", SAUDE, 5, true),
        o("2026-11-02", SAUDE, 5, false), // depois do periodo
      ];
      const fixa = meta({
        categoriaId: SAUDE,
        medida: "produtividade",
        periodo: "fixo",
        de: "2026-10-01",
        ate: "2026-10-31",
        valores: [["2026-10-01", 80]],
      });

      const [noMeio] = listar(ocorrencias, [fixa], "2026-10-20");
      const [depois] = listar(ocorrencias, [fixa], "2026-11-04");

      expect(noMeio).toEqual(
        expect.objectContaining({
          situacao: "em_andamento",
          periodoAtual: p("2026-10-01", "2026-10-31", 80, 100, "em_andamento"),
          historico: [],
        }),
      );
      expect(depois).toEqual(
        expect.objectContaining({
          situacao: "encerrada",
          periodoAtual: p("2026-10-01", "2026-10-31", 80, 75, "nao_atingida"),
          historico: [],
        }),
      );
    });

    it("a de periodo fixo que ainda nao comecou e futura, e a adiantada so conta quando termina", () => {
      const fixa = meta({
        periodo: "fixo",
        de: "2026-12-01",
        ate: "2026-12-31",
        valores: [["2026-12-01", 3]],
      });

      const [resultado] = listar([o("2026-12-02", SAUDE, 1, true)], [fixa], "2026-11-04");

      expect(resultado).toEqual(
        expect.objectContaining({
          situacao: "futura",
          periodoAtual: p("2026-12-01", "2026-12-31", 3, 0, "futura"),
          historico: [],
        }),
      );
    });

    it("o periodo esta em andamento do primeiro ao ultimo dia: nem futuro no dia em que comeca, nem acabado no dia em que termina", () => {
      // Terminou as 09:00 de domingo: as 10:00 ja conta.
      const ocorrencias = [o("2026-11-01", SAUDE, 5, true, "08:00-09:00")];
      const metas = [
        meta({ id: 1, medida: "produtividade", de: "2026-11-01", valores: [["2026-11-01", 80]] }),
        meta({
          id: 2,
          medida: "produtividade",
          periodo: "fixo",
          de: "2026-11-01",
          ate: "2026-11-07",
          valores: [["2026-11-01", 80]],
        }),
      ];
      const emAndamento = [
        ["em_andamento", p("2026-11-01", "2026-11-07", 80, 100, "em_andamento")],
        ["em_andamento", p("2026-11-01", "2026-11-07", 80, 100, "em_andamento")],
      ];

      const noDomingo = listar(ocorrencias, metas, "2026-11-01");
      const noSabado = listar(ocorrencias, metas, "2026-11-07");

      expect(noDomingo.map((m) => [m.situacao, m.periodoAtual])).toEqual(emAndamento);
      expect(noSabado.map((m) => [m.situacao, m.periodoAtual])).toEqual(emAndamento);
    });

    it("a semanal com o hoje antes do comeco e futura, com a primeira semana", () => {
      const semanal = meta({ de: "2026-11-01", valores: [["2026-11-01", 3]] });

      const [resultado] = listar([], [semanal], "2026-10-28");

      expect(resultado).toEqual(
        expect.objectContaining({
          situacao: "futura",
          periodoAtual: p("2026-11-01", "2026-11-07", 3, 0, "futura"),
          historico: [],
        }),
      );
    });

    it("bate com a referencia ingenua, dia a dia, nos cenarios sorteados", () => {
      const sorteio = criarPrng(SEMENTE);
      const divergencias: { cenario: CenarioDasMetas; esperado: unknown; obtido: unknown }[] = [];
      const vereditos = new Map<string, number>();
      const situacoes = new Map<string, number>();

      for (let i = 0; i < CENARIOS; i++) {
        const cenario = gerarCenarioDasMetas(sorteio);
        const progresso = new ProgressoDasMetas(cenario.metas, { hoje: cenario.hoje, hora: cenario.hora });
        alimentar(progresso.soma, cenario);
        const obtido = emJson(progresso.resultado(cenario.categorias));
        const esperado = listaIngenua(cenario);
        if (!iguais(obtido, esperado)) {
          divergencias.push({ cenario, esperado, obtido });
        }
        for (const item of progresso.resultado(cenario.categorias)) {
          situacoes.set(item.situacao, (situacoes.get(item.situacao) ?? 0) + 1);
          for (const periodo of [item.periodoAtual, ...item.historico]) {
            vereditos.set(periodo.veredito, (vereditos.get(periodo.veredito) ?? 0) + 1);
          }
        }
      }

      semDivergencias(divergencias);
      // O sorteio passa por todo veredito e toda situacao.
      for (const veredito of ["atingida", "nao_atingida", "em_andamento", "neutra", "futura"]) {
        expect(vereditos.get(veredito) ?? 0, veredito).toBeGreaterThan(10);
      }
      for (const situacao of ["em_andamento", "futura", "encerrada"]) {
        expect(situacoes.get(situacao) ?? 0, situacao).toBeGreaterThan(10);
      }
    });
  });

  describe("metasDaSemana", () => {
    // FAR: concluidas em 06/10, 28/10, 03/11 e 20/11 (adiantada, que so conta
    // quando terminar).
    const deFar = ["2026-10-06", "2026-10-28", "2026-11-03", "2026-11-20"].map((data) =>
      o(data, FAR, 1, true),
    );
    const fixa = meta({
      id: 1,
      categoriaId: FAR,
      periodo: "fixo",
      de: "2026-10-01",
      ate: "2026-12-31",
      valores: [["2026-10-01", 5]],
    });
    const semanal = meta({
      id: 2,
      categoriaId: FAR,
      de: "2026-11-01",
      valores: [
        ["2026-11-01", 2],
        ["2026-11-15", 3],
      ],
    });
    const outraFixa = meta({
      id: 3,
      medida: "produtividade",
      periodo: "fixo",
      de: "2026-11-10",
      ate: "2026-11-20",
      valores: [["2026-11-10", 50]],
    });
    const encerrada = meta({
      id: 4,
      medida: "horas",
      de: "2026-10-11",
      ate: "2026-10-24",
      valores: [["2026-10-11", 60]],
    });
    const metas = [fixa, semanal, outraFixa, encerrada];
    const fixaInteira = p("2026-10-01", "2026-12-31", 5, 3, "em_andamento");

    it("numa semana anterior a criacao, a semanal nao entra; a fixa entra com o numero do periodo inteiro", () => {
      const resultado = daSemana(deFar, metas, "2026-10-28", "2026-11-04");

      expect(resultado).toHaveLength(1);
      expect(resultado[0]).toBeInstanceOf(MetaDaSemana);
      expect(resultado[0]).toEqual({
        id: 1,
        categoriaId: FAR,
        medida: "vezes",
        periodo: "fixo",
        de: "2026-10-01",
        ate: "2026-12-31",
        valores: [{ desde: "2026-10-01", valor: 5 }],
        progresso: fixaInteira,
      });
    });

    it("as semanais primeiro, com o numero da semana, e depois as fixas que cruzam a semana", () => {
      const daSemanaDeHoje = daSemana(deFar, metas, "2026-11-03", "2026-11-04");
      const daEncerrada = daSemana(deFar, metas, "2026-10-20", "2026-11-04");

      expect(daSemanaDeHoje.map((m) => [m.id, m.progresso])).toEqual([
        [2, p("2026-11-01", "2026-11-07", 2, 1, "em_andamento")],
        [1, fixaInteira],
      ]);
      expect(daEncerrada.map((m) => [m.id, m.progresso])).toEqual([
        [4, p("2026-10-18", "2026-10-24", 60, 0, "nao_atingida")],
        [1, fixaInteira],
      ]);
    });

    it("numa semana futura, a semanal vem futura e com o valor que vale nela; a fixa, com o numero do periodo inteiro", () => {
      const resultado = daSemana(deFar, metas, "2026-11-18", "2026-11-04");

      expect(resultado.map((m) => [m.id, m.progresso])).toEqual([
        [2, p("2026-11-15", "2026-11-21", 3, 0, "futura")],
        [1, fixaInteira],
        [3, p("2026-11-10", "2026-11-20", 50, null, "futura")],
      ]);
    });

    it("a semana sem nenhuma meta responde a lista vazia", () => {
      // A semana de 13 a 19/09, antes da fixa (01/10) e das semanais.
      expect(daSemana(deFar, metas, "2026-09-16", "2026-11-04")).toEqual([]);
    });

    it("bate com a referencia ingenua, dia a dia, nos cenarios sorteados", () => {
      const sorteio = criarPrng(SEMENTE + 57);
      const divergencias: { cenario: CenarioDasMetas; esperado: unknown; obtido: unknown }[] = [];
      let comMetas = 0;

      for (let i = 0; i < CENARIOS; i++) {
        const cenario = gerarCenarioDasMetas(sorteio);
        const semana = new MetasDaSemana(cenario.metas, cenario.data, { hoje: cenario.hoje, hora: cenario.hora });
        alimentar(semana.soma, cenario);
        const real = semana.resultado(cenario.categorias);
        const esperado = semanaIngenua(cenario);
        if (!iguais(emJson(real), esperado)) {
          divergencias.push({ cenario, esperado, obtido: real });
        }
        if (real.length > 0) comMetas += 1;
      }

      semDivergencias(divergencias);
      expect(comMetas).toBeGreaterThan(CENARIOS / 2);
    });
  });

  describe("SomaDasMetas", () => {
    describe("intervalos", () => {
      it("junta os periodos que se cruzam ou se tocam, separa os distantes e corta os mais longos que PERIODO_MAXIMO_DIAS", () => {
        const soma = new SomaDasMetas(
          [
            { de: d("2026-10-18"), ate: d("2026-10-24") },
            { de: d("2026-10-11"), ate: d("2026-10-17") },
            { de: d("2026-10-20"), ate: d("2026-11-05") },
            { de: d("2026-11-06"), ate: d("2026-11-06") },
            { de: d("2026-12-06"), ate: d("2026-12-12") },
            { de: d("2000-01-01"), ate: d("2020-12-31") },
          ],
          { hoje: d("2026-11-04"), hora: "10:00" },
        );

        expect(soma.intervalos()).toEqual([
          { de: "2000-01-01", ate: "2010-01-08" },
          { de: "2010-01-09", ate: "2020-01-17" },
          { de: "2020-01-18", ate: "2020-12-31" },
          { de: "2026-10-11", ate: "2026-11-06" },
          { de: "2026-12-06", ate: "2026-12-12" },
        ]);
      });
    });

    describe("somarVarias", () => {
      it("reparte as datas de uma serie pelas semanas e pelos periodos fixos, como uma a uma", () => {
        const datas = [
          "2026-10-29",
          "2026-10-30",
          "2026-10-31",
          "2026-11-01",
          "2026-11-02",
          "2026-11-03",
          "2026-11-04",
          "2026-11-05",
          "2026-11-06",
          "2026-11-08",
          "2026-11-10",
        ].map(d);
        const campos = o("2026-10-29", SAUDE, 2, false);
        const metas = [
          meta({ id: 1, medida: "produtividade", de: "2026-10-25", valores: [["2026-10-25", 50]] }),
          meta({
            id: 2,
            medida: "produtividade",
            periodo: "fixo",
            de: "2026-11-02",
            ate: "2026-11-05",
            valores: [["2026-11-02", 50]],
          }),
        ];
        const concluida = o("2026-11-02", SAUDE, 5, true);
        const hoje = agoraDe("2026-11-09");

        const deUmaVez = new ProgressoDasMetas(metas, hoje);
        deUmaVez.soma.somarVarias(datas, campos, false);
        deUmaVez.soma.somar(concluida.data, concluida, true, null);
        const umaAUma = new ProgressoDasMetas(metas, hoje);
        for (const data of datas) umaAUma.soma.somar(data, campos, false, null);
        umaAUma.soma.somar(concluida.data, concluida, true, null);

        const resultado = deUmaVez.resultado(arvore());
        expect(resultado).toEqual(umaAUma.resultado(arvore()));
        // Semana de 08/11, com hoje em 09/11: so a de 08/11 conta, pendente (0%).
        // Semana de 01/11: 6 pendentes de 2 e a concluida de 5, 5 de 17 (29%).
        // Semana de 25/10: 3 pendentes de 2 (0%). Fixa: 4 de 2 e a de 5, 5 de 13 (38%).
        expect(resultado.map((m) => [m.periodoAtual.numero, m.historico.map((h) => h.numero)])).toEqual([
          [0, [29, 0]],
          [38, []],
        ]);
      });
    });
  });
});
