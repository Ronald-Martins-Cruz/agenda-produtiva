import { dataCivil, type DataCivil } from "@/shared/lib/data-civil";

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
    public readonly peso: number,
    public readonly concluida: boolean,
    public readonly repeticao: Repeticao | null,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({
    id,
    titulo,
    descricao,
    data,
    hora,
    peso,
    concluida,
    repeticao,
  }: any): Tarefa {
    const horario: unknown = hora ?? null;
    const regra: unknown = repeticao ?? null;
    return new Tarefa(
      Number(id),
      String(titulo),
      String(descricao ?? ""),
      dataCivil(String(data)),
      horario === null ? null : String(horario),
      Number(peso),
      Boolean(concluida),
      regra === null ? null : Repeticao.deObjeto(regra),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
