import {
  Repeticao,
  type MensalRepeticao,
  type TerminoRepeticao,
} from "@/entities/tarefa";
import {
  DATA_MAXIMA,
  diasEntre,
  somarDias,
  type DataCivil,
} from "@/shared/lib/data-civil";

import { ordinalNaData } from "./atalhos";

const DIAS_NA_SEMANA = 7;

/** O resto de `valor` por `divisor`, sempre de 0 a `divisor` − 1. */
function modulo(valor: number, divisor: number): number {
  return ((valor % divisor) + divisor) % divisor;
}

/**
 * O `em` andado `dias`. Ele nunca fica antes da data nova (o `em` não vem
 * antes da ocorrência), mas pode passar do fim das datas suportadas; aí fica
 * no fim, e quem recusa salvar é a API.
 */
function terminoAndado(termino: TerminoRepeticao, dias: number): TerminoRepeticao {
  if (termino.tipo !== "em") {
    return termino;
  }
  const cabe = dias <= diasEntre(termino.data, DATA_MAXIMA);
  return { tipo: "em", data: cabe ? somarDias(termino.data, dias) : DATA_MAXIMA };
}

function mensalAndada(
  mensal: MensalRepeticao | null,
  data: DataCivil,
): MensalRepeticao | null {
  return mensal?.tipo === "diaDaSemana"
    ? { tipo: "diaDaSemana", ordinal: ordinalNaData(mensal.ordinal === -1, data) }
    : mensal;
}

/**
 * A regra da série andada da ocorrência `original` até a `data`, como a API a
 * anda quando "Esta e as seguintes" ou "Todas" mudam a data sem mandar a
 * `repeticao` (o `deslocar` do handoff 18, com d = `data` − `original`):
 * - na semanal, cada dia da semana anda d dias;
 * - na mensal ordinal, o ordinal sai da data nova ("na última" continua "na
 *   última" se a data nova também é a última; a quinta ocorrência vira "na
 *   última");
 * - na mensal no dia do mês e na anual, a regra não muda: o dia e o mês vêm da
 *   data nova, que é de onde o texto parte;
 * - o "Termina em" anda d dias, e o "após N" e o "nunca" ficam.
 * O intervalo fica, e a contagem do "a cada N" passa a partir da data nova.
 */
export function regraAndada(
  repeticao: Repeticao,
  original: DataCivil,
  data: DataCivil,
): Repeticao {
  const dias = diasEntre(original, data);
  return new Repeticao(
    repeticao.frequencia,
    repeticao.intervalo,
    repeticao.diasSemana
      .map((dia) => modulo(dia + dias, DIAS_NA_SEMANA))
      .sort((a, b) => a - b),
    mensalAndada(repeticao.mensal, data),
    terminoAndado(repeticao.termino, dias),
  );
}
