import type { Preferencias } from "../model";

/** O que `usePreferencias` devolve. */
export type ValorPreferencias = {
  /**
   * As preferências desta sessão. Enquanto a primeira carga não chega, e se
   * ela falha, os padrões (a Semana).
   */
  preferencias: Preferencias;
  /**
   * A primeira carga desta sessão ainda não terminou. Quem decide pelas
   * preferências (a raiz) espera por ela.
   */
  carregando: boolean;
  /** A última carga falhou (as preferências de antes, ou os padrões, continuam). */
  falhou: boolean;
  /**
   * Busca as preferências de novo. Chame depois de salvar. Estável; resolve
   * quando a carga termina ou outra mais nova a substitui, e nunca rejeita
   * (a falha vai para `falhou`).
   */
  recarregar: () => Promise<void>;
};
