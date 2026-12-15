import { describe, expect, it } from "vitest";
import { type DataCivil, dataCivil } from "../../../src/modulos/data-civil/DataCivil.js";
import {
  type Agora,
  calcular,
  type OcorrenciaContavel,
  porDia,
  SomaDoPeriodo,
  SomaPorDia,
} from "../../../src/modulos/produtividade/Produtividade.js";

const d = (texto: string): DataCivil => dataCivil(texto);
/** O agora do navegador: o dia e a hora (`HH:mm`). */
const agora = (hoje: string, hora: string): Agora => ({ hoje: d(hoje), hora });
/** Sem duracao e sem tempo realizado (fase 55): o peso inteiro. */
const semTempo = { hora: null, horaFim: null, duracaoMinutos: null, minutosRealizados: null };
/** Uma ocorrencia sem hora (de dia inteiro): termina no fim do dia dela. */
const o = (data: string, peso: number, concluida: boolean): OcorrenciaContavel => ({
  data: d(data),
  peso,
  concluida,
  ...semTempo,
});
/** Uma ocorrencia com hora, `horario` "HH:mm-HH:mm": termina no termino. */
const comHora = (
  data: string,
  peso: number,
  concluida: boolean,
  horario: string,
): OcorrenciaContavel => {
  const [hora = null, horaFim = null] = horario.split("-");
  return { ...o(data, peso, concluida), hora, horaFim };
};
/**
 * Fase 33: uma ocorrencia marcada "Nao fiz". Para a conta, e uma nao
 * concluida: conta quando termina, como a pendente, e fica fora do concluido.
 */
const naoFeita = (data: string, peso: number): OcorrenciaContavel & { naoFeita: boolean } => ({
  ...o(data, peso, false),
  naoFeita: true,
});
/**
 * Fase 55: uma concluida com `horario` "HH:mm-HH:mm" (ou a duracao da de dia
 * inteiro, em minutos), feita em `realizado` minutos (nulo = o planejado).
 */
const feita = (
  data: string,
  peso: number,
  horario: string | number,
  realizado: number | null,
): OcorrenciaContavel => {
  const [hora = null, horaFim = null] = typeof horario === "string" ? horario.split("-") : [];
  return {
    data: d(data),
    peso,
    concluida: true,
    hora,
    horaFim,
    duracaoMinutos: typeof horario === "number" ? horario : null,
    minutosRealizados: realizado,
  };
};

// Design 4.1: semana de dom 04 a sab 10/10/2026, agora e terca, 06/10, 10:00.
const domingo = d("2026-10-04");
const sabado = d("2026-10-10");
const terca10h = agora("2026-10-06", "10:00");
const exemploDoDesign: OcorrenciaContavel[] = [
  o("2026-10-04", 5, true), // A
  o("2026-10-05", 3, false), // B, atrasada
  o("2026-10-06", 8, true), // C, sem hora: termina no fim da terca
  comHora("2026-10-06", 2, false, "14:00-14:30"), // D
  o("2026-10-07", 5, true), // E, adiantada
  o("2026-10-08", 10, false), // F, futura
];
const daSemana = (ocorrencias: readonly OcorrenciaContavel[], quando: Agora) =>
  calcular(ocorrencias, domingo, sabado, quando);

describe("Produtividade", () => {
  describe("calcular", () => {
    it("da 5 de 8, 62%, no exemplo do design 4.1: as 10:00 de terca, so A e B terminaram", () => {
      expect(daSemana(exemploDoDesign, terca10h)).toEqual({
        pontosConcluidos: 5,
        pontosTotais: 8,
        percentual: 62,
      });
    });

    it("a pendente com hora conta quando o termino chega: a D, as 14:30, leva a semana a 5 de 10", () => {
      expect(daSemana(exemploDoDesign, agora("2026-10-06", "14:29")).pontosTotais).toBe(8);
      expect(daSemana(exemploDoDesign, agora("2026-10-06", "14:30"))).toEqual({
        pontosConcluidos: 5,
        pontosTotais: 10,
        percentual: 50,
      });
    });

    it("a sem hora conta quando o dia dela acaba: a C entra na quarta, a 00:00 (13 de 18, 72%)", () => {
      expect(daSemana(exemploDoDesign, agora("2026-10-06", "23:59")).pontosTotais).toBe(10);
      expect(daSemana(exemploDoDesign, agora("2026-10-07", "00:00"))).toEqual({
        pontosConcluidos: 13,
        pontosTotais: 18,
        percentual: 72,
      });
    });

    it("a concluida adiantada so conta quando o dia dela acaba: a E, na quinta (18 de 23, 78%)", () => {
      expect(daSemana(exemploDoDesign, agora("2026-10-08", "00:00"))).toEqual({
        pontosConcluidos: 18,
        pontosTotais: 23,
        percentual: 78,
      });
    });

    it("a concluida antes do termino nao conta: a D concluida as 10:00 deixa a semana em 5 de 8", () => {
      const comD = exemploDoDesign.map((x) => (x.peso === 2 ? { ...x, concluida: true } : x));

      expect(daSemana(comD, terca10h)).toEqual({
        pontosConcluidos: 5,
        pontosTotais: 8,
        percentual: 62,
      });
    });

    it("a futura nao feita so conta quando termina: a F nao muda a terca e, na sexta, leva a semana a 54%", () => {
      const comF = exemploDoDesign.map((x) => (x.peso === 10 ? naoFeita("2026-10-08", 10) : x));

      expect(daSemana(comF, terca10h)).toEqual(daSemana(exemploDoDesign, terca10h));
      expect(daSemana(comF, agora("2026-10-09", "00:00"))).toEqual({
        pontosConcluidos: 18,
        pontosTotais: 33,
        percentual: 54,
      });
    });

    it("a atrasada nao feita ja contava: a B deixa a semana em 62%", () => {
      const comB = exemploDoDesign.map((x) => (x.peso === 3 ? naoFeita("2026-10-05", 3) : x));

      expect(daSemana(comB, terca10h)).toEqual({
        pontosConcluidos: 5,
        pontosTotais: 8,
        percentual: 62,
      });
    });

    it("a que atravessa a meia-noite conta no dia do inicio, quando termina na manha seguinte", () => {
      const comNoite = [...exemploDoDesign, comHora("2026-10-05", 4, true, "23:00-01:00")];

      expect(daSemana(comNoite, agora("2026-10-06", "00:59")).pontosTotais).toBe(8);
      expect(daSemana(comNoite, agora("2026-10-06", "01:00"))).toEqual({
        pontosConcluidos: 9,
        pontosTotais: 12,
        percentual: 75,
      });
    });

    it("a que termina a 00:00 em ponto termina no dia seguinte", () => {
      const ateMeiaNoite = [comHora("2026-10-05", 4, false, "23:00-00:00")];

      expect(calcular(ateMeiaNoite, domingo, sabado, agora("2026-10-05", "23:59")).percentual).toBeNull();
      expect(calcular(ateMeiaNoite, domingo, sabado, agora("2026-10-06", "00:00"))).toEqual({
        pontosConcluidos: 0,
        pontosTotais: 4,
        percentual: 0,
      });
    });

    it("periodo sem ocorrencias da null", () => {
      expect(calcular([], d("2026-12-01"), d("2026-12-31"), terca10h)).toEqual({
        pontosConcluidos: 0,
        pontosTotais: 0,
        percentual: null,
      });
    });

    it("periodo todo futuro e pendente da null", () => {
      const futuras = [o("2026-10-07", 5, false), o("2026-10-20", 9, false)];

      expect(calcular(futuras, d("2026-10-07"), d("2026-10-31"), terca10h)).toEqual({
        pontosConcluidos: 0,
        pontosTotais: 0,
        percentual: null,
      });
    });

    it("periodo futuro com uma concluida da null: nada nele terminou", () => {
      const futuras = [o("2026-10-07", 5, false), o("2026-10-20", 9, true)];

      expect(calcular(futuras, d("2026-10-07"), d("2026-10-31"), terca10h)).toEqual({
        pontosConcluidos: 0,
        pontosTotais: 0,
        percentual: null,
      });
      expect(calcular(futuras, d("2026-10-07"), d("2026-10-31"), agora("2026-11-01", "00:00"))).toEqual({
        pontosConcluidos: 9,
        pontosTotais: 14,
        percentual: 64,
      });
    });

    it("a atrasada concluida depois conta como concluida no dia dela", () => {
      const ocorrencias = [o("2026-10-01", 4, true), o("2026-10-02", 6, false)];

      expect(calcular(ocorrencias, d("2026-10-01"), d("2026-10-02"), terca10h)).toEqual({
        pontosConcluidos: 4,
        pontosTotais: 10,
        percentual: 40,
      });
    });

    it("hoje conta so o que ja terminou, concluido ou nao", () => {
      const doDia = [
        o("2026-10-06", 8, true), // sem hora: so amanha
        comHora("2026-10-06", 2, false, "08:00-09:00"), // terminou
        comHora("2026-10-06", 3, true, "09:30-10:00"), // terminou agora
        comHora("2026-10-06", 4, true, "09:00-10:01"), // falta um minuto
      ];
      const hoje = d("2026-10-06");

      expect(calcular(doDia, hoje, hoje, terca10h)).toEqual({
        pontosConcluidos: 3,
        pontosTotais: 5,
        percentual: 60,
      });
    });

    it("arredonda para baixo: 99,6% da 99", () => {
      const ocorrencias = [
        ...Array.from({ length: 24 }, () => o("2026-10-01", 10, true)),
        o("2026-10-02", 9, true),
        o("2026-10-03", 1, false),
      ];

      expect(calcular(ocorrencias, d("2026-10-01"), d("2026-10-31"), terca10h)).toEqual({
        pontosConcluidos: 249,
        pontosTotais: 250,
        percentual: 99,
      });
    });

    it("arredonda para baixo tambem abaixo da metade: 2 de 3 da 66", () => {
      const ocorrencias = [o("2026-10-01", 1, true), o("2026-10-02", 1, true), o("2026-10-03", 1, false)];

      expect(calcular(ocorrencias, d("2026-10-01"), d("2026-10-31"), terca10h).percentual).toBe(66);
    });

    it("divisao exata nao perde um ponto: 29 de 100 da 29", () => {
      // 29 / 100 * 100 da 28,999... em ponto flutuante; 100 * 29 / 100 da 29.
      const concluidas = [10, 10, 9].map((peso) => o("2026-10-01", peso, true));
      const pendentes = [10, 10, 10, 10, 10, 10, 10, 1].map((peso) => o("2026-10-02", peso, false));

      expect(
        calcular([...concluidas, ...pendentes], d("2026-10-01"), d("2026-10-31"), terca10h),
      ).toEqual({ pontosConcluidos: 29, pontosTotais: 100, percentual: 29 });
    });

    it("o mes de outubro nao conta 30/09 nem 01/11", () => {
      const ocorrencias = [
        o("2026-09-30", 5, false),
        o("2026-10-01", 4, true),
        o("2026-10-31", 6, false),
        o("2026-11-01", 5, false),
      ];

      expect(
        calcular(ocorrencias, d("2026-10-01"), d("2026-10-31"), agora("2026-11-15", "10:00")),
      ).toEqual({ pontosConcluidos: 4, pontosTotais: 10, percentual: 40 });
    });

    it("agora depois do periodo conta tudo; antes dele, nada", () => {
      const ocorrencias = [o("2026-10-04", 5, true), o("2026-10-05", 3, false)];
      const de = d("2026-10-04");
      const ate = d("2026-10-05");

      expect(calcular(ocorrencias, de, ate, agora("2027-01-01", "00:00"))).toEqual({
        pontosConcluidos: 5,
        pontosTotais: 8,
        percentual: 62,
      });
      expect(calcular(ocorrencias, de, ate, agora("2026-01-01", "10:00"))).toEqual({
        pontosConcluidos: 0,
        pontosTotais: 0,
        percentual: null,
      });
    });
  });

  describe("calcular com o tempo realizado (fase 55)", () => {
    // A quarta, a 00:00: tudo o que e de terca ja terminou.
    const quarta = agora("2026-10-07", "00:00");
    const umDia = (ocorrencias: OcorrenciaContavel[]) =>
      calcular(ocorrencias, d("2026-10-06"), d("2026-10-06"), quarta);

    it("peso 5 em 5 h: sem tempo vale 5 de 5; em 4 h, 4 de 5; em 6 h, 5 de 5, com teto no peso", () => {
      expect(umDia([feita("2026-10-06", 5, "09:00-14:00", null)])).toEqual({
        pontosConcluidos: 5,
        pontosTotais: 5,
        percentual: 100,
      });
      expect(umDia([feita("2026-10-06", 5, "09:00-14:00", 240)])).toEqual({
        pontosConcluidos: 4,
        pontosTotais: 5,
        percentual: 80,
      });
      expect(umDia([feita("2026-10-06", 5, "09:00-14:00", 360)])).toEqual({
        pontosConcluidos: 5,
        pontosTotais: 5,
        percentual: 100,
      });
    });

    it("peso 5 em 60 min feita em 50 da 4,166 pontos, em milesimos para baixo", () => {
      expect(umDia([feita("2026-10-06", 5, "09:00-10:00", 50)])).toEqual({
        pontosConcluidos: 4.166,
        pontosTotais: 5,
        percentual: 83,
      });
    });

    it("na semana do design 4.1, na quinta, mais uma de 60 min feita em 50: 22,166 de 28, 79%", () => {
      const semana = [...exemploDoDesign, feita("2026-10-06", 5, "09:00-10:00", 50)];

      expect(daSemana(semana, agora("2026-10-08", "00:00"))).toEqual({
        pontosConcluidos: 22.166,
        pontosTotais: 28,
        percentual: 79,
      });
    });

    it("tudo concluido inteiro, com pesos variados, da exatamente 100%", () => {
      const inteiras = [
        feita("2026-10-01", 3, "07:00-07:50", null),
        feita("2026-10-02", 7, "22:00-01:10", 190),
        feita("2026-10-03", 10, 95, 95),
        feita("2026-10-04", 1, "08:00-08:07", 1439),
        o("2026-10-05", 9, true),
      ];

      expect(calcular(inteiras, d("2026-10-01"), d("2026-10-31"), terca10h)).toEqual({
        pontosConcluidos: 30,
        pontosTotais: 30,
        percentual: 100,
      });
    });

    it("a de dia inteiro com duracao e proporcional; a sem duracao vale o peso inteiro", () => {
      expect(umDia([feita("2026-10-06", 4, 120, 30)]).pontosConcluidos).toBe(1);
      expect(
        umDia([{ ...o("2026-10-06", 4, true), minutosRealizados: 30 }]).pontosConcluidos,
      ).toBe(4);
    });

    it("a de dia inteiro com duracao tambem so conta quando o dia dela acaba", () => {
      expect(
        calcular([feita("2026-10-06", 4, 120, 30)], d("2026-10-06"), d("2026-10-06"), terca10h),
      ).toEqual({ pontosConcluidos: 0, pontosTotais: 0, percentual: null });
    });

    it("o tempo da pendente e da nao feita nao entra: elas valem zero no concluido", () => {
      const pendente = { ...feita("2026-10-06", 4, "09:00-10:00", 30), concluida: false };

      expect(umDia([pendente])).toEqual({ pontosConcluidos: 0, pontosTotais: 4, percentual: 0 });
    });

    it("calcula pesos decimais e altos sem erro de ponto flutuante", () => {
      const tarefas = [
        feita("2026-10-01", 0.29, "09:00-10:00", 60),
        o("2026-10-02", 0.1, true),
        o("2026-10-03", 0.2, true),
        o("2026-10-04", 1000.5, true),
      ];

      expect(calcular(tarefas, d("2026-10-01"), d("2026-10-05"), terca10h)).toEqual({
        pontosConcluidos: 1001.09,
        pontosTotais: 1001.09,
        percentual: 100,
      });
    });
  });

  describe("porDia", () => {
    it("o dia com uma feita em menos tempo da os pontos quebrados e o percentual para baixo", () => {
      const dias = porDia(
        [feita("2026-10-05", 5, "09:00-10:00", 50), o("2026-10-05", 1, false)],
        domingo,
        sabado,
        terca10h,
      );

      expect(dias).toEqual([
        { data: "2026-10-05", pontosConcluidos: 4.166, pontosTotais: 6, percentual: 69 },
      ]);
    });

    it("da uma entrada por dia com algo que ja terminou, em ordem de data", () => {
      expect(porDia(exemploDoDesign, domingo, sabado, terca10h)).toEqual([
        { data: "2026-10-04", pontosConcluidos: 5, pontosTotais: 5, percentual: 100 },
        { data: "2026-10-05", pontosConcluidos: 0, pontosTotais: 3, percentual: 0 },
      ]);
    });

    it("hoje entra com o que ja terminou: as 14:30 de terca, so a D", () => {
      expect(porDia(exemploDoDesign, domingo, sabado, agora("2026-10-06", "14:30"))).toEqual([
        { data: "2026-10-04", pontosConcluidos: 5, pontosTotais: 5, percentual: 100 },
        { data: "2026-10-05", pontosConcluidos: 0, pontosTotais: 3, percentual: 0 },
        { data: "2026-10-06", pontosConcluidos: 0, pontosTotais: 2, percentual: 0 },
      ]);
    });

    it("ontem espera a que atravessa a meia-noite terminar", () => {
      const comNoite = [o("2026-10-05", 3, false), comHora("2026-10-05", 4, true, "23:00-01:00")];

      expect(porDia(comNoite, domingo, sabado, agora("2026-10-06", "00:30"))).toEqual([
        { data: "2026-10-05", pontosConcluidos: 0, pontosTotais: 3, percentual: 0 },
      ]);
      expect(porDia(comNoite, domingo, sabado, agora("2026-10-06", "01:00"))).toEqual([
        { data: "2026-10-05", pontosConcluidos: 4, pontosTotais: 7, percentual: 57 },
      ]);
    });

    it("nao devolve dias futuros, nem dias sem nada que conte", () => {
      const ocorrencias = [
        o("2026-10-07", 5, true), // futura concluida: ainda nao terminou
        o("2026-10-03", 2, false),
        o("2026-10-01", 4, true),
      ];

      expect(porDia(ocorrencias, d("2026-09-27"), sabado, terca10h)).toEqual([
        { data: "2026-10-01", pontosConcluidos: 4, pontosTotais: 4, percentual: 100 },
        { data: "2026-10-03", pontosConcluidos: 0, pontosTotais: 2, percentual: 0 },
      ]);
    });

    it("respeita o periodo: nao devolve 30/09 nem 01/11", () => {
      const ocorrencias = [o("2026-09-30", 5, true), o("2026-10-31", 6, false), o("2026-11-01", 5, true)];

      expect(
        porDia(ocorrencias, d("2026-10-01"), d("2026-10-31"), agora("2026-11-15", "10:00")),
      ).toEqual([{ data: "2026-10-31", pontosConcluidos: 0, pontosTotais: 6, percentual: 0 }]);
    });

    it("a futura nao feita nao aparece por dia", () => {
      const comF = exemploDoDesign.map((x) => (x.peso === 10 ? naoFeita("2026-10-08", 10) : x));

      expect(porDia(comF, domingo, sabado, terca10h)).toEqual(
        porDia(exemploDoDesign, domingo, sabado, terca10h),
      );
    });

    it("agora antes do periodo da lista vazia", () => {
      expect(porDia(exemploDoDesign, domingo, sabado, agora("2026-10-03", "10:00"))).toEqual([]);
    });
  });

  describe("somarVarias", () => {
    // Datas em ordem, de antes do periodo (30/09) a depois dele (01/11).
    const datas = ["2026-09-30", "2026-10-01", "2026-10-05", "2026-10-06", "2026-10-07", "2026-10-31", "2026-11-01"].map(d);
    const de = d("2026-10-01");
    const ate = d("2026-10-31");
    /** Os horarios de uma serie: sem hora, terminando antes das 10:00, depois e no dia seguinte. */
    const horarios = [null, "08:00-08:30", "09:30-10:30", "23:00-01:00"];
    const camposDe = (horario: string | null) => {
      const [hora = null, horaFim = null] = horario === null ? [] : horario.split("-");
      return { peso: 3, hora, horaFim, duracaoMinutos: null };
    };
    const uma = (data: DataCivil, horario: string | null, concluida: boolean): OcorrenciaContavel => ({
      data,
      concluida,
      minutosRealizados: null,
      ...camposDe(horario),
    });
    const casos = horarios.flatMap((horario) => [false, true].map((concluida) => ({ horario, concluida })));

    it.each(casos)(
      "no periodo, soma como uma a uma (horario: $horario, concluida: $concluida)",
      ({ horario, concluida }) => {
        const varias = new SomaDoPeriodo(de, ate, terca10h);
        varias.somarVarias(datas, camposDe(horario), concluida);

        expect(varias.resultado()).toEqual(
          calcular(datas.map((data) => uma(data, horario, concluida)), de, ate, terca10h),
        );
      },
    );

    it.each(casos)(
      "por dia, soma como uma a uma (horario: $horario, concluida: $concluida)",
      ({ horario, concluida }) => {
        const varias = new SomaPorDia(de, ate, terca10h);
        varias.somarVarias(datas, camposDe(horario), concluida);

        expect(varias.resultado()).toEqual(
          porDia(datas.map((data) => uma(data, horario, concluida)), de, ate, terca10h),
        );
      },
    );

    it("no periodo, as nao feitas somam como as pendentes", () => {
      const varias = new SomaDoPeriodo(de, ate, terca10h);
      varias.somarVarias(datas, camposDe(null), false);

      expect(varias.resultado()).toEqual(
        calcular(datas.map((data) => naoFeita(data, 3)), de, ate, terca10h),
      );
    });

    it("nao feitas contam so quando terminam, como as pendentes, e ficam fora das concluidas", () => {
      const naoFeitas = new SomaDoPeriodo(de, ate, terca10h);
      naoFeitas.somarVarias(datas, camposDe(null), false);

      // 01 e 05/10: os dias que ja acabaram; a terca, sem hora, ainda nao.
      expect(naoFeitas.resultado()).toEqual({ pontosConcluidos: 0, pontosTotais: 6, percentual: 0 });
    });

    it("pendentes e concluidas contam igual: so as que terminaram", () => {
      const pendentes = new SomaDoPeriodo(de, ate, terca10h);
      pendentes.somarVarias(datas, camposDe("08:00-08:30"), false);
      const concluidas = new SomaDoPeriodo(de, ate, terca10h);
      concluidas.somarVarias(datas, camposDe("08:00-08:30"), true);

      // 01, 05 e 06/10: a das 08:30 de hoje ja terminou; 07 e 31/10, nao.
      expect(pendentes.resultado()).toEqual({ pontosConcluidos: 0, pontosTotais: 9, percentual: 0 });
      expect(concluidas.resultado()).toEqual({ pontosConcluidos: 9, pontosTotais: 9, percentual: 100 });
    });
  });
});
