import type { Ocorrencia } from "@/entities/ocorrencia";
import type { InicioTarefa } from "@/entities/tarefa";

/**
 * O clique numa tarefa (fase 12: abre os detalhes). `ancora` é o retângulo
 * da tarefa na tela, no momento do clique, onde o popover se ancora.
 */
export type AoAbrirTarefa = (ocorrencia: Ocorrencia, ancora: DOMRect) => void;

/**
 * O clique num horário vazio da coluna (`hora` no começo do trecho clicado)
 * ou no espaço livre da faixa "dia inteiro" (`hora` nula). `ancora` é o
 * trecho clicado (ou a célula da faixa) na tela.
 */
export type AoClicarHorario = (inicio: InicioTarefa, ancora: DOMRect) => void;
