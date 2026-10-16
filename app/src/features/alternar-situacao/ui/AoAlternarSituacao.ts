import type { Ocorrencia } from "@/entities/ocorrencia";

/**
 * O clique no ícone de uma tarefa, que alterna a situação dela. As grades
 * declaram a mesma forma, porque uma feature não importa outra.
 */
export type AoAlternarSituacao = (ocorrencia: Ocorrencia) => void;
