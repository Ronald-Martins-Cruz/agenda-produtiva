import type { Ocorrencia } from "../model";

/** O que `useOcorrencias` devolve. */
export type ValorOcorrencias = {
  /** As ocorrências do período visível, na ordem da API. */
  ocorrencias: readonly Ocorrencia[];
  /** Ainda não chegou nada do período atual (logo depois de navegar). */
  carregando: boolean;
  /** A última carga do período atual falhou. */
  falhou: boolean;
  /**
   * O ponto único de "recarregar": busca de novo o período visível no
   * momento da chamada. Chame depois de toda alteração (criar, editar,
   * concluir, mover, excluir, desfazer). A função é estável e pode ser
   * guardada e chamada depois de navegar. Resolve quando a carga termina ou
   * quando outra, mais nova, a substitui; nunca rejeita (a falha vai para
   * `falhou`).
   */
  recarregar: () => Promise<void>;
  /**
   * Muda a cada `recarregar` (não na navegação). Quem tem carga própria que
   * deve acompanhar as alterações (a produtividade) a refaz quando ele muda.
   */
  versao: number;
};
