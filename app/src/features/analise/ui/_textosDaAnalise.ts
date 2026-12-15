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
import { textoDaDuracao } from "@/shared/lib/duracao";
import { pontosComUmaCasa } from "@/shared/lib/pontos";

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

/** "do dia", "da semana": o período da agenda, na pizza da gaveta. */
const DA_VISAO: Record<Visao, string> = {
  dia: "do dia",
  semana: "da semana",
};

/** As colunas de números num período ainda em aberto, na ordem. */
const COLUNAS_EM_ABERTO = [
  "planejado",
  "contam",
  "concluido",
  "cumprimento",
] as const;

/** As colunas de números num período que já acabou (planejado e o que conta são iguais). */
const COLUNAS_ENCERRADO = ["planejado", "concluido", "cumprimento"] as const;

export type Coluna = (typeof COLUNAS_EM_ABERTO)[number];

/** As colunas de números da tabela: com "Até agora" enquanto o período não acabou. */
export function colunasDaTabela(emAberto: boolean): readonly Coluna[] {
  return emAberto ? COLUNAS_EM_ABERTO : COLUNAS_ENCERRADO;
}

/** O nome curto de cada coluna, à vista ("Planejado · 4–10 out."). */
export const NOME_DA_COLUNA: Record<Coluna, string> = {
  planejado: "Planejado",
  contam: "Até agora",
  concluido: "Concluído",
  cumprimento: "Cumprimento",
};

/**
 * O que cada coluna calcula, no hover (escopo v2 §2). Em Horas, diz também
 * que só entram as tarefas com duração, e quantas sem duração ficaram de
 * fora no período (o `diaInteiro` da API, que conta só as de dia inteiro sem
 * duração, fase 53).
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
    diaInteiro > 0 ? ` (${String(diaInteiro)} sem duração fora)` : "";
  return `${base} Só tarefas com duração${fora}.`;
}

/** O detalhe do planejado da gaveta, no período da agenda (só em pontos). */
export function detalheDoPlanejadoDaAgenda(visao: Visao): string {
  return baseDaColuna("planejado", DA_VISAO[visao]);
}

function baseDaColuna(coluna: Coluna, doPeriodo: string): string {
  switch (coluna) {
    case "planejado":
      return `Todas as tarefas ${doPeriodo}, inclusive as futuras.`;
    case "contam":
      return `As tarefas ${doPeriodo} que já terminaram, em qualquer estado.`;
    case "concluido":
      return `As tarefas concluídas ${doPeriodo} que já terminaram.`;
    case "cumprimento":
      return "O concluído sobre o que conta: só as tarefas que já terminaram, em qualquer estado.";
  }
}

/** A escala das barras em Horas (os minutos sobre 60, `_dadosDosGraficos`). */
export const MINUTOS_NA_HORA = 60;

/**
 * Um número da tabela e da legenda: os pontos com uma casa, para baixo
 * ("4,1", e "4" sem o ",0", fase 58), os minutos como duração (o formato de
 * `@/shared/lib/duracao`, o mesmo da carga dos dias na Agenda).
 */
export function textoDoValor(valor: number, unidade: Unidade): string {
  return unidade === "pontos" ? pontosComUmaCasa(valor) : textoDaDuracao(valor);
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
