import { Repeticao, type MensalRepeticao } from "@/entities/tarefa";
import {
  diaDaSemana,
  partesDe,
  ultimoDoMes,
  type DataCivil,
} from "@/shared/lib/data-civil";

import { mesmaRepeticao } from "./comparacao";

/**
 * Os atalhos do seletor de repetição (design §3), na ordem em que aparecem.
 * `mensal` é "na primeira terça-feira" (o ordinal da data no mês, de 1 a 4)
 * e `mensalUltima` é "na última"; os dois existem juntos quando a data é a
 * quarta e também a última do mês.
 */
export type TipoAtalho =
  | "diaria"
  | "semanal"
  | "mensal"
  | "mensalUltima"
  | "anual"
  | "diasUteis";

export type Atalho = { tipo: TipoAtalho; repeticao: Repeticao };

const TIPOS: readonly TipoAtalho[] = [
  "diaria",
  "semanal",
  "mensal",
  "mensalUltima",
  "anual",
  "diasUteis",
];

const DIAS_NA_SEMANA = 7;
/** Segunda (1) a sexta (5), com 0 = domingo. */
const DIAS_UTEIS: readonly number[] = [1, 2, 3, 4, 5];
const ORDINAIS = [1, 2, 3, 4] as const;
const NUNCA = { tipo: "nunca" } as const;

/** A posição do dia da semana da data no mês: 1 (primeira) a 5 (quinta). */
export function posicaoNoMes(data: DataCivil): number {
  return Math.ceil(partesDe(data).dia / DIAS_NA_SEMANA);
}

/** A data é a última do seu dia da semana no mês (a última terça etc.). */
export function ehUltimaNoMes(data: DataCivil): boolean {
  return partesDe(data).dia + DIAS_NA_SEMANA > partesDe(ultimoDoMes(data)).dia;
}

/** O ordinal da data no mês (1 a 4), ou `null` na quinta ocorrência do dia da semana. */
export function ordinalNoMes(
  data: DataCivil,
): Exclude<Extract<MensalRepeticao, { tipo: "diaDaSemana" }>["ordinal"], -1> | null {
  return ORDINAIS[posicaoNoMes(data) - 1] ?? null;
}

function regra(
  frequencia: Repeticao["frequencia"],
  diasSemana: readonly number[] = [],
  mensal: MensalRepeticao | null = null,
): Repeticao {
  return new Repeticao(frequencia, 1, diasSemana, mensal, NUNCA);
}

/** A regra do atalho `tipo` na `data`, ou `null` se o atalho não cabe nela. */
function regraDoAtalho(tipo: TipoAtalho, data: DataCivil): Repeticao | null {
  switch (tipo) {
    case "diaria":
      return regra("diaria");
    case "semanal":
      return regra("semanal", [diaDaSemana(data)]);
    case "mensal": {
      const ordinal = ordinalNoMes(data);
      return ordinal === null
        ? null
        : regra("mensal", [], { tipo: "diaDaSemana", ordinal });
    }
    case "mensalUltima":
      return ehUltimaNoMes(data)
        ? regra("mensal", [], { tipo: "diaDaSemana", ordinal: -1 })
        : null;
    case "anual":
      return regra("anual");
    case "diasUteis":
      return regra("semanal", DIAS_UTEIS);
  }
}

/**
 * Os atalhos para a `data` (design §3). Para terça, 06/10/2026: diária,
 * "cada terça-feira", "na primeira terça-feira", "6 de outubro" e os dias
 * úteis. "Na última" só aparece quando a data cai na última semana do mês, e
 * a quinta ocorrência de um dia da semana só tem "na última".
 */
export function atalhosDaData(data: DataCivil): Atalho[] {
  return TIPOS.flatMap((tipo) => {
    const repeticao = regraDoAtalho(tipo, data);
    return repeticao === null ? [] : [{ tipo, repeticao }];
  });
}

/** O atalho da `data` que é a `repeticao`, ou `null` se ela não é atalho. */
export function atalhoDa(
  repeticao: Repeticao | null,
  data: DataCivil,
): Atalho | null {
  return (
    atalhosDaData(data).find((atalho) =>
      mesmaRepeticao(atalho.repeticao, repeticao),
    ) ?? null
  );
}

/**
 * O ordinal da mensal no dia da semana que acompanha a `data`: "na última"
 * continua "na última" enquanto a data é a última do mês (`continuaUltima`);
 * senão, é o ordinal da data, e a quinta ocorrência do dia da semana (que não
 * tem ordinal) vira "na última". É o que a API faz ao andar a regra (handoff 18).
 */
export function ordinalNaData(
  continuaUltima: boolean,
  data: DataCivil,
): Extract<MensalRepeticao, { tipo: "diaDaSemana" }>["ordinal"] {
  return continuaUltima && ehUltimaNoMes(data) ? -1 : (ordinalNoMes(data) ?? -1);
}

/**
 * A regra do atalho `tipo` na `data`, sempre: o atalho escolhido acompanha a
 * data ("cada terça" vira "cada quinta"). O mensal "na primeira" vira "na
 * última" na quinta ocorrência do dia da semana (que não tem ordinal), e "na
 * última" vira o ordinal quando a data não é a última do mês.
 */
export function regraDoAtalhoNaData(tipo: TipoAtalho, data: DataCivil): Repeticao {
  if (tipo !== "mensal" && tipo !== "mensalUltima") {
    return regraDoAtalho(tipo, data) ?? regra("diaria");
  }
  const ordinal = ordinalNaData(tipo === "mensalUltima", data);
  return regra("mensal", [], { tipo: "diaDaSemana", ordinal });
}
