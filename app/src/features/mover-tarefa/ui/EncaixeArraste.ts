import type { PointerEvent as EventoPonteiro } from "react";

import type { Ocorrencia } from "@/entities/ocorrencia";

/**
 * O que as grades recebem para o arraste (a rota liga). As grades o declaram
 * com a mesma forma, porque uma feature não importa outra.
 */
export type EncaixeArraste = {
  /**
   * O `pointerdown` de uma tarefa. `aoComecar` roda quando o arraste começa
   * de fato (passou do limiar): o "+N mais" se fecha para não cobrir os
   * alvos.
   */
  aoPressionar: (
    ocorrencia: Ocorrencia,
    evento: EventoPonteiro<HTMLElement>,
    aoComecar?: () => void,
  ) => void;
  /**
   * O `pointerdown` de uma tarefa que não se arrasta (a manhã da que
   * atravessa a meia-noite): andar e soltar não move nada nem abre a criação;
   * o clique sem andar abre os detalhes. A grade do Mês não usa.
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
