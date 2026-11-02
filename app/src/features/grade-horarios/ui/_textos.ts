import type { Ocorrencia } from "@/entities/ocorrencia";
import { textoDaDuracao } from "@/shared/lib/duracao";

import { MINUTOS_NA_HORA, type BlocoAgrupado } from "../model";

/** O que liga os títulos no bloco agrupado: "Alongar + Vitaminas". */
export const LIGACAO_DOS_TITULOS = " + ";

/** "10:00" a partir do minuto do dia. */
export function textoDaHora(minutos: number): string {
  const horas = Math.floor(minutos / MINUTOS_NA_HORA);
  const resto = minutos % MINUTOS_NA_HORA;
  return `${String(horas).padStart(2, "0")}:${String(resto).padStart(2, "0")}`;
}

/** O nome acessível da tarefa: "título[, hora][, concluída | não feita]". */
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

/**
 * O texto da tarefa na faixa "dia inteiro": o título e, na que tem duração
 * (fase 56), ela depois dele, no formato da Análise ("Estudar · 2 h",
 * "Ler · 45 min").
 */
export function textoNaFaixa(ocorrencia: Ocorrencia): string {
  const { titulo, duracaoMinutos } = ocorrencia;
  return duracaoMinutos === null
    ? titulo
    : `${titulo} · ${textoDaDuracao(duracaoMinutos)}`;
}

/**
 * O nome do bloco agrupado e do popover dele: os títulos ligados por " + " e
 * o início da primeira ("Alongar + Vitaminas, 06:00").
 */
export function nomeDoGrupo({ ocorrencias, hora }: BlocoAgrupado): string {
  const titulos = ocorrencias
    .map((ocorrencia) => ocorrencia.titulo)
    .join(LIGACAO_DOS_TITULOS);
  return hora === null ? titulos : `${titulos}, ${hora}`;
}

/**
 * O intervalo da tarefa (ou do fantasma da criação) no bloco alto: "14:00 –
 * 16:30", ou "23:00 – 07:00" na que atravessa a meia-noite (nas duas
 * partes). Sem término, só a hora.
 */
export function textoDoIntervalo({
  hora,
  horaFim,
}: {
  hora: string | null;
  horaFim: string | null;
}): string {
  if (hora === null || horaFim === null) {
    return hora ?? "";
  }
  return `${hora} – ${horaFim}`;
}
