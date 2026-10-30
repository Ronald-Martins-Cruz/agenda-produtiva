import { type ItemBacklog, type SituacaoItemBacklog } from "./ItemBacklog.js";

export type SubcategoriaItemBacklogDto = {
  id: number;
  nome: string;
};

/**
 * DTO publico do item do backlog.
 */
export class ItemBacklogDto {
  readonly id: number;
  readonly titulo: string;
  readonly descricao: string;
  readonly peso: number;
  readonly categoriaId: number;
  readonly subcategoria: SubcategoriaItemBacklogDto | null;
  readonly ordem: number;
  readonly situacao: SituacaoItemBacklog;
  readonly descartadoEm: string | null;
  readonly concluidoEm: string | null;
  readonly criadoEm: string;
  readonly atualizadoEm: string;

  constructor(
    item: ItemBacklog,
    subcategoria: SubcategoriaItemBacklogDto | null = null,
  ) {
    this.id = item.id;
    this.titulo = item.titulo;
    this.descricao = item.descricao;
    this.peso = item.peso;
    this.categoriaId = item.categoriaId;
    this.subcategoria = subcategoria;
    this.ordem = item.ordem;
    this.situacao = item.situacao;
    this.descartadoEm = item.descartadoEm ? item.descartadoEm.toISOString() : null;
    this.concluidoEm = item.concluidoEm ? item.concluidoEm.toISOString() : null;
    this.criadoEm = item.criadoEm.toISOString();
    this.atualizadoEm = item.atualizadoEm.toISOString();
  }
}

/**
 * DTO da coluna de categoria ativa do quadro de backlog.
 */
export class ColunaBacklogDto {
  readonly id: number;
  readonly nome: string;
  readonly cor: string;
  readonly totalItens: number;
  readonly somaPesos: number;
  readonly concluidosCount: number;
  readonly descartadosCount: number;
  readonly itens: ItemBacklogDto[];
  readonly concluidos?: ItemBacklogDto[];
  readonly descartados?: ItemBacklogDto[];

  constructor(dados: {
    id: number;
    nome: string;
    cor: string;
    totalItens: number;
    somaPesos: number;
    concluidosCount: number;
    descartadosCount: number;
    itens: ItemBacklogDto[];
    concluidos?: ItemBacklogDto[];
    descartados?: ItemBacklogDto[];
  }) {
    this.id = dados.id;
    this.nome = dados.nome;
    this.cor = dados.cor;
    this.totalItens = dados.totalItens;
    this.somaPesos = dados.somaPesos;
    this.concluidosCount = dados.concluidosCount;
    this.descartadosCount = dados.descartadosCount;
    this.itens = dados.itens;
    if (dados.concluidos !== undefined) {
      this.concluidos = dados.concluidos;
    }
    if (dados.descartados !== undefined) {
      this.descartados = dados.descartados;
    }
  }
}

export class ResultadoExclusaoItemBacklog {
  readonly alteracaoId: number;

  constructor(alteracaoId: number) {
    this.alteracaoId = alteracaoId;
  }
}
