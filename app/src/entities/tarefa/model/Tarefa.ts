import { dataCivil, type DataCivil } from "@/shared/lib/data-civil";

import { duracaoDoHorario } from "./horario";
import { OrigemBacklog } from "./OrigemBacklog";
import { Repeticao } from "./Repeticao";

/** O número que a API manda, ou `null` quando ela manda nulo (ou nada). */
function numeroOuNulo(valor: unknown): number | null {
  return valor === null || valor === undefined ? null : Number(valor);
}

/**
 * Uma tarefa como `GET /tarefas/:id` a devolve: a avulsa ou a série inteira.
 * Numa série, `data` é a data de início (a primeira ocorrência), e
 * `concluida` é sempre `false` (a conclusão é de cada ocorrência, e só
 * aparece em `GET /ocorrencias`).
 */
export class Tarefa {
  constructor(
    public readonly id: number,
    public readonly titulo: string,
    public readonly descricao: string,
    public readonly data: DataCivil,
    public readonly hora: string | null,
    /** O término "HH:mm" (menor que a hora: no dia seguinte), ou `null` sem hora. */
    public readonly horaFim: string | null,
    /**
     * A duração da de dia inteiro, em minutos (fase 56), ou `null`: sem
     * duração, e sempre na tarefa com hora (a duração dela é a do término).
     */
    public readonly duracaoMinutos: number | null,
    public readonly peso: number,
    /** A categoria ou subcategoria (obrigatória desde a fase 27). */
    public readonly categoriaId: number,
    public readonly concluida: boolean,
    /**
     * O tempo realizado informado da avulsa concluída com duração (fase 58),
     * ou `null` (feita no planejado, ou sem tempo). Na série, sempre `null`:
     * o tempo é de cada ocorrência, e só aparece em `GET /ocorrencias`.
     */
    public readonly minutosRealizados: number | null,
    public readonly repeticao: Repeticao | null,
    /** O item do backlog de onde a tarefa veio (fase 47), ou `null`. */
    public readonly origemBacklog: OrigemBacklog | null,
  ) {}

  /**
   * Em quanto tempo a avulsa concluída com duração foi feita (fase 58): o
   * realizado informado, ou o planejado sem ele (o do início ao término, ou
   * a duração da de dia inteiro). `null` na que não está concluída, na sem
   * duração e na série, cujo tempo é de cada ocorrência.
   */
  get minutosFeitos(): number | null {
    const planejado =
      this.hora === null
        ? this.duracaoMinutos
        : duracaoDoHorario(this.hora, this.horaFim ?? "");
    if (!this.concluida || planejado === null) {
      return null;
    }
    return this.minutosRealizados ?? planejado;
  }

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({
    id,
    titulo,
    descricao,
    data,
    hora,
    horaFim,
    duracaoMinutos,
    peso,
    categoriaId,
    concluida,
    minutosRealizados,
    repeticao,
    origemBacklog,
  }: any): Tarefa {
    const horario: unknown = hora ?? null;
    const termino: unknown = horaFim ?? null;
    const regra: unknown = repeticao ?? null;
    return new Tarefa(
      Number(id),
      String(titulo),
      String(descricao ?? ""),
      dataCivil(String(data)),
      horario === null ? null : String(horario),
      termino === null ? null : String(termino),
      numeroOuNulo(duracaoMinutos),
      Number(peso),
      Number(categoriaId),
      Boolean(concluida),
      numeroOuNulo(minutosRealizados),
      regra === null ? null : Repeticao.deObjeto(regra),
      OrigemBacklog.ouNulo(origemBacklog),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
