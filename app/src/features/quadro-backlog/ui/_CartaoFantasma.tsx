import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { CartaoItem } from "./_CartaoItem";
import type { LojaDoFantasma } from "./_LojaDoFantasma";
import { nomeDoFantasma } from "./_textos";

/**
 * O cartão que segue o ponteiro durante o arraste, como no Trello: uma cópia
 * do cartão pego, da largura dele, um pouco inclinada, presa ao ponteiro pelo
 * ponto em que foi pega. Fica num portal, `position: fixed`, por cima de tudo
 * e sem receber o ponteiro (o alvo é o que está debaixo dele).
 */
export function CartaoFantasma({ loja }: { loja: LojaDoFantasma }) {
  const fantasma = useSyncExternalStore(loja.assinar, loja.ler);
  if (fantasma === null) {
    return null;
  }
  return createPortal(
    <div
      role="img"
      aria-label={nomeDoFantasma(fantasma.item.titulo)}
      className="pointer-events-none fixed z-50 rotate-2 rounded-lg shadow-lg"
      style={{
        left: fantasma.esquerda,
        top: fantasma.topo,
        width: fantasma.largura,
      }}
    >
      <ul>
        <CartaoItem item={fantasma.item} />
      </ul>
    </div>,
    document.body,
  );
}
