import { lacunaSob, type LugarNoQuadro } from "../model";

/**
 * As marcas que a lista e o cartão do quadro levam para o arraste achar o
 * alvo: `data-lista-backlog` com o `id` da categoria raiz, na `section` da
 * lista, e `data-cartao-backlog` nos cartões do quadro (não nos concluídos
 * nem nos descartados, que não se arrastam).
 */
const SELETOR_DA_LISTA = "[data-lista-backlog]";
const SELETOR_DO_CARTAO = "[data-cartao-backlog]";

function dentroDe(caixa: DOMRect, x: number, y: number): boolean {
  return x >= caixa.left && x <= caixa.right && y >= caixa.top && y <= caixa.bottom;
}

function meioNaAltura(elemento: Element): number {
  const caixa = elemento.getBoundingClientRect();
  return caixa.top + caixa.height / 2;
}

/**
 * Onde o cartão cairia com o ponteiro em (x, y) da janela: dentro da parte à
 * vista do quadro, a lista cuja faixa na horizontal tem o ponteiro (também
 * abaixo dela, no vazio do quadro) e a lacuna entre os cartões dela, pelo
 * meio de cada um. Medido agora, contra a tela: resiste à rolagem do quadro e
 * das listas. Fora do quadro, ou no vão entre duas listas, `null`.
 */
export function alvoNoQuadro(
  quadro: HTMLElement,
  x: number,
  y: number,
): LugarNoQuadro | null {
  if (!dentroDe(quadro.getBoundingClientRect(), x, y)) {
    return null;
  }
  for (const lista of Array.from(quadro.querySelectorAll<HTMLElement>(SELETOR_DA_LISTA))) {
    const caixa = lista.getBoundingClientRect();
    if (x >= caixa.left && x <= caixa.right) {
      const meios = Array.from(lista.querySelectorAll(SELETOR_DO_CARTAO), meioNaAltura);
      return {
        colunaId: Number(lista.dataset.listaBacklog),
        lacuna: lacunaSob(meios, y),
      };
    }
  }
  return null;
}

/** Dois lugares iguais (ou os dois `null`): a linha não precisa andar. */
export function mesmoLugar(a: LugarNoQuadro | null, b: LugarNoQuadro | null): boolean {
  return a?.colunaId === b?.colunaId && a?.lacuna === b?.lacuna;
}
