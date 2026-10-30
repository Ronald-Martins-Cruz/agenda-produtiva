import { type RegistradorAlteracao } from "../alteracao/RegistradorAlteracao.js";
import { type AgendamentoItemBacklog } from "./AgendamentoItemBacklog.js";
import { type ItemBacklog } from "./ItemBacklog.js";

export type DadosCriarItemBacklog = {
  titulo: string;
  descricao: string;
  peso: number;
  categoriaId: number;
  ordem: number;
};

export type DadosAtualizarItemBacklog = {
  titulo?: string;
  descricao?: string;
  peso?: number;
  categoriaId?: number;
  ordem?: number;
};

export type ItemReordenacao = {
  id: number;
  categoriaId: number;
  ordem: number;
};

export interface RepositorioItemBacklog {
  emTransacao<T>(
    operacao: (repositorio: RepositorioItemBacklog) => Promise<T>,
  ): Promise<T>;

  registrador(): RegistradorAlteracao;

  buscarPorId(usuarioId: number, id: number): Promise<ItemBacklog | null>;

  listarPorUsuario(usuarioId: number): Promise<ItemBacklog[]>;

  obterProximaOrdem(
    usuarioId: number,
    categoriaIdOuRaiz: number,
  ): Promise<number>;

  criar(
    usuarioId: number,
    dados: DadosCriarItemBacklog,
    agora: Date,
  ): Promise<ItemBacklog>;

  atualizar(
    usuarioId: number,
    id: number,
    dados: DadosAtualizarItemBacklog,
    agora: Date,
  ): Promise<ItemBacklog>;

  reordenar(
    usuarioId: number,
    itens: readonly ItemReordenacao[],
    agora: Date,
  ): Promise<void>;

  descartar(usuarioId: number, id: number, agora: Date): Promise<ItemBacklog>;

  restaurar(
    usuarioId: number,
    id: number,
    novaOrdem: number,
    agora: Date,
  ): Promise<ItemBacklog>;

  excluir(usuarioId: number, id: number): Promise<void>;

  possuiTarefaPendente(id: number): Promise<boolean>;

  /** Como `buscarPorId`, travando a linha ate o fim da transacao. */
  buscarParaAlterar(usuarioId: number, id: number): Promise<ItemBacklog | null>;

  /**
   * As tarefas ligadas aos itens `itensIds` (sem eles, a todos os itens do
   * usuario), na ordem do historico: `data desc, hora desc nulls last, id desc`.
   */
  listarAgendamentos(
    usuarioId: number,
    itensIds?: readonly number[],
  ): Promise<AgendamentoItemBacklog[]>;

  /**
   * A situacao do item segue as tarefas ligadas (fase 47): o descartado nao
   * muda; com alguma ligada concluida, fica concluido (o que ja estava, com o
   * mesmo instante; o do quadro, com `agora`); sem nenhuma, volta ao quadro.
   * So escreve quando a situacao muda.
   */
  sincronizarSituacao(usuarioId: number, id: number, agora: Date): Promise<void>;
}
