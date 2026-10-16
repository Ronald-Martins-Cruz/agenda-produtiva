import type {
  AcaoAlteracao,
  AlteracaoRegistrada,
  AvisoDoCanto,
} from "../model";

/** O que `useAlteracoes` devolve. */
export type ValorAlteracoes = {
  /** A última alteração registrada, ou `null` se nenhuma foi feita ainda. */
  ultima: AlteracaoRegistrada | null;
  /**
   * O ponto único onde o `alteracaoId` de toda alteração é guardado: chame
   * logo depois que a API responder (criar, editar, concluir, desmarcar,
   * marcar ou desmarcar o "Não fiz", mover, excluir). Cada chamada substitui
   * a anterior, mesmo com o mesmo id. Também decide o aviso do canto:
   * concluir, desmarcar, o "Não fiz", mover e excluir abrem o aviso de
   * desfazer; criar e editar só fecham o aviso aberto (o
   * `alteracaoId` dele deixou de ser o último). A função é estável.
   */
  registrar: (id: number, acao: AcaoAlteracao) => void;
  /** O aviso do canto inferior esquerdo (um só), ou `null`. */
  aviso: AvisoDoCanto | null;
  /** Põe `mensagem` no lugar do aviso do canto (a falha de uma operação). Estável. */
  avisarFalha: (mensagem: string) => void;
  /**
   * Põe `mensagem` no lugar de `aviso` só se ele ainda for o do canto; se um
   * aviso mais novo o substituiu, o mais novo fica. Estável.
   */
  avisarFalhaSe: (aviso: AvisoDoCanto, mensagem: string) => void;
  /** Fecha `aviso`, se ele ainda for o do canto (um aviso novo não é fechado). Estável. */
  fecharAviso: (aviso: AvisoDoCanto) => void;
};
