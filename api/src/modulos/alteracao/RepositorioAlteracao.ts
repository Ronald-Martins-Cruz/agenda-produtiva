/** O que decide se uma alteracao ainda pode ser desfeita. */
export type SituacaoAlteracao = {
  desfeita: boolean;
  /** E a alteracao mais recente do usuario (desfeita ou nao). */
  ultima: boolean;
};

/**
 * O que a restauracao fez. `categoriaExcluida`: a imagem aponta para uma
 * categoria que foi excluida depois dela (fase 22), e nada pode voltar; a
 * transacao, ja recusada pelo banco, tem de ser desfeita por quem chamou.
 * `categoriaDoItemExcluida`: o mesmo, num item do backlog da imagem (v3.1).
 * `itemDaTarefaExcluido`: uma tarefa da imagem aponta para um item do backlog
 * que saiu depois dela. `itemJaAgendado`: uma tarefa pendente da imagem volta
 * ligada a um item que ja tem outra pendente (fase 47).
 */
export type ResultadoRestauracao =
  | "restaurada"
  | "categoriaExcluida"
  | "categoriaDoItemExcluida"
  | "itemDaTarefaExcluido"
  | "itemJaAgendado";

/**
 * O diario do desfazer, do lado de quem desfaz. Toda operacao recebe o
 * `usuarioId`: a alteracao de outro usuario e tratada como inexistente.
 */
export interface RepositorioAlteracao {
  /**
   * Roda `operacao` numa transacao so, com um repositorio ligado a ela: ou
   * tudo e gravado, ou nada (se `operacao` lancar, desfaz e relanca o erro).
   */
  emTransacao<T>(
    operacao: (repositorio: RepositorioAlteracao) => Promise<T>,
  ): Promise<T>;
  /**
   * Trava a alteracao e as tarefas que ela tocou ate o fim da transacao, e so
   * depois diz se ela e a ultima: uma operacao em curso sobre as mesmas
   * tarefas termina antes. `null` se nao existe ou e de outro usuario.
   */
  buscarParaDesfazer(
    usuarioId: number,
    id: number,
  ): Promise<SituacaoAlteracao | null>;
  /**
   * Apaga as tarefas que a alteracao criou e devolve as linhas da imagem
   * anterior, com os mesmos ids.
   */
  restaurar(usuarioId: number, id: number): Promise<ResultadoRestauracao>;
  marcarDesfeita(usuarioId: number, id: number, agora: Date): Promise<void>;
}
