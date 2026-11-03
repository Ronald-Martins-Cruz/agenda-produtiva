/**
 * As escolhas de uma meta (escopo v3.2 §3), como a API as grava e devolve
 * (handoffs 54 e 57): a medida, o período, a situação dela contra o hoje da
 * consulta e o veredito de um período.
 */

/** Produtividade (pelo menos X%), vezes (X concluídas) ou horas (X h de tempo realizado). */
export const MEDIDAS_META = ["produtividade", "vezes", "horas"] as const;
export type MedidaMeta = (typeof MEDIDAS_META)[number];

/** Toda semana (de domingo a sábado) ou um período fixo, de / até. */
export const PERIODOS_META = ["semanal", "fixo"] as const;
export type PeriodoMeta = (typeof PERIODOS_META)[number];

/** Contra o hoje da consulta: em andamento, ainda por começar ou encerrada. */
export type SituacaoMeta = "em_andamento" | "futura" | "encerrada";

/**
 * O julgamento de um período (design §4.5): atingida (✓), não atingida (✗),
 * ainda em andamento (sem marca), neutra (a produtividade sem nada que conte)
 * ou futura (o período não começou).
 */
export type VereditoMeta = "atingida" | "nao_atingida" | "em_andamento" | "neutra" | "futura";

const SITUACOES: readonly SituacaoMeta[] = ["em_andamento", "futura", "encerrada"];
const VEREDITOS: readonly VereditoMeta[] = [
  "atingida",
  "nao_atingida",
  "em_andamento",
  "neutra",
  "futura",
];

export function ehMedidaMeta(valor: unknown): valor is MedidaMeta {
  return (MEDIDAS_META as readonly unknown[]).includes(valor);
}

export function ehPeriodoMeta(valor: unknown): valor is PeriodoMeta {
  return (PERIODOS_META as readonly unknown[]).includes(valor);
}

export function ehSituacaoMeta(valor: unknown): valor is SituacaoMeta {
  return (SITUACOES as readonly unknown[]).includes(valor);
}

export function ehVereditoMeta(valor: unknown): valor is VereditoMeta {
  return (VEREDITOS as readonly unknown[]).includes(valor);
}
