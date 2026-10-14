import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { CaixaDoFantasma } from "./_CaixaDoFantasma";
import type { LojaFantasma } from "./_LojaFantasma";

/**
 * O bloco que segue o ponteiro durante o arraste, como no Google: do tamanho
 * da tarefa pega, preso ao ponteiro pelo mesmo ponto em que foi pego, com a
 * hora de destino e a cor da tarefa (`CaixaDoFantasma`). Fica num portal,
 * `position: fixed`, por cima de tudo e sem receber o ponteiro (o alvo é o
 * que está debaixo dele).
 */
export function FantasmaArraste({ loja }: { loja: LojaFantasma }) {
  const fantasma = useSyncExternalStore(loja.assinar, loja.ler);
  if (fantasma === null) {
    return null;
  }
  return createPortal(<CaixaDoFantasma fantasma={fantasma} />, document.body);
}
