import { dataCivil, type DataCivil } from "@/shared/lib/data-civil";

/**
 * Como ficou uma tarefa ligada ao item, contra o `hoje` da consulta (a API
 * decide): pendente de hoje em diante, pendente antes de hoje, concluída ou
 * "Não fiz".
 */
export type SituacaoTentativa =
  | "agendada"
  | "atrasada"
  | "concluida"
  | "nao_feita";

const SITUACOES: readonly SituacaoTentativa[] = [
  "agendada",
  "atrasada",
  "concluida",
  "nao_feita",
];

function ehSituacao(valor: unknown): valor is SituacaoTentativa {
  return (SITUACOES as readonly unknown[]).includes(valor);
}

/**
 * Um agendamento do histórico do item (`GET /backlog/itens/:id`, fase 47):
 * a tarefa ligada, para que dia e hora (`hora` e `horaFim` "HH:mm", ou
 * `null`) e como ficou. A tarefa excluída sai do histórico.
 */
export class AgendamentoDoItem {
  constructor(
    public readonly id: number,
    public readonly data: DataCivil,
    public readonly hora: string | null,
    public readonly horaFim: string | null,
    public readonly situacao: SituacaoTentativa,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({ id, data, hora, horaFim, situacao }: any): AgendamentoDoItem {
    const horario: unknown = hora ?? null;
    const termino: unknown = horaFim ?? null;
    return new AgendamentoDoItem(
      Number(id),
      dataCivil(String(data)),
      horario === null ? null : String(horario),
      termino === null ? null : String(termino),
      ehSituacao(situacao) ? situacao : "agendada",
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
