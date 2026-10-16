import type { Ocorrencia } from "@/entities/ocorrencia";

/**
 * O nome acessível da tarefa: "título[, hora][, concluída | não feita]", o
 * mesmo da grade de horários (fase 09).
 */
export function nomeDaTarefa(ocorrencia: Ocorrencia): string {
  return [
    ocorrencia.titulo,
    ocorrencia.hora,
    ocorrencia.concluida ? "concluída" : null,
    ocorrencia.naoFeita ? "não feita" : null,
  ]
    .filter((parte): parte is string => parte !== null)
    .join(", ");
}

/** O texto do botão que abre o dia inteiro: "+2 mais". */
export function textoDoMais(ocultas: number): string {
  return `+${String(ocultas)} mais`;
}
