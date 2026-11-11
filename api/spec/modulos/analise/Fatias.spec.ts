import { describe, expect, it } from "vitest";
import {
  FatiasDaAnalise,
  fatiar,
  fatiarConcluido,
} from "../../../src/modulos/analise/Fatias.js";
import { type Agora } from "../../../src/modulos/produtividade/Produtividade.js";
import {
  ALIMENTACAO,
  APARENCIA,
  arvore,
  d,
  FAR,
  o,
  SAUDE,
  SONO,
} from "./arvoreDeExemplo.js";

const p = (de: string, ate: string) => ({ de: d(de), ate: d(ate) });
const dias = (de: string, quantos: number) =>
  Array.from({ length: quantos }, (_, i) => {
    const dia = `${de.slice(0, 8)}${String(Number(de.slice(8)) + i).padStart(2, "0")}`;
    return p(dia, dia);
  });

/** Depois de outubro: tudo o que e dele ja terminou. */
const emNovembro: Agora = { hoje: d("2026-11-01"), hora: "00:15" };

/** Concluidas e pendentes de outubro de 2026, em Saude e em FAR. */
const outubro = [
  o("2026-10-04", SONO, 5, true, "09:00-10:00"),
  o("2026-10-04", FAR, 3, true),
  o("2026-10-05", APARENCIA, 2, false, "08:00-09:00"),
  o("2026-10-07", SAUDE, 4, true),
  o("2026-10-08", ALIMENTACAO, 1, true, "22:00-01:00"),
  o("2026-10-30", APARENCIA, 6, true, "23:30-00:15"),
];

describe("Fatias", () => {
  describe("fatiar", () => {
    it("fatia a Semana por dia, sete fatias", () => {
      expect(fatiar(d("2026-10-04"), d("2026-10-10"))).toEqual({
        tipo: "dia",
        fatias: dias("2026-10-04", 7),
      });
    });

    it("fatia o Mes por semana de domingo a sabado, cortando as bordas", () => {
      expect(fatiar(d("2026-10-01"), d("2026-10-31"))).toEqual({
        tipo: "semana",
        fatias: [
          p("2026-10-01", "2026-10-03"),
          p("2026-10-04", "2026-10-10"),
          p("2026-10-11", "2026-10-17"),
          p("2026-10-18", "2026-10-24"),
          p("2026-10-25", "2026-10-31"),
        ],
      });
    });

    it("fatia o Ano por mes, doze fatias", () => {
      const { tipo, fatias } = fatiar(d("2028-01-01"), d("2028-12-31"));

      expect(tipo).toBe("mes");
      expect(fatias).toHaveLength(12);
      expect(fatias.slice(0, 3)).toEqual([
        p("2028-01-01", "2028-01-31"),
        p("2028-02-01", "2028-02-29"),
        p("2028-03-01", "2028-03-31"),
      ]);
      expect(fatias[11]).toEqual(p("2028-12-01", "2028-12-31"));
    });

    it("fatia o Personalizado de 14 dias por dia", () => {
      expect(fatiar(d("2026-10-01"), d("2026-10-14"))).toEqual({
        tipo: "dia",
        fatias: dias("2026-10-01", 14),
      });
    });

    it("fatia o Personalizado de 15 dias por semana, cortando as bordas", () => {
      expect(fatiar(d("2026-10-06"), d("2026-10-20"))).toEqual({
        tipo: "semana",
        fatias: [
          p("2026-10-06", "2026-10-10"),
          p("2026-10-11", "2026-10-17"),
          p("2026-10-18", "2026-10-20"),
        ],
      });
    });

    it("fatia 92 dias por semana e 93 por mes, cortando as bordas", () => {
      const noventaEDois = fatiar(d("2026-10-01"), d("2026-12-31"));
      expect(noventaEDois.tipo).toBe("semana");
      expect(noventaEDois.fatias).toHaveLength(14);
      expect(noventaEDois.fatias.at(-1)).toEqual(p("2026-12-27", "2026-12-31"));

      expect(fatiar(d("2026-10-15"), d("2027-01-15"))).toEqual({
        tipo: "mes",
        fatias: [
          p("2026-10-15", "2026-10-31"),
          p("2026-11-01", "2026-11-30"),
          p("2026-12-01", "2026-12-31"),
          p("2027-01-01", "2027-01-15"),
        ],
      });
    });

    it("um dia so e uma fatia", () => {
      expect(fatiar(d("2026-10-06"), d("2026-10-06"))).toEqual({
        tipo: "dia",
        fatias: [p("2026-10-06", "2026-10-06")],
      });
    });
  });

  describe("fatiarConcluido", () => {
    it("da o concluido de cada categoria em cada fatia, em pontos e minutos", () => {
      const fatias = fatiarConcluido(outubro, arvore(), d("2026-10-04"), d("2026-10-10"), emNovembro, null);

      expect(fatias).toBeInstanceOf(FatiasDaAnalise);
      expect(fatias.tipo).toBe("dia");
      expect(fatias.fatias.map((f) => [f.de, f.concluido])).toEqual([
        ["2026-10-04", [{ id: FAR, pontos: 3, minutos: 0 }, { id: SAUDE, pontos: 5, minutos: 60 }]],
        ["2026-10-05", []],
        ["2026-10-06", []],
        ["2026-10-07", [{ id: SAUDE, pontos: 4, minutos: 0 }]],
        ["2026-10-08", [{ id: SAUDE, pontos: 1, minutos: 180 }]],
        ["2026-10-09", []],
        ["2026-10-10", []],
      ]);
    });

    it("so entra a concluida que ja terminou: as 10:00 de terca, nada de quarta em diante", () => {
      const terca10h: Agora = { hoje: d("2026-10-06"), hora: "10:00" };
      const fatias = fatiarConcluido(outubro, arvore(), d("2026-10-04"), d("2026-10-10"), terca10h, null);

      expect(fatias.fatias.map((f) => [f.de, f.concluido])).toEqual([
        ["2026-10-04", [{ id: FAR, pontos: 3, minutos: 0 }, { id: SAUDE, pontos: 5, minutos: 60 }]],
        ["2026-10-05", []],
        ["2026-10-06", []],
        ["2026-10-07", []],
        ["2026-10-08", []],
        ["2026-10-09", []],
        ["2026-10-10", []],
      ]);
    });

    it("a concluida de 30/10 que termina a 00:15 de 31/10 so entra quando termina", () => {
      const ultima = [o("2026-10-30", APARENCIA, 6, true, "23:30-00:15")];
      const antes: Agora = { hoje: d("2026-10-31"), hora: "00:14" };
      const depois: Agora = { hoje: d("2026-10-31"), hora: "00:15" };

      expect(fatiarConcluido(ultima, arvore(), d("2026-10-30"), d("2026-10-30"), antes, null).fatias[0]?.concluido).toEqual([]);
      expect(fatiarConcluido(ultima, arvore(), d("2026-10-30"), d("2026-10-30"), depois, null).fatias[0]?.concluido).toEqual([
        { id: FAR, pontos: 6, minutos: 45 },
      ]);
    });

    it("com uma categoria pedida, fatia por subcategoria dela, com a geral", () => {
      const fatias = fatiarConcluido(outubro, arvore(), d("2026-10-01"), d("2026-10-31"), emNovembro, arvore()[0] ?? null);

      expect(fatias.tipo).toBe("semana");
      expect(fatias.fatias.map((f) => f.concluido)).toEqual([
        [],
        [
          { id: SAUDE, pontos: 4, minutos: 0 },
          { id: ALIMENTACAO, pontos: 1, minutos: 180 },
          { id: SONO, pontos: 5, minutos: 60 },
        ],
        [],
        [],
        [],
      ]);
    });

    it("a concluida de dia inteiro com duracao da os minutos dela, inteiros no dia dela", () => {
      // Fase 53: 2 h de Sono concluidas na terca, e 1 h pendente na quarta.
      const comDuracao = [
        o("2026-10-06", SONO, 3, true, 120),
        o("2026-10-07", SONO, 2, false, 60),
        o("2026-10-06", FAR, 1, true),
      ];

      const fatias = fatiarConcluido(comDuracao, arvore(), d("2026-10-06"), d("2026-10-07"), emNovembro, null);

      expect(fatias.fatias.map((f) => [f.de, f.concluido])).toEqual([
        ["2026-10-06", [{ id: FAR, pontos: 1, minutos: 0 }, { id: SAUDE, pontos: 3, minutos: 120 }]],
        ["2026-10-07", []],
      ]);
    });

    it("com o tempo realizado, os pontos sao proporcionais com teto e os minutos sao o realizado, sem teto", () => {
      // Fase 55: 60 min feita em 50 (4,166 de 5) e 60 min feita em 90 (2 de 2, 90 min).
      const comTempo = [
        o("2026-10-06", SONO, 5, true, "09:00-10:00", 50),
        o("2026-10-06", ALIMENTACAO, 2, true, "11:00-12:00", 90),
        o("2026-10-07", FAR, 1, true, 1439, 1),
      ];

      const fatias = fatiarConcluido(comTempo, arvore(), d("2026-10-06"), d("2026-10-07"), emNovembro, null);

      expect(fatias.fatias.map((f) => [f.de, f.concluido])).toEqual([
        ["2026-10-06", [{ id: SAUDE, pontos: 6.166, minutos: 140 }]],
        // Peso 1 em 1439 min feita em 1: zero milesimo, mas concluida, com 1 min.
        ["2026-10-07", [{ id: FAR, pontos: 0, minutos: 1 }]],
      ]);
    });

    it("usa a arvore atual e deixa de fora o que nao e do periodo", () => {
      const movida = arvore({ paiDe: { [APARENCIA]: SAUDE } });

      const fatias = fatiarConcluido(outubro, movida, d("2026-10-05"), d("2026-10-31"), emNovembro, null);

      expect(fatias.fatias.map((f) => f.concluido)).toEqual([
        [{ id: SAUDE, pontos: 5, minutos: 180 }],
        [],
        [],
        [{ id: SAUDE, pontos: 6, minutos: 45 }],
      ]);
    });
  });
});
