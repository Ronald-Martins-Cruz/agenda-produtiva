import { dataCivil, type DataCivil } from "@/shared/lib/data-civil";

/**
 * Um item de `GET /analise/dias`: o planejado de um dia com alguma tarefa,
 * como a API o soma (o planejado da Análise, dia a dia, de qualquer estado).
 * `pontos` é a soma dos pesos; `minutos`, a das durações das que têm horário,
 * inteiras no dia do início; `diaInteiro`, quantas não têm horário (entram
 * nos pontos e ficam fora dos minutos). O app não soma nada.
 */
export class CargaDoDia {
  constructor(
    public readonly data: DataCivil,
    public readonly pontos: number,
    public readonly minutos: number,
    public readonly diaInteiro: number,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({ data, pontos, minutos, diaInteiro }: any): CargaDoDia {
    return new CargaDoDia(
      dataCivil(String(data)),
      Number(pontos),
      Number(minutos),
      Number(diaInteiro),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
