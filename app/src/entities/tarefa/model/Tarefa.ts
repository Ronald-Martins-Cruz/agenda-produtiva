import { dataCivil, type DataCivil } from "@/shared/lib/data-civil";

import { OrigemBacklog } from "./OrigemBacklog";
import { Repeticao } from "./Repeticao";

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
    public readonly repeticao: Repeticao | null,
    /** O item do backlog de onde a tarefa veio (fase 47), ou `null`. */
    public readonly origemBacklog: OrigemBacklog | null,
  ) {}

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
    repeticao,
    origemBacklog,
  }: any): Tarefa {
    const horario: unknown = hora ?? null;
    const termino: unknown = horaFim ?? null;
    const duracao: unknown = duracaoMinutos ?? null;
    const regra: unknown = repeticao ?? null;
    return new Tarefa(
      Number(id),
      String(titulo),
      String(descricao ?? ""),
      dataCivil(String(data)),
      horario === null ? null : String(horario),
      termino === null ? null : String(termino),
      duracao === null ? null : Number(duracao),
      Number(peso),
      Number(categoriaId),
      Boolean(concluida),
      regra === null ? null : Repeticao.deObjeto(regra),
      OrigemBacklog.ouNulo(origemBacklog),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
