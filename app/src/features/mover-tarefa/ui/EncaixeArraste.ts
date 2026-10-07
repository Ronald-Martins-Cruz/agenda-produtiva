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
  /** A chave da ocorrência sendo arrastada (o original fica esmaecido), ou `null`. */
  arrastada: string | null;
  /**
   * As ocorrências como a grade deve mostrar: a que foi solta e espera o
   * escopo ou a API já no destino.
   */
  exibir: (ocorrencias: readonly Ocorrencia[]) => readonly Ocorrencia[];
};
