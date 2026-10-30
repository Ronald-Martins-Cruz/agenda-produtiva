import { comparar, type DataCivil } from "../data-civil/DataCivil.js";

/** A marca do cartao (escopo v3.1 4): a da tarefa ligada pendente, se houver. */
export type SituacaoAgendamento = "sem_agenda" | "agendado" | "atrasado";

/** Como ficou cada agendamento do historico (escopo v3.1 3). */
export type SituacaoTentativa = "agendada" | "atrasada" | "concluida" | "nao_feita";

/**
 * O 409 de um segundo agendamento pendente, do gestor e do indice
 * `tarefa_item_backlog_pendente` (numa corrida, num desmarcar e no desfazer).
 */
export const MENSAGEM_JA_AGENDADO = "O item já possui uma tarefa agendada pendente.";

type DadosAgendamento = {
  itemBacklogId: number;
  tarefaId: number;
  data: DataCivil;
  hora: string | null;
  horaFim: string | null;
  peso: number;
  concluidaEm: Date | null;
  naoFeitaEm: Date | null;
};

/**
 * Uma tarefa ligada a um item do backlog: um agendamento do historico dele. O
 * historico e derivado das tarefas (decisoes da v3.1): excluir a tarefa tira
 * a tentativa dele.
 */
export class AgendamentoItemBacklog {
  readonly itemBacklogId: number;
  readonly tarefaId: number;
  readonly data: DataCivil;
  readonly hora: string | null;
  readonly horaFim: string | null;
  readonly peso: number;
  readonly concluidaEm: Date | null;
  readonly naoFeitaEm: Date | null;

  constructor(dados: DadosAgendamento) {
    this.itemBacklogId = dados.itemBacklogId;
    this.tarefaId = dados.tarefaId;
    this.data = dados.data;
    this.hora = dados.hora;
    this.horaFim = dados.horaFim;
    this.peso = dados.peso;
    this.concluidaEm = dados.concluidaEm;
    this.naoFeitaEm = dados.naoFeitaEm;
  }

  /** Nem concluida nem "Nao fiz": o agendamento que impede outro. */
  pendente(): boolean {
    return this.concluidaEm === null && this.naoFeitaEm === null;
  }

  /** Pendente com a data antes de hoje (design 2). */
  atrasada(hoje: DataCivil): boolean {
    return this.pendente() && comparar(this.data, hoje) < 0;
  }

  situacao(hoje: DataCivil): SituacaoTentativa {
    if (this.concluidaEm !== null) {
      return "concluida";
    }
    if (this.naoFeitaEm !== null) {
      return "nao_feita";
    }
    return this.atrasada(hoje) ? "atrasada" : "agendada";
  }
}

/** A tarefa ligada pendente: no maximo uma, pelo indice do banco. */
export function pendenteDe(
  agendamentos: readonly AgendamentoItemBacklog[],
): AgendamentoItemBacklog | null {
  return agendamentos.find((agendamento) => agendamento.pendente()) ?? null;
}

/**
 * A tentativa "Nao fiz" mais recente pela data, numa lista ja na ordem do
 * historico (`data desc, hora desc nulls last, id desc`).
 */
export function ultimaNaoFeitaDe(
  agendamentos: readonly AgendamentoItemBacklog[],
): AgendamentoItemBacklog | null {
  return agendamentos.find((agendamento) => agendamento.naoFeitaEm !== null) ?? null;
}

export function situacaoAgendamentoDe(
  pendente: AgendamentoItemBacklog | null,
  hoje: DataCivil,
): SituacaoAgendamento {
  if (pendente === null) {
    return "sem_agenda";
  }
  return pendente.atrasada(hoje) ? "atrasado" : "agendado";
}
