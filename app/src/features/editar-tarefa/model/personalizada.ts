import {
  Repeticao,
  type FrequenciaRepeticao,
  type MensalRepeticao,
  type TerminoRepeticao,
} from "@/entities/tarefa";
import {
  INTERVALO_REPETICAO_MAXIMO,
  OCORRENCIAS_MAXIMAS,
} from "@/shared/config/constantes";
import {
  comparar,
  diaDaSemana,
  ehDataCivil,
  type DataCivil,
} from "@/shared/lib/data-civil";

import { ehUltimaNoMes, ordinalNoMes } from "./atalhos";

/** No mês: "no dia 6", "na primeira terça-feira" (o ordinal da data) ou "na última". */
export type OpcaoMensal = "diaDoMes" | "ordinal" | "ultima";
export type TipoTermino = TerminoRepeticao["tipo"];

/**
 * Os campos do diálogo "Repetição personalizada" (design §3), como estão na
 * tela: os números são o texto dos campos, que pode estar vazio ou fora dos
 * limites enquanto o usuário digita. `diasSemana` só vale na semanal,
 * `mensal` só na mensal, `dataTermino` só com "em" e `ocorrencias` só com
 * "após"; os outros ficam guardados para quando o usuário voltar a eles.
 */
export type Personalizada = {
  intervalo: string;
  frequencia: FrequenciaRepeticao;
  diasSemana: readonly number[];
  mensal: OpcaoMensal;
  termino: TipoTermino;
  dataTermino: string;
  ocorrencias: string;
};

const SO_DIGITOS = /^\d{1,4}$/;

/** As opções do mês que cabem na `data`, na ordem do Google. */
export function opcoesMensais(data: DataCivil): OpcaoMensal[] {
  return [
    "diaDoMes",
    ...(ordinalNoMes(data) === null ? [] : (["ordinal"] as const)),
    ...(ehUltimaNoMes(data) ? (["ultima"] as const) : []),
  ];
}

function opcaoMensalDe(mensal: MensalRepeticao | null): OpcaoMensal {
  if (mensal?.tipo !== "diaDaSemana") {
    return "diaDoMes";
  }
  return mensal.ordinal === -1 ? "ultima" : "ordinal";
}

/**
 * O diálogo aberto sobre a `repeticao` atual na `data` do formulário. Sem
 * repetição, ele abre como o do Google: a cada 1 semana, no dia da semana
 * da data, sem término.
 */
export function personalizadaInicial(
  repeticao: Repeticao | null,
  data: DataCivil,
): Personalizada {
  const padrao: Personalizada = {
    intervalo: "1",
    frequencia: "semanal",
    diasSemana: [diaDaSemana(data)],
    mensal: "diaDoMes",
    termino: "nunca",
    dataTermino: data,
    ocorrencias: "",
  };
  if (repeticao === null) {
    return padrao;
  }
  const { termino } = repeticao;
  return {
    ...padrao,
    intervalo: String(repeticao.intervalo),
    frequencia: repeticao.frequencia,
    diasSemana:
      repeticao.diasSemana.length > 0 ? repeticao.diasSemana : padrao.diasSemana,
    mensal: opcaoMensalDe(repeticao.mensal),
    termino: termino.tipo,
    ...(termino.tipo === "em" ? { dataTermino: termino.data } : {}),
    ...(termino.tipo === "apos" ? { ocorrencias: String(termino.ocorrencias) } : {}),
  };
}

/** Os campos do diálogo estão como estavam (o usuário não mudou nada). */
export function mesmosCampos(a: Personalizada, b: Personalizada): boolean {
  const iguais = [
    a.intervalo === b.intervalo,
    a.frequencia === b.frequencia,
    a.diasSemana.join(",") === b.diasSemana.join(","),
    a.mensal === b.mensal,
    a.termino === b.termino,
    a.dataTermino === b.dataTermino,
    a.ocorrencias === b.ocorrencias,
  ];
  return iguais.every(Boolean);
}

/** O número digitado, se for um inteiro de 1 a `maximo`. */
function numeroAte(texto: string, maximo: number): number | null {
  const numero = SO_DIGITOS.test(texto) ? Number(texto) : 0;
  return numero >= 1 && numero <= maximo ? numero : null;
}

function terminoDa(
  personalizada: Personalizada,
  data: DataCivil,
): TerminoRepeticao | null {
  switch (personalizada.termino) {
    case "nunca":
      return { tipo: "nunca" };
    case "em": {
      const fim = personalizada.dataTermino;
      return ehDataCivil(fim) && comparar(fim, data) >= 0
        ? { tipo: "em", data: fim }
        : null;
    }
    case "apos": {
      const ocorrencias = numeroAte(personalizada.ocorrencias, OCORRENCIAS_MAXIMAS);
      return ocorrencias === null ? null : { tipo: "apos", ocorrencias };
    }
  }
}

function mensalDa(
  personalizada: Personalizada,
  data: DataCivil,
): MensalRepeticao | null {
  if (!opcoesMensais(data).includes(personalizada.mensal)) {
    return null;
  }
  switch (personalizada.mensal) {
    case "diaDoMes":
      return { tipo: "diaDoMes" };
    case "ordinal": {
      const ordinal = ordinalNoMes(data);
      return ordinal === null ? null : { tipo: "diaDaSemana", ordinal };
    }
    case "ultima":
      return { tipo: "diaDaSemana", ordinal: -1 };
  }
}

/**
 * A regra que o diálogo descreve na `data` do formulário, ou `null` enquanto
 * ela é inválida: o intervalo fora de 1 a `INTERVALO_REPETICAO_MAXIMO`, a
 * semanal sem nenhum dia, o término "em" antes da data ou inválido, ou "após"
 * fora de 1 a `OCORRENCIAS_MAXIMAS`.
 */
export function repeticaoDaPersonalizada(
  personalizada: Personalizada,
  data: DataCivil,
): Repeticao | null {
  const intervalo = numeroAte(personalizada.intervalo, INTERVALO_REPETICAO_MAXIMO);
  const termino = terminoDa(personalizada, data);
  if (intervalo === null || termino === null) {
    return null;
  }
  const { frequencia } = personalizada;
  if (frequencia === "semanal") {
    const dias = [...personalizada.diasSemana].sort((a, b) => a - b);
    return dias.length === 0
      ? null
      : new Repeticao(frequencia, intervalo, dias, null, termino);
  }
  if (frequencia === "mensal") {
    const mensal = mensalDa(personalizada, data);
    return mensal === null
      ? null
      : new Repeticao(frequencia, intervalo, [], mensal, termino);
  }
  return new Repeticao(frequencia, intervalo, [], null, termino);
}
