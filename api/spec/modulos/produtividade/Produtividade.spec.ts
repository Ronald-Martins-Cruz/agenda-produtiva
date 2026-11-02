import { describe, expect, it } from "vitest";
import { type DataCivil, dataCivil } from "../../../src/modulos/data-civil/DataCivil.js";
import {
  calcular,
  type OcorrenciaContavel,
  porDia,
  SomaDoPeriodo,
  SomaPorDia,
} from "../../../src/modulos/produtividade/Produtividade.js";

const d = (texto: string): DataCivil => dataCivil(texto);
/** Sem duracao e sem tempo realizado (fase 55): o peso inteiro. */
const semTempo = { hora: null, horaFim: null, duracaoMinutos: null, minutosRealizados: null };
const o = (data: string, peso: number, concluida: boolean): OcorrenciaContavel => ({
  data: d(data),
  peso,
  concluida,
  naoFeita: false,
  ...semTempo,
});
/** Fase 33: uma ocorrencia marcada "Nao fiz" (fechada, nao concluida). */
const naoFeita = (data: string, peso: number): OcorrenciaContavel => ({
  data: d(data),
  peso,
  concluida: false,
  naoFeita: true,
  ...semTempo,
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
    naoFeita: false,
    hora,
    horaFim,
    duracaoMinutos: typeof horario === "number" ? horario : null,
    minutosRealizados: realizado,
  };
};

// Design 4.1: semana de dom 04 a sab 10/10/2026, hoje e terca, 06/10.
const hoje = d("2026-10-06");
const exemploDoDesign: OcorrenciaContavel[] = [
  o("2026-10-04", 5, true), // A
  o("2026-10-05", 3, false), // B, atrasada
  o("2026-10-06", 8, true), // C
  o("2026-10-06", 2, false), // D
  o("2026-10-07", 5, true), // E, adiantada
  o("2026-10-08", 10, false), // F, futura
];

describe("Produtividade", () => {
  describe("calcular", () => {
    it("da 18 de 23, 78%, no exemplo do design 4.1", () => {
      expect(calcular(exemploDoDesign, d("2026-10-04"), d("2026-10-10"), hoje)).toEqual({
        pontosConcluidos: 18,
        pontosTotais: 23,
        percentual: 78,
      });
    });

    it("a futura nao feita conta e fica fora das concluidas: a F leva a semana a 54%", () => {
      const comF = exemploDoDesign.map((x) => (x.peso === 10 ? naoFeita("2026-10-08", 10) : x));

      expect(calcular(comF, d("2026-10-04"), d("2026-10-10"), hoje)).toEqual({
        pontosConcluidos: 18,
        pontosTotais: 33,
        percentual: 54,
      });
    });

    it("a atrasada nao feita ja contava: a B deixa a semana em 78%", () => {
      const comB = exemploDoDesign.map((x) => (x.peso === 3 ? naoFeita("2026-10-05", 3) : x));

      expect(calcular(comB, d("2026-10-04"), d("2026-10-10"), hoje)).toEqual({
        pontosConcluidos: 18,
        pontosTotais: 23,
        percentual: 78,
      });
    });

    it("periodo sem ocorrencias da null", () => {
      expect(calcular([], d("2026-12-01"), d("2026-12-31"), hoje)).toEqual({
        pontosConcluidos: 0,
        pontosTotais: 0,
        percentual: null,
      });
    });

    it("periodo todo futuro e pendente da null", () => {
      const futuras = [o("2026-10-07", 5, false), o("2026-10-20", 9, false)];

      expect(calcular(futuras, d("2026-10-07"), d("2026-10-31"), hoje)).toEqual({
        pontosConcluidos: 0,
        pontosTotais: 0,
        percentual: null,
      });
    });

    it("periodo futuro com uma concluida da 100", () => {
      const futuras = [o("2026-10-07", 5, false), o("2026-10-20", 9, true)];

      expect(calcular(futuras, d("2026-10-07"), d("2026-10-31"), hoje)).toEqual({
        pontosConcluidos: 9,
        pontosTotais: 9,
        percentual: 100,
      });
    });

    it("a atrasada concluida depois conta como concluida no dia dela", () => {
      const ocorrencias = [o("2026-10-01", 4, true), o("2026-10-02", 6, false)];

      expect(calcular(ocorrencias, d("2026-10-01"), d("2026-10-02"), hoje)).toEqual({
        pontosConcluidos: 4,
        pontosTotais: 10,
        percentual: 40,
      });
    });

    it("hoje conta inteiro, com as pendentes do dia", () => {
      const doDia = [o("2026-10-06", 8, true), o("2026-10-06", 2, false)];

      expect(calcular(doDia, hoje, hoje, hoje)).toEqual({
        pontosConcluidos: 8,
        pontosTotais: 10,
        percentual: 80,
      });
    });

    it("arredonda para baixo: 99,6% da 99", () => {
      const ocorrencias = [
        ...Array.from({ length: 24 }, () => o("2026-10-01", 10, true)),
        o("2026-10-02", 9, true),
        o("2026-10-03", 1, false),
      ];

      expect(calcular(ocorrencias, d("2026-10-01"), d("2026-10-31"), hoje)).toEqual({
        pontosConcluidos: 249,
        pontosTotais: 250,
        percentual: 99,
      });
    });

    it("arredonda para baixo tambem abaixo da metade: 2 de 3 da 66", () => {
      const ocorrencias = [o("2026-10-01", 1, true), o("2026-10-02", 1, true), o("2026-10-03", 1, false)];

      expect(calcular(ocorrencias, d("2026-10-01"), d("2026-10-31"), hoje).percentual).toBe(66);
    });

    it("divisao exata nao perde um ponto: 29 de 100 da 29", () => {
      // 29 / 100 * 100 da 28,999... em ponto flutuante; 100 * 29 / 100 da 29.
      const concluidas = [10, 10, 9].map((peso) => o("2026-10-01", peso, true));
      const pendentes = [10, 10, 10, 10, 10, 10, 10, 1].map((peso) => o("2026-10-02", peso, false));

      expect(
        calcular([...concluidas, ...pendentes], d("2026-10-01"), d("2026-10-31"), hoje),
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
        calcular(ocorrencias, d("2026-10-01"), d("2026-10-31"), d("2026-11-15")),
      ).toEqual({ pontosConcluidos: 4, pontosTotais: 10, percentual: 40 });
    });

    it("hoje depois do periodo conta tudo; antes dele, so as concluidas", () => {
      const ocorrencias = [o("2026-10-04", 5, true), o("2026-10-05", 3, false)];
      const de = d("2026-10-04");
      const ate = d("2026-10-05");

      expect(calcular(ocorrencias, de, ate, d("2027-01-01"))).toEqual({
        pontosConcluidos: 5,
        pontosTotais: 8,
        percentual: 62,
      });
      expect(calcular(ocorrencias, de, ate, d("2026-01-01"))).toEqual({
        pontosConcluidos: 5,
        pontosTotais: 5,
        percentual: 100,
      });
    });
  });

  describe("calcular com o tempo realizado (fase 55)", () => {
    const umDia = (ocorrencias: OcorrenciaContavel[]) => calcular(ocorrencias, hoje, hoje, hoje);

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

    it("na semana do design 4.1, mais uma de 60 min feita em 50: 22,166 de 28, 79%", () => {
      const semana = [...exemploDoDesign, feita("2026-10-06", 5, "09:00-10:00", 50)];

      expect(calcular(semana, d("2026-10-04"), d("2026-10-10"), hoje)).toEqual({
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

      expect(calcular(inteiras, d("2026-10-01"), d("2026-10-31"), hoje)).toEqual({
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

    it("o tempo da pendente e da nao feita nao entra: elas valem zero no concluido", () => {
      const pendente = { ...feita("2026-10-06", 4, "09:00-10:00", 30), concluida: false };

      expect(umDia([pendente])).toEqual({ pontosConcluidos: 0, pontosTotais: 4, percentual: 0 });
    });
  });

  describe("porDia", () => {
    it("o dia com uma feita em menos tempo da os pontos quebrados e o percentual para baixo", () => {
      const dias = porDia(
        [feita("2026-10-05", 5, "09:00-10:00", 50), o("2026-10-05", 1, false)],
        d("2026-10-04"),
        d("2026-10-10"),
        hoje,
      );

      expect(dias).toEqual([
        { data: "2026-10-05", pontosConcluidos: 4.166, pontosTotais: 6, percentual: 69 },
      ]);
    });

    it("da uma entrada por dia ate hoje com algo que conta, em ordem de data", () => {
      expect(porDia(exemploDoDesign, d("2026-10-04"), d("2026-10-10"), hoje)).toEqual([
        { data: "2026-10-04", pontosConcluidos: 5, pontosTotais: 5, percentual: 100 },
        { data: "2026-10-05", pontosConcluidos: 0, pontosTotais: 3, percentual: 0 },
        { data: "2026-10-06", pontosConcluidos: 8, pontosTotais: 10, percentual: 80 },
      ]);
    });

    it("nao devolve dias futuros, nem dias sem nada que conte", () => {
      const ocorrencias = [
        o("2026-10-07", 5, true), // futura concluida: conta no periodo, mas o dia e futuro
        o("2026-10-03", 2, false),
        o("2026-10-01", 4, true),
      ];

      expect(porDia(ocorrencias, d("2026-09-27"), d("2026-10-10"), hoje)).toEqual([
        { data: "2026-10-01", pontosConcluidos: 4, pontosTotais: 4, percentual: 100 },
        { data: "2026-10-03", pontosConcluidos: 0, pontosTotais: 2, percentual: 0 },
      ]);
    });

    it("respeita o periodo: nao devolve 30/09 nem 01/11", () => {
      const ocorrencias = [o("2026-09-30", 5, true), o("2026-10-31", 6, false), o("2026-11-01", 5, true)];

      expect(porDia(ocorrencias, d("2026-10-01"), d("2026-10-31"), d("2026-11-15"))).toEqual([
        { data: "2026-10-31", pontosConcluidos: 0, pontosTotais: 6, percentual: 0 },
      ]);
    });

    it("a futura nao feita nao aparece por dia", () => {
      const comF = exemploDoDesign.map((x) => (x.peso === 10 ? naoFeita("2026-10-08", 10) : x));

      expect(porDia(comF, d("2026-10-04"), d("2026-10-10"), hoje)).toEqual(
        porDia(exemploDoDesign, d("2026-10-04"), d("2026-10-10"), hoje),
      );
    });

    it("hoje antes do periodo da lista vazia", () => {
      expect(porDia(exemploDoDesign, d("2026-10-04"), d("2026-10-10"), d("2026-10-03"))).toEqual([]);
    });
  });

  describe("somarVarias", () => {
    // Datas em ordem, de antes do periodo (30/09) a depois dele (01/11).
    const datas = ["2026-09-30", "2026-10-01", "2026-10-05", "2026-10-06", "2026-10-07", "2026-10-31", "2026-11-01"].map(d);
    const de = d("2026-10-01");
    const ate = d("2026-10-31");

    it.each([false, true])(
      "no periodo, soma como uma a uma (concluida: %s)",
      (concluida) => {
        const varias = new SomaDoPeriodo(de, ate, hoje);
        varias.somarVarias(datas, 3, concluida, false);

        expect(varias.resultado()).toEqual(
          calcular(datas.map((data) => o(data, 3, concluida)), de, ate, hoje),
        );
      },
    );

    it.each([false, true])(
      "por dia, soma como uma a uma (concluida: %s)",
      (concluida) => {
        const varias = new SomaPorDia(de, ate, hoje);
        varias.somarVarias(datas, 3, concluida, false);

        expect(varias.resultado()).toEqual(
          porDia(datas.map((data) => o(data, 3, concluida)), de, ate, hoje),
        );
      },
    );

    it("no periodo, as nao feitas somam como uma a uma", () => {
      const varias = new SomaDoPeriodo(de, ate, hoje);
      varias.somarVarias(datas, 3, false, true);

      expect(varias.resultado()).toEqual(
        calcular(datas.map((data) => naoFeita(data, 3)), de, ate, hoje),
      );
    });

    it("nao feitas contam ate o fim do periodo, como as concluidas, e ficam fora das concluidas", () => {
      const naoFeitas = new SomaDoPeriodo(de, ate, hoje);
      naoFeitas.somarVarias(datas, 3, false, true);

      // 01, 05, 06, 07 e 31/10: o periodo inteiro, nenhuma concluida.
      expect(naoFeitas.resultado()).toEqual({ pontosConcluidos: 0, pontosTotais: 15, percentual: 0 });
    });

    it("pendentes contam ate hoje; concluidas, ate o fim do periodo", () => {
      const pendentes = new SomaDoPeriodo(de, ate, hoje);
      pendentes.somarVarias(datas, 3, false, false);
      const concluidas = new SomaDoPeriodo(de, ate, hoje);
      concluidas.somarVarias(datas, 3, true, false);

      // 01, 05 e 06/10 ate hoje; mais 07 e 31/10 quando concluidas.
      expect(pendentes.resultado()).toEqual({ pontosConcluidos: 0, pontosTotais: 9, percentual: 0 });
      expect(concluidas.resultado()).toEqual({ pontosConcluidos: 15, pontosTotais: 15, percentual: 100 });
    });
  });
});
