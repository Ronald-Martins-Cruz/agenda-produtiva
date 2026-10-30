import { type DataCivil } from "../data-civil/DataCivil.js";
import {
  type AgendamentoItemBacklog,
  pendenteDe,
  type SituacaoAgendamento,
  situacaoAgendamentoDe,
  type SituacaoTentativa,
  ultimaNaoFeitaDe,
} from "./AgendamentoItemBacklog.js";
import { type ItemBacklog, type SituacaoItemBacklog } from "./ItemBacklog.js";

export type SubcategoriaItemBacklogDto = {
  id: number;
  nome: string;
};

/** A tarefa ligada pendente, como o cartao a mostra (fase 47). */
type TarefaAgendadaDto = {
  id: number;
  data: DataCivil;
  hora: string | null;
  horaFim: string | null;
};

/** A tentativa "Nao fiz" mais recente (fase 47). */
type UltimaNaoFeitaDto = {
  data: DataCivil;
};

/** Um agendamento do historico, nos detalhes do item (fase 47). */
type HistoricoAgendamentoDto = {
  id: number;
  data: DataCivil;
  hora: string | null;
  horaFim: string | null;
  peso: number;
  situacao: SituacaoTentativa;
  concluidaEm: string | null;
  naoFeitaEm: string | null;
};

/**
 * DTO publico do item do backlog. A marca da agenda (fase 47) vem sempre: a
 * tarefa ligada pendente e a ultima "Nao fiz". A `situacaoAgendamento`
 * depende de hoje, e so vem quando ele vem.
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
  readonly tarefaAgendada: TarefaAgendadaDto | null;
  readonly ultimaNaoFeita: UltimaNaoFeitaDto | null;
  readonly situacaoAgendamento?: SituacaoAgendamento;

  /**
   * `agendamentos`: as tarefas ligadas ao item, na ordem do historico
   * (`listarAgendamentos`).
   */
  constructor(
    item: ItemBacklog,
    subcategoria: SubcategoriaItemBacklogDto | null = null,
    agendamentos: readonly AgendamentoItemBacklog[] = [],
    hoje?: DataCivil,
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

    const pendente = pendenteDe(agendamentos);
    this.tarefaAgendada = pendente
      ? {
          id: pendente.tarefaId,
          data: pendente.data,
          hora: pendente.hora,
          horaFim: pendente.horaFim,
        }
      : null;
    const naoFeita = ultimaNaoFeitaDe(agendamentos);
    this.ultimaNaoFeita = naoFeita ? { data: naoFeita.data } : null;
    if (hoje !== undefined) {
      this.situacaoAgendamento = situacaoAgendamentoDe(pendente, hoje);
    }
  }
}

/**
 * `GET /backlog/itens/:id`: o item, a situacao do agendamento e o historico
 * inteiro, da tentativa mais recente para a mais antiga.
 */
export class DetalhesItemBacklogDto extends ItemBacklogDto {
  readonly historico: HistoricoAgendamentoDto[];

  constructor(
    item: ItemBacklog,
    subcategoria: SubcategoriaItemBacklogDto | null,
    agendamentos: readonly AgendamentoItemBacklog[],
    hoje: DataCivil,
  ) {
    super(item, subcategoria, agendamentos, hoje);
    this.historico = agendamentos.map((agendamento) => ({
      id: agendamento.tarefaId,
      data: agendamento.data,
      hora: agendamento.hora,
      horaFim: agendamento.horaFim,
      peso: agendamento.peso,
      situacao: agendamento.situacao(hoje),
      concluidaEm: agendamento.concluidaEm?.toISOString() ?? null,
      naoFeitaEm: agendamento.naoFeitaEm?.toISOString() ?? null,
    }));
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

/** Resposta do "Concluir" direto (fase 47): so o `alteracaoId`. */
export class ResultadoConclusaoItemBacklog {
  readonly alteracaoId: number;

  constructor(alteracaoId: number) {
    this.alteracaoId = alteracaoId;
  }
}

export class ResultadoExclusaoItemBacklog {
  readonly alteracaoId: number;

  constructor(alteracaoId: number) {
    this.alteracaoId = alteracaoId;
  }
}
