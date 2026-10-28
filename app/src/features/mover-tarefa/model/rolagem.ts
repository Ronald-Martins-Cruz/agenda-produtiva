import {
  BORDA_ROLAGEM_ARRASTE_PX,
  ROLAGEM_ARRASTE_PX_POR_S,
} from "@/shared/config/constantes";

const MS_POR_SEGUNDO = 1000;

/** Para onde a grade rola sozinha: para cima (-1), para baixo (1) ou não rola (0). */
export type SentidoDaRolagem = -1 | 0 | 1;

/** A faixa vertical de um contêiner na janela, em px. */
export type FaixaVertical = { top: number; bottom: number };

/**
 * Para onde rola sozinho o contêiner que vai de `top` a `bottom` com o
 * ponteiro do arraste na altura `y` (design §5.8): para cima, a menos de
 * `BORDA_ROLAGEM_ARRASTE_PX` da borda de cima; para baixo, a menos disso da
 * de baixo; fora dessas faixas, e fora do contêiner, não rola.
 */
export function sentidoDaRolagem(y: number, conteiner: FaixaVertical): SentidoDaRolagem {
  if (y < conteiner.top || y > conteiner.bottom) {
    return 0;
  }
  if (y < conteiner.top + BORDA_ROLAGEM_ARRASTE_PX) {
    return -1;
  }
  if (y > conteiner.bottom - BORDA_ROLAGEM_ARRASTE_PX) {
    return 1;
  }
  return 0;
}

/** Quantos px a rolagem automática anda em `ms` (`ROLAGEM_ARRASTE_PX_POR_S`). */
export function pxDaRolagem(ms: number): number {
  return (ROLAGEM_ARRASTE_PX_POR_S * ms) / MS_POR_SEGUNDO;
}
