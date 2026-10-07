import { dataCivil, type DataCivil } from "@/shared/lib/data-civil";

const MINUTOS_NA_HORA = 60;

/**
 * Uma tarefa num dia, como `GET /ocorrencias` a devolve: a avulsa, ou uma
 * ocorrência de série já expandida pela API (o app não expande nada).
 * `dataOriginal` identifica a ocorrência de série (mesmo depois de movida) e
 * é `null` na avulsa; `data` é o dia em que ela está; `hora` é "HH:mm" ou
 * `null` (dia inteiro).
 */
export class Ocorrencia {
  constructor(
    public readonly tarefaId: number,
    public readonly dataOriginal: DataCivil | null,
    public readonly data: DataCivil,
    public readonly hora: string | null,
    public readonly titulo: string,
    public readonly descricao: string,
    public readonly peso: number,
    public readonly concluida: boolean,
    public readonly repetida: boolean,
  ) {}

  /** Identidade estável na lista: a tarefa e, numa série, a data original. */
  get chave(): string {
    return `${String(this.tarefaId)}|${this.dataOriginal ?? ""}`;
  }

  /** O minuto do dia em que começa (0 a 1439), ou `null` sem hora. */
  get minutos(): number | null {
    if (this.hora === null) {
      return null;
    }
    const [horas = 0, minutos = 0] = this.hora.split(":").map(Number);
    return horas * MINUTOS_NA_HORA + minutos;
  }

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({
    tarefaId,
    dataOriginal,
    data,
    hora,
    titulo,
    descricao,
    peso,
    concluida,
    repetida,
  }: any): Ocorrencia {
    const original: unknown = dataOriginal ?? null;
    const horario: unknown = hora ?? null;
    return new Ocorrencia(
      Number(tarefaId),
      original === null ? null : dataCivil(String(original)),
      dataCivil(String(data)),
      horario === null ? null : String(horario),
      String(titulo),
      String(descricao ?? ""),
      Number(peso),
      Boolean(concluida),
      Boolean(repetida),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
