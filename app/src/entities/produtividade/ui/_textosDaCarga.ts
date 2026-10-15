import { textoDaDuracao } from "@/shared/lib/duracao";

import type { CargaDoDia } from "../model";

/** "12 pts", ou "1 pt" no singular. */
export function pontosDaCarga(carga: CargaDoDia): string {
  return `${String(carga.pontos)} ${carga.pontos === 1 ? "pt" : "pts"}`;
}

/**
 * As horas da carga, no formato da Análise ("5 h", "5 h 30", "45 min"), ou
 * `null` quando nenhuma tarefa do dia tem horário (a duração é de 1 min em
 * diante, design §2: sem minutos, só há tarefas de dia inteiro).
 */
export function horasDaCarga(carga: CargaDoDia): string | null {
  return carga.minutos === 0 ? null : textoDaDuracao(carga.minutos);
}

/** "12 pts · 5 h", ou só "3 pts" quando nenhuma tarefa do dia tem horário. */
export function textoDaCarga(carga: CargaDoDia): string {
  const horas = horasDaCarga(carga);
  const pontos = pontosDaCarga(carga);
  return horas === null ? pontos : `${pontos} · ${horas}`;
}

/**
 * O hover: "Planejado: 12 pontos e 5 h. Horas: só tarefas com horário (2 de
 * dia inteiro fora).", sem o parêntese quando nenhuma é de dia inteiro, e só
 * "Planejado: 3 pontos." quando nenhuma tem horário.
 */
export function detalheDaCarga(carga: CargaDoDia): string {
  const pontos = `${String(carga.pontos)} ${carga.pontos === 1 ? "ponto" : "pontos"}`;
  const horas = horasDaCarga(carga);
  if (horas === null) {
    return `Planejado: ${pontos}.`;
  }
  const fora =
    carga.diaInteiro > 0
      ? ` (${String(carga.diaInteiro)} de dia inteiro fora)`
      : "";
  return `Planejado: ${pontos} e ${horas}. Horas: só tarefas com horário${fora}.`;
}
