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
