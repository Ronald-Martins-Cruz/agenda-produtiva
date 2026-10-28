import type { PointerEvent } from "react";

import type { Ocorrencia } from "@/entities/ocorrencia";
import type { InicioTarefa } from "@/entities/tarefa";

/**
 * O clique numa tarefa (fase 12: abre os detalhes). `ancora` é o retângulo
 * da tarefa na tela, no momento do clique, onde o popover se ancora.
 */
export type AoAbrirTarefa = (ocorrencia: Ocorrencia, ancora: DOMRect) => void;

/**
 * O clique no ícone de uma tarefa (ajuste da v2.1: alterna a situação dela).
 * Mesma forma do `AoAlternarSituacao` de `@/features/alternar-situacao`.
 */
export type AoAlternarSituacao = (ocorrencia: Ocorrencia) => void;

/**
 * O clique num horário vazio da coluna (`hora` no começo do trecho clicado)
 * ou no espaço livre da faixa "dia inteiro" (`hora` nula). `ancora` é o
 * trecho clicado (ou a célula da faixa) na tela.
 */
export type AoClicarHorario = (inicio: InicioTarefa, ancora: DOMRect) => void;

/**
 * O encaixe do arraste (fase 14: a rota liga à feature de mover). Mesma
 * forma do `EncaixeArraste` de `@/features/mover-tarefa`, declarada aqui
 * porque uma feature não importa outra.
 */
export type EncaixeArraste = {
  /**
   * O `pointerdown` de uma tarefa: o arraste começa se o mouse andar o
   * limiar, ou se o dedo ficar parado o toque longo (fase 44). `aoComecar`
   * roda quando ele começa.
   */
  aoPressionar: (
    ocorrencia: Ocorrencia,
    evento: PointerEvent<HTMLElement>,
    aoComecar?: () => void,
  ) => void;
  /**
   * O `pointerdown` de uma tarefa que não se arrasta (a manhã da que
   * atravessa a meia-noite, o bloco agrupado e, com o dedo, a linha da janela
   * dele): andar e soltar não move nada nem abre a criação; o clique sem
   * andar abre os detalhes.
   */
  aoPressionarSemArrastar: (evento: PointerEvent<HTMLElement>) => void;
  /** A chave da ocorrência sendo arrastada (o original fica esmaecido), ou `null`. */
  arrastada: string | null;
  /** As ocorrências como a grade mostra: a solta, já no destino, enquanto a API responde. */
  exibir: (ocorrencias: readonly Ocorrencia[]) => readonly Ocorrencia[];
};
