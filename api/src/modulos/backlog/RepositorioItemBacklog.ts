import { type RegistradorAlteracao } from "../alteracao/RegistradorAlteracao.js";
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
}
