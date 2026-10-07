import type { Ocorrencia } from "@/entities/ocorrencia";

/** A tarefa clicada e onde ela estava na tela, no momento do clique. */
export type AlvoDetalhes = { ocorrencia: Ocorrencia; ancora: DOMRect };

/** O estado do popover de detalhes que a rota guarda (`useDetalhes`). */
export type ControleDetalhes = {
  /** A tarefa aberta, ou `null` com o popover fechado. */
  alvo: AlvoDetalhes | null;
  /** Muda a cada abertura: o popover remonta do zero. */
  abertura: number;
  abrir: (ocorrencia: Ocorrencia, ancora: DOMRect) => void;
  /** Fecha o que estiver aberto (a rota, ao abrir a criação). */
  fechar: () => void;
  /**
   * Fecha só se o aberto ainda é o da `abertura` dada: os próprios detalhes
   * e a ação que termina depois de o usuário já ter aberto outros.
   */
  fecharAbertura: (abertura: number) => void;
};
