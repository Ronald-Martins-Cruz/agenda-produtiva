import type { NumerosDaAnalise } from "@/entities/analise";
import {
  Produtividade,
  textoDoPercentual,
  textoDosPontos,
} from "@/entities/produtividade";
import type {
  TipoComReferencia,
  TipoDePeriodo,
  Visao,
} from "@/entities/visao";

import type { Unidade } from "../model";

/** O nome de cada período no seletor do cabeçalho. */
export const NOME_DO_PERIODO: Record<TipoDePeriodo, string> = {
  semana: "Semana",
  mes: "Mês",
  ano: "Ano",
  personalizado: "Personalizado",
};

/** Nome do botão ‹ em cada período. */
export const ROTULO_ANTERIOR: Record<TipoComReferencia, string> = {
  semana: "Semana anterior",
  mes: "Mês anterior",
  ano: "Ano anterior",
};

/** Nome do botão › em cada período. */
export const ROTULO_PROXIMO: Record<TipoComReferencia, string> = {
  semana: "Próxima semana",
  mes: "Próximo mês",
  ano: "Próximo ano",
};

/** "da semana", "do mês"... no detalhe de cada coluna. */
const DO_PERIODO: Record<TipoDePeriodo, string> = {
  semana: "da semana",
  mes: "do mês",
  ano: "do ano",
  personalizado: "do período",
};

/** "do dia", "da semana", "do mês": o período da agenda, na pizza da gaveta. */
const DA_VISAO: Record<Visao, string> = {
  dia: "do dia",
  semana: "da semana",
  mes: "do mês",
};

/** As colunas de números da tabela, na ordem. */
export const COLUNAS = ["planejado", "concluido", "cumprimento"] as const;

export type Coluna = (typeof COLUNAS)[number];

/** O nome curto de cada coluna, à vista ("Planejado · 4–10 out."). */
export const NOME_DA_COLUNA: Record<Coluna, string> = {
  planejado: "Planejado",
  concluido: "Concluído",
  cumprimento: "Cumprimento",
};

/**
 * O que cada coluna calcula, no hover (escopo v2 §2). Em Horas, diz também
 * que só entram as tarefas com horário, e quantas de dia inteiro ficaram de
 * fora no período.
 */
export function detalheDaColuna(
  coluna: Coluna,
  tipo: TipoDePeriodo,
  unidade: Unidade,
  diaInteiro: number,
): string {
  const base = baseDaColuna(coluna, DO_PERIODO[tipo]);
  if (unidade === "pontos") {
    return base;
  }
  const fora =
    diaInteiro > 0 ? ` (${String(diaInteiro)} de dia inteiro fora)` : "";
  return `${base} Só tarefas com horário${fora}.`;
}

/** O detalhe do planejado da gaveta, no período da agenda (só em pontos). */
export function detalheDoPlanejadoDaAgenda(visao: Visao): string {
  return baseDaColuna("planejado", DA_VISAO[visao]);
}

function baseDaColuna(coluna: Coluna, doPeriodo: string): string {
  switch (coluna) {
    case "planejado":
      return `Todas as tarefas ${doPeriodo}, inclusive as futuras.`;
    case "concluido":
      return `As tarefas concluídas ${doPeriodo}, inclusive as adiantadas.`;
    case "cumprimento":
      return "O concluído sobre o que conta: só as que já venceram e as futuras já concluídas.";
  }
}

export const MINUTOS_NA_HORA = 60;
const DIGITOS_DOS_MINUTOS = 2;

/** "12 h 30", "12 h", "45 min" e "0 min" (design §5.11). */
export function textoDaDuracao(minutos: number): string {
  const horas = Math.floor(minutos / MINUTOS_NA_HORA);
  const resto = minutos % MINUTOS_NA_HORA;
  if (horas === 0) {
    return `${String(resto)} min`;
  }
  if (resto === 0) {
    return `${String(horas)} h`;
  }
  return `${String(horas)} h ${String(resto).padStart(DIGITOS_DOS_MINUTOS, "0")}`;
}

/** Um número da tabela: os pontos como vieram, os minutos como duração. */
export function textoDoValor(valor: number, unidade: Unidade): string {
  return unidade === "pontos" ? String(valor) : textoDaDuracao(valor);
}

/** O cumprimento: "62%", ou "—" quando nada conta. */
export function textoDoCumprimento(numeros: NumerosDaAnalise): string {
  return textoDoPercentual(numeros.cumprimento);
}

const NADA_CONTA = "Nenhuma tarefa conta neste período";

/**
 * O detalhe do cumprimento, no hover: o concluído sobre o que conta. Em
 * pontos, o mesmo texto do painel ("50 de 80 pontos"), porque o cumprimento
 * é a produtividade da linha; em horas, "11 h 30 de 18 h".
 */
export function detalheDoCumprimento(
  numeros: NumerosDaAnalise,
  unidade: Unidade,
): string {
  if (numeros.cumprimento === null) {
    return NADA_CONTA;
  }
  if (unidade === "pontos") {
    return textoDosPontos(
      new Produtividade(numeros.concluido, numeros.contam, numeros.cumprimento),
    );
  }
  return `${textoDaDuracao(numeros.concluido)} de ${textoDaDuracao(numeros.contam)}`;
}
