import { describe, expect, it } from "vitest";
import { type DataCivil, dataCivil } from "../../../src/modulos/data-civil/DataCivil.js";
import { deRrule, paraRrule } from "../../../src/modulos/repeticao/Rrule.js";
import { type Repeticao } from "../../../src/modulos/repeticao/ValidadorRepeticao.js";

const d = (texto: string): DataCivil => dataCivil(texto);
const nunca = { tipo: "nunca" } as const;

// Os exemplos do motor (design 3), com a data de inicio e o texto canonico.
const exemplos: [string, Repeticao, DataCivil, string][] = [
  [
    "diariamente",
    { frequencia: "diaria", intervalo: 1, termino: nunca },
    d("2026-10-06"),
    "FREQ=DAILY;INTERVAL=1;WKST=SU",
  ],
  [
    "semanal: cada terca-feira",
    { frequencia: "semanal", intervalo: 1, diasSemana: [2], termino: nunca },
    d("2026-10-06"),
    "FREQ=WEEKLY;INTERVAL=1;BYDAY=TU;WKST=SU",
  ],
  [
    "mensal na primeira terca-feira",
    {
      frequencia: "mensal",
      intervalo: 1,
      mensal: { tipo: "diaDaSemana", ordinal: 1 },
      termino: nunca,
    },
    d("2026-10-06"),
    "FREQ=MONTHLY;INTERVAL=1;BYDAY=1TU;WKST=SU",
  ],
  [
    "mensal na ultima terca-feira",
    {
      frequencia: "mensal",
      intervalo: 1,
      mensal: { tipo: "diaDaSemana", ordinal: -1 },
      termino: nunca,
    },
    d("2026-10-27"),
    "FREQ=MONTHLY;INTERVAL=1;BYDAY=-1TU;WKST=SU",
  ],
  [
    "mensal no dia 6",
    { frequencia: "mensal", intervalo: 1, mensal: { tipo: "diaDoMes" }, termino: nunca },
    d("2026-10-06"),
    "FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=6;WKST=SU",
  ],
  [
    "anual em 6 de outubro",
    { frequencia: "anual", intervalo: 1, termino: nunca },
    d("2026-10-06"),
    "FREQ=YEARLY;INTERVAL=1;WKST=SU",
  ],
  [
    "todos os dias uteis",
    { frequencia: "semanal", intervalo: 1, diasSemana: [1, 2, 3, 4, 5], termino: nunca },
    d("2026-10-06"),
    "FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,TU,WE,TH,FR;WKST=SU",
  ],
  [
    "mensal no dia 31",
    { frequencia: "mensal", intervalo: 1, mensal: { tipo: "diaDoMes" }, termino: nunca },
    d("2026-01-31"),
    "FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=31;WKST=SU",
  ],
  [
    "anual em 29/02 ate 2032",
    { frequencia: "anual", intervalo: 1, termino: { tipo: "em", data: d("2032-12-31") } },
    d("2024-02-29"),
    "FREQ=YEARLY;INTERVAL=1;UNTIL=20321231;WKST=SU",
  ],
  [
    "ultima sexta-feira",
    {
      frequencia: "mensal",
      intervalo: 1,
      mensal: { tipo: "diaDaSemana", ordinal: -1 },
      termino: nunca,
    },
    d("2026-10-30"),
    "FREQ=MONTHLY;INTERVAL=1;BYDAY=-1FR;WKST=SU",
  ],
  [
    "a cada 2 semanas as segundas e quartas",
    { frequencia: "semanal", intervalo: 2, diasSemana: [1, 3], termino: nunca },
    d("2026-10-07"),
    "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE;WKST=SU",
  ],
  [
    "terca, 5 vezes",
    {
      frequencia: "semanal",
      intervalo: 1,
      diasSemana: [2],
      termino: { tipo: "apos", ocorrencias: 5 },
    },
    d("2026-10-06"),
    "FREQ=WEEKLY;INTERVAL=1;BYDAY=TU;COUNT=5;WKST=SU",
  ],
  [
    "terca, ate 27/10",
    {
      frequencia: "semanal",
      intervalo: 1,
      diasSemana: [2],
      termino: { tipo: "em", data: d("2026-10-27") },
    },
    d("2026-10-06"),
    "FREQ=WEEKLY;INTERVAL=1;BYDAY=TU;UNTIL=20261027;WKST=SU",
  ],
  [
    "domingo e sabado a cada 3 semanas, 999 vezes",
    {
      frequencia: "semanal",
      intervalo: 3,
      diasSemana: [0, 6],
      termino: { tipo: "apos", ocorrencias: 999 },
    },
    d("2026-10-10"),
    "FREQ=WEEKLY;INTERVAL=3;BYDAY=SU,SA;COUNT=999;WKST=SU",
  ],
  [
    "a cada 99 meses, na quarta quarta-feira",
    {
      frequencia: "mensal",
      intervalo: 99,
      mensal: { tipo: "diaDaSemana", ordinal: 4 },
      termino: nunca,
    },
    d("2026-10-28"),
    "FREQ=MONTHLY;INTERVAL=99;BYDAY=4WE;WKST=SU",
  ],
];

describe("Rrule", () => {
  describe("paraRrule", () => {
    it.each(exemplos)("%s", (_nome, repeticao, inicio, texto) => {
      expect(paraRrule(repeticao, inicio)).toBe(texto);
    });

    it("escreve os dias da semana em ordem, de domingo a sabado", () => {
      const repeticao: Repeticao = {
        frequencia: "semanal",
        intervalo: 1,
        diasSemana: [5, 0, 3],
        termino: nunca,
      };
      expect(paraRrule(repeticao, d("2026-10-07"))).toBe(
        "FREQ=WEEKLY;INTERVAL=1;BYDAY=SU,WE,FR;WKST=SU",
      );
    });
  });

  describe("deRrule", () => {
    it.each(exemplos)("ida e volta sem perda: %s", (_nome, repeticao, inicio, texto) => {
      expect(deRrule(texto)).toEqual(repeticao);
      expect(deRrule(paraRrule(repeticao, inicio))).toEqual(repeticao);
      expect(paraRrule(deRrule(texto), inicio)).toBe(texto);
    });

    it("aceita as partes em outra ordem e INTERVAL omitido (vale 1)", () => {
      expect(deRrule("WKST=SU;BYDAY=FR,MO;FREQ=WEEKLY")).toEqual({
        frequencia: "semanal",
        intervalo: 1,
        diasSemana: [1, 5],
        termino: nunca,
      });
    });

    it.each([
      ["vazio", ""],
      ["prefixo RRULE:", "RRULE:FREQ=DAILY;INTERVAL=1;WKST=SU"],
      ["minusculas", "freq=daily;interval=1;wkst=su"],
      ["parte sem valor", "FREQ=DAILY;INTERVAL=;WKST=SU"],
      ["parte repetida", "FREQ=DAILY;INTERVAL=1;INTERVAL=2;WKST=SU"],
      ["parte fora do subconjunto", "FREQ=YEARLY;INTERVAL=1;BYMONTH=10;WKST=SU"],
      ["frequencia horaria", "FREQ=HOURLY;INTERVAL=1;WKST=SU"],
      ["sem FREQ", "INTERVAL=1;WKST=SU"],
      ["sem WKST", "FREQ=DAILY;INTERVAL=1"],
      ["WKST na segunda", "FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;WKST=MO"],
      ["INTERVAL zero", "FREQ=DAILY;INTERVAL=0;WKST=SU"],
      ["INTERVAL acima de 99", "FREQ=DAILY;INTERVAL=100;WKST=SU"],
      ["semanal sem BYDAY", "FREQ=WEEKLY;INTERVAL=1;WKST=SU"],
      ["semanal com ordinal", "FREQ=WEEKLY;INTERVAL=1;BYDAY=1TU;WKST=SU"],
      ["semanal com dia repetido", "FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,MO;WKST=SU"],
      ["semanal com dia desconhecido", "FREQ=WEEKLY;INTERVAL=1;BYDAY=XX;WKST=SU"],
      ["semanal com BYMONTHDAY", "FREQ=WEEKLY;INTERVAL=1;BYDAY=MO;BYMONTHDAY=6;WKST=SU"],
      ["mensal sem dia", "FREQ=MONTHLY;INTERVAL=1;WKST=SU"],
      ["mensal com os dois", "FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=6;BYDAY=1TU;WKST=SU"],
      ["mensal sem ordinal", "FREQ=MONTHLY;INTERVAL=1;BYDAY=TU;WKST=SU"],
      ["mensal com ordinal 5", "FREQ=MONTHLY;INTERVAL=1;BYDAY=5TU;WKST=SU"],
      ["mensal com ordinal -2", "FREQ=MONTHLY;INTERVAL=1;BYDAY=-2TU;WKST=SU"],
      ["mensal com dois dias", "FREQ=MONTHLY;INTERVAL=1;BYDAY=1TU,3TU;WKST=SU"],
      ["mensal no dia 32", "FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=32;WKST=SU"],
      ["mensal no dia -1", "FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=-1;WKST=SU"],
      ["diaria com BYDAY", "FREQ=DAILY;INTERVAL=1;BYDAY=MO;WKST=SU"],
      ["anual com BYMONTHDAY", "FREQ=YEARLY;INTERVAL=1;BYMONTHDAY=6;WKST=SU"],
      ["COUNT e UNTIL juntos", "FREQ=DAILY;INTERVAL=1;COUNT=5;UNTIL=20261231;WKST=SU"],
      ["COUNT zero", "FREQ=DAILY;INTERVAL=1;COUNT=0;WKST=SU"],
      ["COUNT acima de 999", "FREQ=DAILY;INTERVAL=1;COUNT=1000;WKST=SU"],
      ["UNTIL com hora", "FREQ=DAILY;INTERVAL=1;UNTIL=20261231T235959Z;WKST=SU"],
      ["UNTIL inexistente", "FREQ=DAILY;INTERVAL=1;UNTIL=20260230;WKST=SU"],
    ])("recusa texto fora do subconjunto: %s", (_nome, texto) => {
      expect(() => deRrule(texto)).toThrow(RangeError);
      expect(() => deRrule(texto)).toThrow(/^RRULE fora do subconjunto/);
    });
  });
});
