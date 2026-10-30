/**
 * O corpo do `POST /backlog/itens`: o título e a categoria (a raiz da lista
 * ou uma subcategoria dela); sem peso, a API usa 5, e sem descrição, "".
 */
export type DadosNovoItem = {
  titulo: string;
  categoriaId: number;
  peso?: number;
  descricao?: string;
};

/**
 * Um item do corpo do `POST /backlog/reordenar` (handoff 46): o
 * `categoriaId` é a lista de destino (a raiz). Se for a raiz da categoria
 * atual do item, ele continua na subcategoria; senão, passa à raiz, sem
 * subcategoria. A `ordem` é a posição na lista, a partir de 0.
 */
export type ItemReordenacao = {
  id: number;
  categoriaId: number;
  ordem: number;
};
