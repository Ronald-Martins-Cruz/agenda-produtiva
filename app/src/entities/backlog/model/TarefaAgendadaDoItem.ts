import { dataCivil, type DataCivil } from "@/shared/lib/data-civil";

/**
 * A tarefa ligada pendente de um item (fase 47), inclusive a atrasada: o
 * agendamento em curso, como cada item do `GET /backlog` o traz
 * (`tarefaAgendada`). `hora` e `horaFim` são "HH:mm", ou `null` sem hora.
 */
export class TarefaAgendadaDoItem {
  constructor(
    public readonly id: number,
    public readonly data: DataCivil,
    public readonly hora: string | null,
    public readonly horaFim: string | null,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({ id, data, hora, horaFim }: any): TarefaAgendadaDoItem {
    const horario: unknown = hora ?? null;
    const termino: unknown = horaFim ?? null;
    return new TarefaAgendadaDoItem(
      Number(id),
      dataCivil(String(data)),
      horario === null ? null : String(horario),
      termino === null ? null : String(termino),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
