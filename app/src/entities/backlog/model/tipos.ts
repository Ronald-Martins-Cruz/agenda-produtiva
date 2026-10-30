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
