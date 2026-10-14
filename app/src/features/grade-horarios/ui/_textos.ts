import type { Ocorrencia } from "@/entities/ocorrencia";

import { MINUTOS_NA_HORA } from "../model";

/** "10:00" a partir do minuto do dia. */
export function textoDaHora(minutos: number): string {
  const horas = Math.floor(minutos / MINUTOS_NA_HORA);
  const resto = minutos % MINUTOS_NA_HORA;
  return `${String(horas).padStart(2, "0")}:${String(resto).padStart(2, "0")}`;
}

/** O nome acessível da tarefa: "título[, hora][, concluída]". */
export function nomeDaTarefa(ocorrencia: Ocorrencia): string {
  return [
    ocorrencia.titulo,
    ocorrencia.hora,
    ocorrencia.concluida ? "concluída" : null,
  ]
    .filter((parte): parte is string => parte !== null)
    .join(", ");
}

/**
 * O intervalo da tarefa no bloco alto: "14:00 – 16:30", ou "23:00 – 07:00"
 * na que atravessa a meia-noite (nas duas partes). Sem término, só a hora.
 */
export function textoDoIntervalo(ocorrencia: Ocorrencia): string {
  const { hora, horaFim } = ocorrencia;
  if (hora === null || horaFim === null) {
    return hora ?? "";
  }
  return `${hora} – ${horaFim}`;
}
