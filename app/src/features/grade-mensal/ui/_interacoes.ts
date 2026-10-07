import type { Ocorrencia } from "@/entities/ocorrencia";
import type { InicioTarefa } from "@/entities/tarefa";

/**
 * O clique numa tarefa (fase 12: abre os detalhes). `ancora` é o retângulo
 * da tarefa na tela, no momento do clique, onde o popover se ancora.
 */
export type AoAbrirTarefa = (ocorrencia: Ocorrencia, ancora: DOMRect) => void;

/**
 * O clique no espaço livre de um dia (fase 12: abre a criação sem hora
 * naquele dia). `ancora` é a célula na tela.
 */
export type AoClicarDia = (inicio: InicioTarefa, ancora: DOMRect) => void;
