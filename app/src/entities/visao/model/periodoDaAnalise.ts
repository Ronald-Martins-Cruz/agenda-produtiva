import { PERIODO_MAXIMO_DIAS } from "@/shared/config/constantes";
import {
  comparar,
  diasEntre,
  ehDataCivil,
  partesDe,
  type DataCivil,
} from "@/shared/lib/data-civil";

import { ehDataExibivel } from "./limites";
import {
  deslocar,
  deslocarMeses,
  periodoDaVisao,
  periodoDoAno,
  periodoDoMes,
  type Periodo,
} from "./periodo";
import { dataDosSegmentos } from "./rota";

/** Os períodos da Análise que partem de uma data de referência, como a agenda. */
export const TIPOS_COM_REFERENCIA = ["semana", "mes", "ano"] as const;

export type TipoComReferencia = (typeof TIPOS_COM_REFERENCIA)[number];

/** Os períodos da Análise, na ordem do seletor do cabeçalho. */
export const TIPOS_DE_PERIODO = [...TIPOS_COM_REFERENCIA, "personalizado"] as const;

export type TipoDePeriodo = (typeof TIPOS_DE_PERIODO)[number];

/**
 * O período da Análise que a URL diz (decisões da montagem da v2, "As URLs"):
 * a semana, o mês ou o ano de uma data de referência, ou um período
 * personalizado de `de` a `ate` (os dois inclusos).
 */
export type PeriodoAnalise =
  | { tipo: TipoComReferencia; data: DataCivil }
  | { tipo: "personalizado"; de: DataCivil; ate: DataCivil };

export const CAMINHO_ANALISE = "/analise";

const PERSONALIZADO = "personalizado";
const SEGMENTOS_DA_DATA = 3;
const MESES_NO_ANO = 12;

/**
 * `/analise/semana/2026/10/6` (sem zeros à esquerda, como a agenda),
 * `/analise/mes/...`, `/analise/ano/...` ou
 * `/analise/personalizado/2026-10-01/2026-10-06`.
 */
export function caminhoDaAnalise(periodo: PeriodoAnalise): string {
  if (periodo.tipo === PERSONALIZADO) {
    return `${CAMINHO_ANALISE}/${PERSONALIZADO}/${periodo.de}/${periodo.ate}`;
  }
  const { ano, mes, dia } = partesDe(periodo.data);
  return `${CAMINHO_ANALISE}/${periodo.tipo}/${ano}/${mes}/${dia}`;
}

/** O período de quem entra na Análise sem um: a semana de hoje. */
export function semanaDaAnalise(hoje: DataCivil): PeriodoAnalise {
  return { tipo: "semana", data: hoje };
}

/**
 * A Análise que a gaveta abre a partir da agenda: do Dia e da Semana, a
 * semana daquele dia (escopo v3 §8; o Mês saiu da agenda).
 */
export function analiseDaAgenda(data: DataCivil): PeriodoAnalise {
  return { tipo: "semana", data };
}

/**
 * Os dias que o período cobre (os dois inclusos), o `de` e o `ate` das
 * consultas (design §4.2): a Semana como na agenda, de domingo a sábado; o
 * Mês do dia 1 ao último; o Ano de 01/01 a 31/12; o Personalizado como está.
 */
export function intervaloDaAnalise(periodo: PeriodoAnalise): Periodo {
  switch (periodo.tipo) {
    case "semana":
      return periodoDaVisao(periodo.tipo, periodo.data);
    case "mes":
      return periodoDoMes(periodo.data);
    case "ano":
      return periodoDoAno(periodo.data);
    case "personalizado":
      return { inicio: periodo.de, fim: periodo.ate };
  }
}

/**
 * A data depois de `passos` cliques em ‹ (−1) ou › (+1): uma semana, um mês
 * ou um ano. O dia se mantém (ou vira o último, se o mês for curto).
 */
export function deslocarAnalise(
  tipo: TipoComReferencia,
  data: DataCivil,
  passos: number,
): DataCivil {
  switch (tipo) {
    case "semana":
      return deslocar(tipo, data, passos);
    case "mes":
      return deslocarMeses(data, passos);
    case "ano":
      return deslocarMeses(data, passos * MESES_NO_ANO);
  }
}

/**
 * O período de outro tipo, a partir do que está na tela: a Semana, o Mês e o
 * Ano guardam a data de referência (a do Personalizado é o começo dele); o
 * Personalizado começa com os dias do período de agora.
 */
export function trocarTipoDaAnalise(
  periodo: PeriodoAnalise,
  tipo: TipoDePeriodo,
): PeriodoAnalise {
  if (tipo === PERSONALIZADO) {
    const { inicio, fim } = intervaloDaAnalise(periodo);
    return { tipo, de: inicio, ate: fim };
  }
  return {
    tipo,
    data: periodo.tipo === PERSONALIZADO ? periodo.de : periodo.data,
  };
}

function ehTipoComReferencia(
  texto: string | undefined,
): texto is TipoComReferencia {
  return TIPOS_COM_REFERENCIA.some((tipo) => tipo === texto);
}

/** O texto é um dos tipos de período da Análise. */
export function ehTipoDePeriodo(texto: string): texto is TipoDePeriodo {
  return TIPOS_DE_PERIODO.some((tipo) => tipo === texto);
}

/**
 * O personalizado vale com as regras da calculadora (design §4.3): duas
 * datas que existem, dentro do intervalo exibível, `de` até `ate` e no
 * máximo `PERIODO_MAXIMO_DIAS` entre elas.
 */
function personalizadoDe(segmentos: string[]): PeriodoAnalise | null {
  const [de, ate, ...sobra] = segmentos;
  if (
    de === undefined ||
    ate === undefined ||
    sobra.length > 0 ||
    !ehDataCivil(de) ||
    !ehDataCivil(ate)
  ) {
    return null;
  }
  const vale =
    ehDataExibivel(de) &&
    ehDataExibivel(ate) &&
    comparar(de, ate) <= 0 &&
    diasEntre(de, ate) <= PERIODO_MAXIMO_DIAS;
  return vale ? { tipo: PERSONALIZADO, de, ate } : null;
}

/**
 * O período do que vem depois de `/analise/` ("semana/2026/10/6"), ou `null`
 * se não é um período que vale: tipo desconhecido, segmentos a mais ou a
 * menos, data que não existe ou cuja tela sairia do intervalo
 * (`dataDosSegmentos`), ou um personalizado fora das regras.
 */
export function periodoDosSegmentos(resto: string): PeriodoAnalise | null {
  const [tipo, ...demais] = resto.split("/").filter((parte) => parte !== "");
  if (tipo === PERSONALIZADO) {
    return personalizadoDe(demais);
  }
  if (!ehTipoComReferencia(tipo) || demais.length !== SEGMENTOS_DA_DATA) {
    return null;
  }
  const [ano, mes, dia] = demais;
  const data = dataDosSegmentos({ ano, mes, dia });
  return data === null ? null : { tipo, data };
}
