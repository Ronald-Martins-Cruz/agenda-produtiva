import {
  dataDaEntrada,
  diaCurto,
  esperaDesde,
  textoDaEspera,
  type AgendamentoDoItem,
  type SituacaoTentativa,
} from "@/entities/backlog";
import type { DataCivil } from "@/shared/lib/data-civil";

export const TEXTOS = {
  detalhes: "Detalhes do item",
  titulo: "Título",
  descricao: "Descrição",
  placeholderDaDescricao: "Adicionar descrição",
  peso: "Peso",
  salvar: "Salvar",
  cancelar: "Cancelar",
  fechar: "Fechar",
  agendar: "Agendar",
  reagendar: "Não fiz e agendar de novo",
  concluir: "Concluir",
  descartar: "Descartar",
  restaurar: "Restaurar",
  excluir: "Excluir",
  verNaAgenda: "Ver na agenda",
  historico: "Histórico",
  nomeDoHistorico: "Histórico de agendamentos",
  semHistorico: "Ainda não foi agendado.",
  motivoDoDescarte: "Com uma tarefa agendada, o item não se descarta.",
  salveAntes: "Salve as mudanças antes das ações.",
  excluirItem: "Excluir item?",
  naoTemAgenda: "As tarefas que ele teve na agenda ficam.",
} as const;

/** "Entrou em 24/09/2026 (há 12 dias)", contra o hoje do navegador. */
export function textoDaEntrada(criadoEm: string, hoje: DataCivil): string {
  const espera = textoDaEspera(esperaDesde(criadoEm, hoje));
  return `Entrou em ${dataDaEntrada(criadoEm)} (${espera})`;
}

const SITUACAO: Record<SituacaoTentativa, string> = {
  agendada: "agendado",
  atrasada: "atrasado",
  concluida: "concluído",
  nao_feita: "Não fiz",
};

/**
 * Uma linha do histórico: "qui, 08/10 · 14:00 às 15:30 · agendado", ou
 * "seg, 05/10 · Não fiz" sem hora.
 */
export function textoDoAgendamento(agendamento: AgendamentoDoItem): string {
  const { data, hora, horaFim, situacao } = agendamento;
  const horario =
    hora === null ? "" : ` · ${horaFim === null ? hora : `${hora} às ${horaFim}`}`;
  return `${diaCurto(data)}${horario} · ${SITUACAO[situacao]}`;
}

/** "Excluir item?" com o que sai: o item e o histórico dele. */
export function textoDaExclusao(titulo: string): string {
  return `"${titulo}" e o histórico dele saem do backlog. ${TEXTOS.naoTemAgenda}`;
}
