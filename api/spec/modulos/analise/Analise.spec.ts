import { describe, expect, it } from "vitest";
import { Analise, analisar, type Numeros } from "../../../src/modulos/analise/Analise.js";
import { type Agora } from "../../../src/modulos/produtividade/Produtividade.js";
import {
  ALIMENTACAO,
  APARENCIA,
  arvore,
  CARREIRA,
  CONCURSOS,
  d,
  FACULDADE,
  FAR,
  o,
  SAUDE,
  SONO,
  TRABALHO,
} from "./arvoreDeExemplo.js";

// Escopo v2 2: semana de dom 04 a sab 10/10/2026. Conta o que ja terminou no
// agora do navegador (o dia e a hora).
const de = d("2026-10-04");
const ate = d("2026-10-10");
const agora = (hoje: string, hora: string): Agora => ({ hoje: d(hoje), hora });
/** Terca, 06/10, 10:00: o "agora" dos specs. */
const terca10h = agora("2026-10-06", "10:00");
/** Quarta, 07/10, 00:00: a terca inteira ja terminou. */
const quarta = agora("2026-10-07", "00:00");

const n = (planejado: number, concluido: number, contam: number, cumprimento: number | null): Numeros => ({
  planejado,
  concluido,
  contam,
  cumprimento,
});
const SEM_HORAS = n(0, 0, 0, null);

/**
 * Carreira com 100 pontos na semana, 80 deles ate terca e 50 concluidos. A
 * tarefa de quinta (08/10) entra no planejado e fica fora do cumprimento.
 */
const carreira = [
  o("2026-10-04", FACULDADE, 20, true),
  o("2026-10-05", CONCURSOS, 10, true),
  o("2026-10-05", TRABALHO, 10, false),
  o("2026-10-06", CARREIRA, 20, true),
  o("2026-10-06", CONCURSOS, 20, false),
  o("2026-10-08", TRABALHO, 20, false),
];

/** Saude com horas: a noite de sabado atravessa para a semana seguinte. */
const sono = [
  o("2026-10-05", SONO, 5, true, "22:30-06:30"),
  o("2026-10-06", SONO, 2, false, "23:00-00:00"),
  o("2026-10-06", SAUDE, 3, true),
  o("2026-10-10", SONO, 5, false, "23:00-07:00"),
];

describe("Analise", () => {
  describe("analisar", () => {
    it("da planejado 100, concluido 50 e cumprimento 62 no exemplo do escopo, com a terca terminada", () => {
      const analise = analisar(carreira, arvore(), de, ate, quarta);

      expect(analise).toBeInstanceOf(Analise);
      expect(analise.categorias).toEqual([
        {
          id: CARREIRA,
          nome: "Carreira",
          cor: "azul",
          arquivada: false,
          pontos: n(100, 50, 80, 62),
          minutos: SEM_HORAS,
          diaInteiro: 6,
          subcategorias: [
            { id: CARREIRA, nome: "Carreira", geral: true, arquivada: false, pontos: n(20, 20, 20, 100), minutos: SEM_HORAS, diaInteiro: 1 },
            { id: CONCURSOS, nome: "Concursos", geral: false, arquivada: false, pontos: n(30, 10, 30, 33), minutos: SEM_HORAS, diaInteiro: 2 },
            { id: FACULDADE, nome: "Faculdade", geral: false, arquivada: false, pontos: n(20, 20, 20, 100), minutos: SEM_HORAS, diaInteiro: 1 },
            { id: TRABALHO, nome: "Trabalho", geral: false, arquivada: false, pontos: n(30, 0, 10, 0), minutos: SEM_HORAS, diaInteiro: 2 },
          ],
        },
      ]);
      expect(analise.total).toEqual({ pontos: n(100, 50, 80, 62), minutos: SEM_HORAS, diaInteiro: 6 });
    });

    it("as 10:00 de terca, as de terca ainda nao terminaram: ficam fora do concluido e do que conta", () => {
      const analise = analisar(carreira, arvore(), de, ate, terca10h);

      expect(analise.total.pontos).toEqual(n(100, 30, 40, 75));
      expect(analise.categorias[0]?.subcategorias.map((s) => [s.nome, s.pontos])).toEqual([
        ["Carreira", n(20, 0, 0, null)],
        ["Concursos", n(30, 10, 10, 100)],
        ["Faculdade", n(20, 20, 20, 100)],
        ["Trabalho", n(30, 0, 10, 0)],
      ]);
    });

    it("num periodo que ja passou, o planejado e o que conta sao iguais", () => {
      const analise = analisar(carreira, arvore(), de, ate, agora("2026-10-20", "10:00"));

      expect(analise.total.pontos).toEqual(n(100, 50, 100, 50));
      expect(analise.categorias[0]?.subcategorias.map((s) => s.pontos)).toEqual([
        n(20, 20, 20, 100),
        n(30, 10, 30, 33),
        n(20, 20, 20, 100),
        n(30, 0, 30, 0),
      ]);
    });

    it("antes do periodo, nada conta, nem a futura ja concluida: so o planejado", () => {
      const analise = analisar(carreira, arvore(), de, ate, agora("2026-10-01", "10:00"));

      expect(analise.total.pontos).toEqual(n(100, 0, 0, null));
    });

    it("soma as horas so das com horario, conta as de dia inteiro e poe a noite inteira no dia do inicio", () => {
      const analise = analisar(sono, arvore(), de, ate, quarta);

      // 480 + 60 + 480 min planejados; 480 concluidos; 540 terminados (a das
      // 23:00 de terca termina a 00:00 de quarta).
      expect(analise.categorias).toEqual([
        {
          id: SAUDE,
          nome: "Saúde",
          cor: "verde",
          arquivada: false,
          pontos: n(15, 8, 10, 80),
          minutos: n(1020, 480, 540, 88),
          diaInteiro: 1,
          subcategorias: [
            { id: SAUDE, nome: "Saúde", geral: true, arquivada: false, pontos: n(3, 3, 3, 100), minutos: SEM_HORAS, diaInteiro: 1 },
            { id: SONO, nome: "Sono", geral: false, arquivada: false, pontos: n(12, 5, 7, 71), minutos: n(1020, 480, 540, 88), diaInteiro: 0 },
          ],
        },
      ]);
    });

    it("a das 23:00 de terca so conta quando termina, a 00:00 de quarta", () => {
      const analise = analisar(sono, arvore(), de, ate, agora("2026-10-06", "23:59"));

      expect(analise.total.pontos).toEqual(n(15, 5, 5, 100));
      expect(analise.total.minutos).toEqual(n(1020, 480, 480, 100));
    });

    it("a de dia inteiro com duracao entra nas horas, e o dia inteiro conta so a sem duracao", () => {
      // Fase 53: Concursos, 2 h na terca (concluida) e 1 h 30 na quinta
      // (futura); Faculdade sem duracao na segunda.
      const estudos = [
        o("2026-10-06", CONCURSOS, 3, true, 120),
        o("2026-10-08", CONCURSOS, 2, false, 90),
        o("2026-10-05", FACULDADE, 4, true),
      ];

      const analise = analisar(estudos, arvore(), de, ate, quarta);

      expect(analise.total).toEqual({
        pontos: n(9, 7, 7, 100),
        minutos: n(210, 120, 120, 100),
        diaInteiro: 1,
      });
      expect(analise.categorias[0]?.subcategorias.map((s) => [s.nome, s.minutos, s.diaInteiro])).toEqual([
        ["Concursos", n(210, 120, 120, 100), 0],
        ["Faculdade", SEM_HORAS, 1],
      ]);
    });

    it("a noite de sabado nao entra na semana seguinte, onde fica a manha", () => {
      const analise = analisar(sono, arvore(), d("2026-10-11"), d("2026-10-17"), quarta);

      expect(analise.categorias).toEqual([]);
      expect(analise.total).toEqual({ pontos: n(0, 0, 0, null), minutos: SEM_HORAS, diaInteiro: 0 });
    });

    it("mostra so as categorias e subcategorias com ocorrencia no periodo, e as arquivadas normalmente", () => {
      const ocorrencias = [
        o("2026-10-04", SONO, 3, true),
        o("2026-10-05", APARENCIA, 4, false),
        o("2026-10-20", ALIMENTACAO, 9, true),
      ];

      const analise = analisar(ocorrencias, arvore({ arquivadas: [FAR, APARENCIA] }), de, ate, terca10h);

      expect(analise.categorias.map((c) => [c.nome, c.arquivada, c.subcategorias.map((s) => [s.nome, s.geral, s.arquivada])])).toEqual([
        ["FAR", true, [["Aparência", false, true]]],
        ["Saúde", false, [["Sono", false, false]]],
      ]);
    });

    it("usa a arvore atual: a subcategoria movida leva o historico junto", () => {
      const ocorrencias = [o("2026-10-04", SONO, 3, true), o("2026-10-05", SAUDE, 2, true)];

      const antes = analisar(ocorrencias, arvore(), de, ate, terca10h);
      const depois = analisar(ocorrencias, arvore({ paiDe: { [SONO]: FAR } }), de, ate, terca10h);

      expect(antes.categorias.map((c) => [c.nome, c.pontos.planejado])).toEqual([["Saúde", 5]]);
      expect(depois.categorias.map((c) => [c.nome, c.pontos.planejado, c.subcategorias.map((s) => s.nome)])).toEqual([
        ["FAR", 3, ["Sono"]],
        ["Saúde", 2, ["Saúde"]],
      ]);
    });

    it("com o tempo realizado, os pontos concluidos sao proporcionais com teto, e os minutos sao o realizado, sem teto", () => {
      // Fase 55: peso 5 em 5 h feita em 4 h (4 de 5) e peso 5 em 5 h feita em
      // 6 h (5 de 5, 360 min de 300); peso 5 em 60 min feita em 50 (4,166).
      const comTempo = [
        o("2026-10-04", FACULDADE, 5, true, "09:00-14:00", 240),
        o("2026-10-05", CONCURSOS, 5, true, "09:00-14:00", 360),
        o("2026-10-06", TRABALHO, 5, true, "09:00-10:00", 50),
      ];

      // A de terca terminou as 10:00 em ponto.
      const analise = analisar(comTempo, arvore(), de, ate, terca10h);
      const [linha] = analise.categorias;

      expect(linha?.pontos).toEqual(n(15, 13.166, 15, 87));
      expect(linha?.minutos).toEqual(n(660, 650, 660, 98));
      expect(linha?.subcategorias.map((s) => [s.nome, s.pontos.concluido, s.minutos])).toEqual([
        ["Concursos", 5, n(300, 360, 300, 120)],
        ["Faculdade", 4, n(300, 240, 300, 80)],
        ["Trabalho", 4.166, n(60, 50, 60, 83)],
      ]);
      expect(analise.total.pontos).toEqual(n(15, 13.166, 15, 87));
    });

    it("tudo concluido inteiro, com o tempo igual ou maior, da exatamente 100% em pontos", () => {
      const inteiras = [
        o("2026-10-04", SONO, 3, true, "22:30-06:30", 480),
        o("2026-10-05", SAUDE, 7, true, 90, 200),
        o("2026-10-06", FAR, 10, true),
      ];

      expect(analisar(inteiras, arvore(), de, ate, quarta).total.pontos).toEqual(n(20, 20, 20, 100));
    });
  });
});
