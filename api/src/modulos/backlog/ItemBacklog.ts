export type SituacaoItemBacklog = "quadro" | "concluido" | "descartado";

type DadosItemBacklog = {
  id: number;
  usuarioId: number;
  titulo: string;
  descricao: string;
  peso: number;
  categoriaId: number;
  ordem: number;
  situacao: SituacaoItemBacklog;
  descartadoEm: Date | null;
  concluidoEm: Date | null;
  criadoEm: Date;
  atualizadoEm: Date;
};

/**
 * Entidade de item do backlog.
 * Existe independente de tarefas, tem ordem manual e situacao ('quadro', 'concluido', 'descartado').
 */
export class ItemBacklog {
  readonly id: number;
  readonly usuarioId: number;
  readonly titulo: string;
  readonly descricao: string;
  readonly peso: number;
  readonly categoriaId: number;
  readonly ordem: number;
  readonly situacao: SituacaoItemBacklog;
  readonly descartadoEm: Date | null;
  readonly concluidoEm: Date | null;
  readonly criadoEm: Date;
  readonly atualizadoEm: Date;

  constructor(dados: DadosItemBacklog) {
    this.id = dados.id;
    this.usuarioId = dados.usuarioId;
    this.titulo = dados.titulo;
    this.descricao = dados.descricao;
    this.peso = dados.peso;
    this.categoriaId = dados.categoriaId;
    this.ordem = dados.ordem;
    this.situacao = dados.situacao;
    this.descartadoEm = dados.descartadoEm;
    this.concluidoEm = dados.concluidoEm;
    this.criadoEm = dados.criadoEm;
    this.atualizadoEm = dados.atualizadoEm;
  }
}
