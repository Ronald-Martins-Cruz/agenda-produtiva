import type { Analise } from "@/entities/analise";

/**
 * A categoria aberta no detalhe depois que chega a Análise de um período
 * (design §5.11): fica se ela aparece nas `categorias` do período; senão, o
 * detalhe volta para todas (`null`). Enquanto a Análise não chegou, fica
 * como estava, e quem decide é a próxima que chegar.
 */
export function categoriaQueFica(
  aberta: number | null,
  analise: Analise | null,
): number | null {
  if (aberta === null || analise === null) {
    return aberta;
  }
  return analise.categorias.some((categoria) => categoria.id === aberta)
    ? aberta
    : null;
}
