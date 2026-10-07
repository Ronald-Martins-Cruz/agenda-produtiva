import type { AcaoAlteracao, AlteracaoRegistrada } from "../model";

/** O que `useAlteracoes` devolve. */
export type ValorAlteracoes = {
  /** A última alteração registrada, ou `null` se nenhuma foi feita ainda. */
  ultima: AlteracaoRegistrada | null;
  /**
   * O ponto único onde o `alteracaoId` de toda alteração é guardado: chame
   * logo depois que a API responder (criar, editar, concluir, desmarcar,
   * mover, excluir). Cada chamada substitui a anterior, mesmo com o mesmo id.
   * A função é estável.
   */
  registrar: (id: number, acao: AcaoAlteracao) => void;
};
