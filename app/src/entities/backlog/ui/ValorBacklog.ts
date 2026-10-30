import type { ColunaBacklog } from "../model";

/** O que `useBacklog` devolve. */
export type ValorBacklog = {
  /**
   * As listas do quadro, como a API as devolveu (uma por categoria raiz
   * ativa, na ordem da árvore, com os concluídos e os descartados). Vazias
   * enquanto a primeira carga não chega e se ela falhou.
   */
  colunas: readonly ColunaBacklog[];
  /** Ainda não chegou a primeira carga. */
  carregando: boolean;
  /** A última carga falhou (as listas de antes, se havia, continuam). */
  falhou: boolean;
  /**
   * Busca o quadro de novo: o ponto único de "recarregar". Chame depois de
   * toda ação que muda os itens (criar, e nas próximas fases editar,
   * agendar, concluir, descartar, excluir e desfazer). Estável; resolve
   * quando a carga termina ou outra mais nova a substitui, e nunca rejeita
   * (a falha vai para `falhou`).
   */
  recarregar: () => Promise<void>;
};
