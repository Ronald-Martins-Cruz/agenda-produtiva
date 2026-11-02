import { type Categoria, type CorCategoria } from "./Categoria.js";

/** O que se grava de uma categoria: cor so na categoria, `paiId` so na subcategoria. */
export type DadosCategoria = {
  nome: string;
  cor: CorCategoria | null;
  paiId: number | null;
};

/**
 * Toda operacao filtra pelo dono: a categoria de outro usuario nao existe para
 * quem pergunta.
 */
export interface RepositorioCategoria {
  /** Roda `operacao` numa transacao so (com o repositorio ligado a ela). */
  emTransacao<T>(
    operacao: (repositorio: RepositorioCategoria) => Promise<T>,
  ): Promise<T>;

  /** Todas as do usuario, nos dois niveis, ativas e arquivadas, sem ordem. */
  listar(usuarioId: number): Promise<Categoria[]>;

  /**
   * A categoria ou subcategoria, se existe e e do usuario; `arquivada` diz se
   * esta arquivada (a subcategoria de uma categoria arquivada tambem esta).
   */
  buscarPorId(usuarioId: number, id: number): Promise<Categoria | null>;

  /** As subcategorias da categoria, ativas e arquivadas, sem ordem. */
  listarSubcategorias(usuarioId: number, paiId: number): Promise<Categoria[]>;

  /**
   * A irma com o mesmo nome, sem diferenca de maiusculas, contando as
   * arquivadas: as categorias do usuario (`paiId` nulo) ou as subcategorias do
   * pai.
   */
  buscarIrmaPorNome(
    usuarioId: number,
    paiId: number | null,
    nome: string,
  ): Promise<Categoria | null>;

  criar(usuarioId: number, dados: DadosCategoria, agora: Date): Promise<Categoria>;

  /** Grava nome, cor e pai. */
  atualizar(
    usuarioId: number,
    id: number,
    dados: DadosCategoria,
    agora: Date,
  ): Promise<void>;

  /** Arquiva a categoria e, com o mesmo instante, as subcategorias ativas dela. */
  arquivar(usuarioId: number, id: number, agora: Date): Promise<void>;

  /** Desarquiva a categoria e as subcategorias arquivadas no mesmo instante. */
  desarquivar(usuarioId: number, id: number, agora: Date): Promise<void>;

  /** Dos `ids`, os que tem uma linha de `tarefa` ou de `ocorrencia`. */
  idsComTarefa(ids: readonly number[]): Promise<number[]>;

  /** Dos `ids`, os que tem alguma linha em `item_backlog` (ativa, concluida ou descartada). */
  idsComItemBacklog(ids: readonly number[]): Promise<number[]>;

  /** Dos `ids`, os que sao alvo de alguma meta (em andamento ou encerrada). */
  idsComMeta(ids: readonly number[]): Promise<number[]>;

  /**
   * Poe os itens do quadro da categoria `id` no fim da lista da raiz
   * `raizId`, na ordem relativa que tinham (escopo v3.1 2). Chamado depois
   * de mover a subcategoria para essa raiz.
   */
  levarItensDoBacklogAoFim(
    usuarioId: number,
    id: number,
    raizId: number,
    agora: Date,
  ): Promise<void>;

  /** Exclui a categoria e as subcategorias dela. */
  excluir(usuarioId: number, id: number): Promise<void>;
}
