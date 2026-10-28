import type { PointerEvent as EventoPonteiro } from "react";

import type { Ocorrencia } from "@/entities/ocorrencia";

/**
 * O que as grades recebem para o arraste (a rota liga). As grades o declaram
 * com a mesma forma, porque uma feature não importa outra.
 */
export type EncaixeArraste = {
  /**
   * O `pointerdown` de uma tarefa. `aoComecar` roda quando o arraste começa
   * de fato (o mouse passou do limiar, ou o dedo ficou parado
   * `TOQUE_LONGO_MS`): o popover do bloco agrupado se fecha para não cobrir
   * os alvos.
   */
  aoPressionar: (
    ocorrencia: Ocorrencia,
    evento: EventoPonteiro<HTMLElement>,
    aoComecar?: () => void,
  ) => void;
  /**
   * O `pointerdown` de uma tarefa que não se arrasta (a manhã da que
   * atravessa a meia-noite, o bloco agrupado e, com o dedo, a linha da janela
   * dele): andar e soltar não move nada nem abre a criação; o clique sem
   * andar abre os detalhes.
   */
  aoPressionarSemArrastar: (evento: EventoPonteiro<HTMLElement>) => void;
  /** A chave da ocorrência sendo arrastada (o original fica esmaecido), ou `null`. */
  arrastada: string | null;
  /**
   * As ocorrências como a grade deve mostrar: a que foi solta e espera o
   * escopo ou a API já no destino.
   */
  exibir: (ocorrencias: readonly Ocorrencia[]) => readonly Ocorrencia[];
};
