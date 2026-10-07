import { ehDataCivil } from "@/shared/lib/data-civil";

import type { AlvoArraste, TipoAlvo } from "../model";

const TIPOS: readonly TipoAlvo[] = ["grade", "faixa", "mes"];

function ehTipoAlvo(valor: string | undefined): valor is TipoAlvo {
  return TIPOS.some((tipo) => tipo === valor);
}

/** Um alvo de soltar sob o ponteiro e o retângulo dele na tela agora. */
export type AlvoNaTela = { alvo: AlvoArraste; caixa: DOMRect };

/**
 * O alvo de soltar sob o ponto (x, y) da janela: o elemento mais de cima,
 * ali, que está dentro de uma zona marcada pelas grades com
 * `data-alvo-arraste` ("grade", "faixa" ou "mes") e `data-data`. Percorre a
 * pilha inteira do ponto (`elementsFromPoint`), e não só o elemento do topo,
 * para um popover que ainda está saindo (o "+N mais", fechado quando o
 * arraste começa) não esconder a célula de baixo. O fantasma tem
 * `pointer-events: none` e não entra na pilha.
 */
export function alvoSob(x: number, y: number): AlvoNaTela | null {
  for (const elemento of document.elementsFromPoint(x, y)) {
    const zona = elemento.closest<HTMLElement>("[data-alvo-arraste]");
    if (zona !== null) {
      const tipo = zona.dataset.alvoArraste;
      const data = zona.dataset.data ?? "";
      return ehTipoAlvo(tipo) && ehDataCivil(data)
        ? { alvo: { tipo, data }, caixa: zona.getBoundingClientRect() }
        : null;
    }
  }
  return null;
}
