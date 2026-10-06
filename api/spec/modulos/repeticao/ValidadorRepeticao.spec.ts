import { describe, expect, it } from "vitest";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import { ValidadorRepeticao } from "../../../src/modulos/repeticao/ValidadorRepeticao.js";

const nunca = { tipo: "nunca" };

describe("ValidadorRepeticao", () => {
  const validador = new ValidadorRepeticao();

  describe("validar", () => {
    it.each([
      ["diaria", { frequencia: "diaria", intervalo: 1, termino: nunca }],
      [
        "semanal nos dias uteis",
        { frequencia: "semanal", intervalo: 1, diasSemana: [1, 2, 3, 4, 5], termino: nunca },
      ],
      [
        "mensal no dia do mes",
        { frequencia: "mensal", intervalo: 2, mensal: { tipo: "diaDoMes" }, termino: nunca },
      ],
      [
        "mensal na ultima",
        {
          frequencia: "mensal",
          intervalo: 1,
          mensal: { tipo: "diaDaSemana", ordinal: -1 },
          termino: nunca,
        },
      ],
      ["anual com intervalo maximo", { frequencia: "anual", intervalo: 99, termino: nunca }],
      [
        "termino em data",
        { frequencia: "diaria", intervalo: 1, termino: { tipo: "em", data: "2026-12-31" } },
      ],
      [
        "termino apos 1",
        { frequencia: "diaria", intervalo: 1, termino: { tipo: "apos", ocorrencias: 1 } },
      ],
      [
        "termino apos 999",
        { frequencia: "diaria", intervalo: 1, termino: { tipo: "apos", ocorrencias: 999 } },
      ],
    ])("aceita %s e devolve a mesma repeticao", (_nome, entrada) => {
      expect(validador.validar(entrada)).toEqual(entrada);
    });

    it.each([
      ["sem objeto", "diaria", "repeticao deve ser um objeto"],
      [
        "frequencia desconhecida",
        { frequencia: "horaria", intervalo: 1, termino: nunca },
        "frequencia deve ser diaria, semanal, mensal ou anual",
      ],
      [
        "intervalo zero",
        { frequencia: "diaria", intervalo: 0, termino: nunca },
        "intervalo deve ser de 1 a 99",
      ],
      [
        "intervalo acima do maximo",
        { frequencia: "diaria", intervalo: 100, termino: nunca },
        "intervalo deve ser de 1 a 99",
      ],
      [
        "intervalo fracionario",
        { frequencia: "diaria", intervalo: 1.5, termino: nunca },
        "intervalo deve ser um numero inteiro",
      ],
      [
        "semanal sem dias",
        { frequencia: "semanal", intervalo: 1, termino: nunca },
        "diasSemana deve ser uma lista",
      ],
      [
        "semanal com lista vazia",
        { frequencia: "semanal", intervalo: 1, diasSemana: [], termino: nunca },
        "diasSemana nao pode ser vazio",
      ],
      [
        "semanal com dia repetido",
        { frequencia: "semanal", intervalo: 1, diasSemana: [1, 3, 1], termino: nunca },
        "diasSemana nao pode repetir dias",
      ],
      [
        "semanal com dia 7",
        { frequencia: "semanal", intervalo: 1, diasSemana: [7], termino: nunca },
        "cada dia da semana deve ser um inteiro de 0 a 6",
      ],
      [
        "diasSemana fora da semanal",
        { frequencia: "diaria", intervalo: 1, diasSemana: [1], termino: nunca },
        "campo nao permitido nesta frequencia",
      ],
      [
        "mensal sem o tipo",
        { frequencia: "mensal", intervalo: 1, termino: nunca },
        "mensal deve ser diaDoMes ou diaDaSemana",
      ],
      [
        "mensal fora da mensal",
        { frequencia: "anual", intervalo: 1, mensal: { tipo: "diaDoMes" }, termino: nunca },
        "campo nao permitido nesta frequencia",
      ],
      [
        "ordinal 5",
        {
          frequencia: "mensal",
          intervalo: 1,
          mensal: { tipo: "diaDaSemana", ordinal: 5 },
          termino: nunca,
        },
        "ordinal deve ser 1, 2, 3, 4 ou -1",
      ],
      [
        "ordinal 0",
        {
          frequencia: "mensal",
          intervalo: 1,
          mensal: { tipo: "diaDaSemana", ordinal: 0 },
          termino: nunca,
        },
        "ordinal deve ser 1, 2, 3, 4 ou -1",
      ],
      [
        "sem termino",
        { frequencia: "diaria", intervalo: 1 },
        "termino deve ser nunca, em ou apos",
      ],
      [
        "apos 0",
        { frequencia: "diaria", intervalo: 1, termino: { tipo: "apos", ocorrencias: 0 } },
        "ocorrencias deve ser um inteiro de 1 a 999",
      ],
      [
        "apos 1000",
        { frequencia: "diaria", intervalo: 1, termino: { tipo: "apos", ocorrencias: 1000 } },
        "ocorrencias deve ser um inteiro de 1 a 999",
      ],
      [
        "em data inexistente",
        { frequencia: "diaria", intervalo: 1, termino: { tipo: "em", data: "2026-02-30" } },
        "data do termino deve ser uma data AAAA-MM-DD valida",
      ],
      [
        "em data em outro formato",
        { frequencia: "diaria", intervalo: 1, termino: { tipo: "em", data: "31/12/2026" } },
        "data do termino deve ser uma data AAAA-MM-DD valida",
      ],
    ])("recusa %s", (_nome, entrada, mensagem) => {
      expect(() => validador.validar(entrada)).toThrow(EntradaInvalidaException);
      expect(() => validador.validar(entrada)).toThrow(mensagem);
    });
  });
});
