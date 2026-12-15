import { textoDaDuracao } from "@/shared/lib/duracao";
import { formatarPontos } from "@/shared/lib/pontos";

import type { CargaDoDia } from "../model";

/** "12 pts", "2,5 pts" ou "1 pt" no singular. */
export function pontosDaCarga(carga: CargaDoDia): string {
  return `${formatarPontos(carga.pontos)} ${carga.pontos === 1 ? "pt" : "pts"}`;
}

/**
 * As horas da carga, no formato da Análise ("5 h", "5 h 30", "45 min"), ou
 * `null` quando nenhuma tarefa do dia tem duração (a duração é de 1 min em
 * diante, design §2: sem minutos, só há tarefas de dia inteiro sem duração).
 */
export function horasDaCarga(carga: CargaDoDia): string | null {
  return carga.minutos === 0 ? null : textoDaDuracao(carga.minutos);
}

/** "12 pts · 5 h", ou só "3 pts" quando nenhuma tarefa do dia tem duração. */
export function textoDaCarga(carga: CargaDoDia): string {
  const horas = horasDaCarga(carga);
  const pontos = pontosDaCarga(carga);
  return horas === null ? pontos : `${pontos} · ${horas}`;
}

/**
 * O hover: "Planejado: 12 pontos e 5 h. Horas: só tarefas com duração (2 sem
 * duração fora).", sem o parêntese quando todas têm duração, e só
 * "Planejado: 3 pontos." quando nenhuma tem. O número é o `diaInteiro` da
 * API, que conta só as de dia inteiro sem duração (fase 53).
 */
export function detalheDaCarga(carga: CargaDoDia): string {
  const pontos = `${formatarPontos(carga.pontos)} ${carga.pontos === 1 ? "ponto" : "pontos"}`;
  const horas = horasDaCarga(carga);
  if (horas === null) {
    return `Planejado: ${pontos}.`;
  }
  const fora =
    carga.diaInteiro > 0
      ? ` (${String(carga.diaInteiro)} sem duração fora)`
      : "";
  return `Planejado: ${pontos} e ${horas}. Horas: só tarefas com duração${fora}.`;
}
