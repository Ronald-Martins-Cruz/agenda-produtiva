import { describe, expect, it } from "vitest";
import { analisar } from "../../../src/modulos/analise/Analise.js";
import { CargaDoDia, cargaDosDias } from "../../../src/modulos/analise/Carga.js";
import { type Agora } from "../../../src/modulos/produtividade/Produtividade.js";
import {
  APARENCIA,
  arvore,
  CONCURSOS,
  d,
  FACULDADE,
  o,
  SAUDE,
  SONO,
  TRABALHO,
} from "./arvoreDeExemplo.js";

// Escopo v2.1 2: a semana de dom 04 a sab 10/10/2026, o agora e terca, 06/10,
// as 10:00. As ocorrencias ja montadas pelo percurso da Analise (so as do
// periodo, as excluidas fora, a movida na data nova), fora de ordem e de
// qualquer estado. O planejado nao depende do agora.
const de = d("2026-10-04");
const ate = d("2026-10-10");
const agora: Agora = { hoje: d("2026-10-06"), hora: "10:00" };

const semana = [
  o("2026-10-08", TRABALHO, 4, false, "09:00-11:30"),
  o("2026-10-04", FACULDADE, 2, true),
  o("2026-10-06", CONCURSOS, 5, false),
  o("2026-10-06", SAUDE, 3, true, "07:00-07:45"),
  o("2026-10-06", APARENCIA, 1, false, "18:00-18:30"),
  o("2026-10-08", SONO, 2, false),
];

describe("Carga", () => {
  describe("cargaDosDias", () => {
    it("soma, dia a dia, os pesos de todas, as duracoes das com hora e as de dia inteiro, em ordem de data", () => {
      const dias = cargaDosDias(semana);

      expect(dias[0]).toBeInstanceOf(CargaDoDia);
      // Os dias sem nada (05, 07, 09 e 10/10) nao vem.
      expect(dias).toEqual([
        { data: "2026-10-04", pontos: 2, minutos: 0, diaInteiro: 1 },
        { data: "2026-10-06", pontos: 9, minutos: 75, diaInteiro: 1 },
        { data: "2026-10-08", pontos: 6, minutos: 150, diaInteiro: 1 },
      ]);
    });

    it("soma do mesmo jeito as concluidas e as pendentes", () => {
      const trocadas = semana.map((ocorrencia) => ({ ...ocorrencia, concluida: !ocorrencia.concluida }));

      expect(cargaDosDias(trocadas)).toEqual(cargaDosDias(semana));
    });

    it("poe a tarefa que atravessa a meia-noite inteira no dia do inicio", () => {
      const noites = [
        o("2026-10-10", SONO, 5, false, "23:00-07:00"),
        o("2026-10-09", SONO, 2, true, "22:30-00:00"),
      ];

      expect(cargaDosDias(noites)).toEqual([
        { data: "2026-10-09", pontos: 2, minutos: 90, diaInteiro: 0 },
        { data: "2026-10-10", pontos: 5, minutos: 480, diaInteiro: 0 },
      ]);
    });

    it("os dias somam o planejado da Analise do mesmo periodo", () => {
      const ocorrencias = [...semana, o("2026-10-10", SONO, 5, false, "23:00-07:00")];
      const { total } = analisar(ocorrencias, arvore(), de, ate, agora);

      const dias = cargaDosDias(ocorrencias);

      expect({
        pontos: dias.reduce((soma, dia) => soma + dia.pontos, 0),
        minutos: dias.reduce((soma, dia) => soma + dia.minutos, 0),
        diaInteiro: dias.reduce((soma, dia) => soma + dia.diaInteiro, 0),
      }).toEqual({
        pontos: total.pontos.planejado,
        minutos: total.minutos.planejado,
        diaInteiro: total.diaInteiro,
      });
      expect(total.pontos.planejado).toBe(22);
    });

    it("a de dia inteiro com duracao entra nos minutos do dia dela, e o dia inteiro conta so a sem duracao", () => {
      // Fase 53: 2 h de Concursos e 45 min de Sono na terca, sem hora.
      const comDuracao = [
        o("2026-10-06", CONCURSOS, 5, false, 120),
        o("2026-10-06", SONO, 2, true, 45),
        o("2026-10-06", SAUDE, 3, false),
        o("2026-10-06", TRABALHO, 1, false, "09:00-09:30"),
      ];

      expect(cargaDosDias(comDuracao)).toEqual([
        { data: "2026-10-06", pontos: 11, minutos: 195, diaInteiro: 1 },
      ]);
    });

    it("os dias somam o planejado da Analise com as de dia inteiro com duracao", () => {
      const ocorrencias = [...semana, o("2026-10-07", CONCURSOS, 4, true, 150)];
      const { total } = analisar(ocorrencias, arvore(), de, ate, agora);

      const dias = cargaDosDias(ocorrencias);

      expect({
        pontos: dias.reduce((soma, dia) => soma + dia.pontos, 0),
        minutos: dias.reduce((soma, dia) => soma + dia.minutos, 0),
        diaInteiro: dias.reduce((soma, dia) => soma + dia.diaInteiro, 0),
      }).toEqual({
        pontos: total.pontos.planejado,
        minutos: total.minutos.planejado,
        diaInteiro: total.diaInteiro,
      });
      expect(total.minutos.planejado).toBe(375);
      expect(total.diaInteiro).toBe(3);
    });

    it("sem ocorrencias, nao traz nenhum dia", () => {
      expect(cargaDosDias([])).toEqual([]);
    });

    it("soma pesos decimais e altos sem drift de ponto flutuante", () => {
      const decimais = [
        o("2026-10-06", SAUDE, 0.1, false),
        o("2026-10-06", TRABALHO, 0.2, true),
        o("2026-10-07", CONCURSOS, 1000.25, false),
      ];

      expect(cargaDosDias(decimais)).toEqual([
        { data: "2026-10-06", pontos: 0.3, minutos: 0, diaInteiro: 2 },
        { data: "2026-10-07", pontos: 1000.25, minutos: 0, diaInteiro: 1 },
      ]);
    });
  });
});
