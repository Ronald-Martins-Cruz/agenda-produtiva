import type { Categoria, ResumoCategoria } from "../model";

/** O que `useCategorias` devolve. */
export type ValorCategorias = {
  /**
   * A árvore como a API a devolveu (ativas e arquivadas, em ordem de pt-BR).
   * Vazia sem sessão, enquanto a primeira carga não chega e se ela falhou.
   */
  arvore: readonly Categoria[];
  /**
   * As ativas para um seletor, na ordem da árvore: cada categoria seguida das
   * subcategorias ativas dela, com o caminho ("Saúde › Sono") e a cor.
   */
  ativas: readonly ResumoCategoria[];
  /**
   * A categoria ou subcategoria de um id (ativa ou arquivada), com o
   * caminho e a cor (a da categoria, na subcategoria); `null` se o id não
   * está na árvore carregada.
   */
  buscar: (id: number) => ResumoCategoria | null;
  /** Ainda não chegou a árvore desta sessão. */
  carregando: boolean;
  /** A última carga falhou (a árvore de antes, se havia, continua). */
  falhou: boolean;
  /**
   * Busca a árvore de novo. Chame depois de toda ação que muda as
   * categorias. Estável; resolve quando a carga termina ou outra mais nova a
   * substitui, e nunca rejeita (a falha vai para `falhou`).
   */
  recarregar: () => Promise<void>;
};
