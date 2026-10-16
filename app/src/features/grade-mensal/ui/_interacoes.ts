import type { PointerEvent } from "react";

import type { Ocorrencia } from "@/entities/ocorrencia";
import type { InicioTarefa } from "@/entities/tarefa";

/**
 * O clique numa tarefa (fase 12: abre os detalhes). `ancora` é o retângulo
 * da tarefa na tela, no momento do clique, onde o popover se ancora.
 */
export type AoAbrirTarefa = (ocorrencia: Ocorrencia, ancora: DOMRect) => void;

/**
 * O clique no ícone de uma tarefa sem hora (ajuste da v2.1: alterna a
 * situação dela). Mesma forma do `AoAlternarSituacao` de
 * `@/features/alternar-situacao`.
 */
export type AoAlternarSituacao = (ocorrencia: Ocorrencia) => void;

/**
 * O clique no espaço livre de um dia (fase 12: abre a criação sem hora
 * naquele dia). `ancora` é a célula na tela.
 */
export type AoClicarDia = (inicio: InicioTarefa, ancora: DOMRect) => void;

/**
 * O encaixe do arraste (fase 14: a rota liga à feature de mover). Mesma
 * forma do `EncaixeArraste` de `@/features/mover-tarefa`, declarada aqui
 * porque uma feature não importa outra.
 */
export type EncaixeArraste = {
  /**
   * O `pointerdown` de uma tarefa: o arraste começa se o ponteiro andar o
   * limiar. `aoComecar` roda quando ele começa.
   */
  aoPressionar: (
    ocorrencia: Ocorrencia,
    evento: PointerEvent<HTMLElement>,
    aoComecar?: () => void,
  ) => void;
  /** A chave da ocorrência sendo arrastada (o original fica esmaecido), ou `null`. */
  arrastada: string | null;
  /** As ocorrências como a grade mostra: a solta, já no destino, enquanto a API responde. */
  exibir: (ocorrencias: readonly Ocorrencia[]) => readonly Ocorrencia[];
};
