import {
  comparar,
  partesDe,
  primeiroDoMes,
  somarDias,
  somarMeses,
  ultimoDoMes,
  semanaDe,
  type DataCivil,
} from "@/shared/lib/data-civil";

import type { Visao } from "./Visao";

/** Intervalo fechado de datas civis. */
export type Periodo = { inicio: DataCivil; fim: DataCivil };

const DIAS_NA_SEMANA = 7;
const MESES_NO_ANO = 12;

/** O período que a visão mostra em torno de `data`. */
export function periodoDaVisao(visao: Visao, data: DataCivil): Periodo {
  switch (visao) {
    case "dia":
      return { inicio: data, fim: data };
    case "semana": {
      const dias = semanaDe(data);
      return { inicio: dias[0] ?? data, fim: dias[DIAS_NA_SEMANA - 1] ?? data };
    }
    case "mes":
      return { inicio: primeiroDoMes(data), fim: ultimoDoMes(data) };
  }
}

/** O ano de `data`, de 01/01 a 31/12 (o Ano da Análise). */
export function periodoDoAno(data: DataCivil): Periodo {
  const { mes } = partesDe(data);
  return {
    inicio: primeiroDoMes(somarMeses(data, 1 - mes)),
    fim: ultimoDoMes(somarMeses(data, MESES_NO_ANO - mes)),
  };
}

/**
 * A data depois de `passos` cliques em ‹ (−1) ou › (+1): um dia, uma semana
 * ou um mês. No mês o dia se mantém (ou vira o último, se o mês for curto).
 */
export function deslocar(
  visao: Visao,
  data: DataCivil,
  passos: number,
): DataCivil {
  switch (visao) {
    case "dia":
      return somarDias(data, passos);
    case "semana":
      return somarDias(data, passos * DIAS_NA_SEMANA);
    case "mes":
      return somarMeses(data, passos);
  }
}

export function contem(periodo: Periodo, data: DataCivil): boolean {
  return (
    comparar(periodo.inicio, data) <= 0 && comparar(data, periodo.fim) <= 0
  );
}
