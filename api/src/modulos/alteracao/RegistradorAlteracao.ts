import { type DataCivil } from "../data-civil/DataCivil.js";

/** Uma linha de `ocorrencia`, pela chave. */
type ChaveOcorrencia = {
  tarefaId: number;
  dataOriginal: DataCivil;
};

/**
 * O que uma operacao vai tocar, dito antes de tocar:
 * - `tarefas`: tarefas inteiras, isto e, a linha de `tarefa` e todas as linhas
 *   de `ocorrencia` dela. E o alvo de toda operacao que pode reescrever ou
 *   apagar a tarefa (editar, mover, excluir, concluir a avulsa);
 * - `ocorrencias`: linhas de `ocorrencia` uma a uma, existindo ou nao, quando
 *   a operacao so mexe nelas (concluir ou editar "esta" ocorrencia);
 * - `itensBacklog`: linhas de `item_backlog` (v3.1), com as ligacoes das
 *   tarefas a elas.
 */
export type AlvosAlteracao = {
  tarefas?: readonly number[];
  ocorrencias?: readonly ChaveOcorrencia[];
  itensBacklog?: readonly number[];
};

/** Uma tarefa ligada a um item do backlog (`tarefa.item_backlog_id`). */
type LigacaoBacklog = {
  tarefaId: number;
  itemBacklogId: number;
};

/**
 * Uma linha do banco como o `to_jsonb` a devolve. A API nao a interpreta: ela
 * volta ao banco inteira, coluna a coluna.
 */
export type LinhaCrua = Record<string, unknown>;

/** A imagem anterior dos alvos: o `antes` do diario, sem as tarefas criadas. */
export type ImagemAnterior = {
  /** As linhas de `tarefa` das tarefas inteiras. */
  tarefas: LinhaCrua[];
  /** As linhas de `ocorrencia` das tarefas inteiras e das chaves. */
  ocorrencias: LinhaCrua[];
  /** As chaves tocadas uma a uma, inclusive as que nao tinham linha. */
  chaves: ChaveOcorrencia[];
  /** As linhas de `item_backlog` dos alvos de backlog. */
  itensBacklog?: LinhaCrua[];
  /**
   * As tarefas ligadas a esses itens: excluir o item as desliga (`on delete
   * set null`), e desfazer as religa.
   */
  ligacoesBacklog?: LigacaoBacklog[];
};

/**
 * O diario do desfazer (design 5.9), ligado a transacao da operacao. Toda
 * operacao que altera tarefas chama `capturar` antes da primeira escrita e
 * `registrar` depois da ultima, na mesma transacao: se ela falhar ou for
 * recusada, nada fica no diario.
 */
export interface RegistradorAlteracao {
  /** Le a imagem anterior dos alvos. So le: pode vir antes das recusas. */
  capturar(usuarioId: number, alvos: AlvosAlteracao): Promise<ImagemAnterior>;
  /**
   * Grava a alteracao (a imagem anterior e os ids das tarefas que a operacao
   * criou), poda o diario do usuario e devolve o id da alteracao.
   */
  registrar(
    usuarioId: number,
    antes: ImagemAnterior,
    criadas: readonly number[],
    agora: Date,
  ): Promise<number>;
}
