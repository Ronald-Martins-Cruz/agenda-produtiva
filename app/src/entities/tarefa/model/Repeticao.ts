import { dataCivil, type DataCivil } from "@/shared/lib/data-civil";

export type FrequenciaRepeticao = "diaria" | "semanal" | "mensal" | "anual";

/** Na mensal: o dia do mês da data de início, ou o dia da semana dela na 1ª a 4ª semana, ou na última (-1). */
export type MensalRepeticao =
  | { tipo: "diaDoMes" }
  | { tipo: "diaDaSemana"; ordinal: 1 | 2 | 3 | 4 | -1 };

export type TerminoRepeticao =
  | { tipo: "nunca" }
  | { tipo: "em"; data: DataCivil }
  | { tipo: "apos"; ocorrencias: number };

const ORDINAIS = [1, 2, 3, 4, -1] as const;

/* eslint-disable @typescript-eslint/no-explicit-any */
function mensalDe(mensal: any): MensalRepeticao | null {
  if (mensal?.tipo === "diaDoMes") {
    return { tipo: "diaDoMes" };
  }
  if (mensal?.tipo === "diaDaSemana") {
    const ordinal = ORDINAIS.find((valor) => valor === Number(mensal.ordinal));
    return ordinal === undefined ? null : { tipo: "diaDaSemana", ordinal };
  }
  return null;
}

function terminoDe(termino: any): TerminoRepeticao {
  if (termino?.tipo === "em") {
    return { tipo: "em", data: dataCivil(String(termino.data)) };
  }
  if (termino?.tipo === "apos") {
    return { tipo: "apos", ocorrencias: Number(termino.ocorrencias) };
  }
  return { tipo: "nunca" };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/**
 * A repetição de uma série, como `GET /tarefas/:id` a devolve (design §3 e
 * §8.3). O dia do mês, o dia da semana da mensal e o dia e o mês da anual não
 * estão aqui: vêm da data de início da série (a `data` da tarefa).
 * `diasSemana` (0 = domingo) só tem valores na semanal, em ordem crescente;
 * `mensal` só existe na mensal.
 */
export class Repeticao {
  constructor(
    public readonly frequencia: FrequenciaRepeticao,
    public readonly intervalo: number,
    public readonly diasSemana: readonly number[],
    public readonly mensal: MensalRepeticao | null,
    public readonly termino: TerminoRepeticao,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({
    frequencia,
    intervalo,
    diasSemana,
    mensal,
    termino,
  }: any): Repeticao {
    const dias: unknown = diasSemana ?? [];
    return new Repeticao(
      frequencia as FrequenciaRepeticao,
      Number(intervalo),
      Array.isArray(dias) ? dias.map(Number) : [],
      mensalDe(mensal),
      terminoDe(termino),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */

  /**
   * A repetição como a API a recebe em `POST /tarefas` e `PATCH /tarefas/:id`
   * (o inverso de `deObjeto`; o `JSON.stringify` do corpo chama este método):
   * a união por `frequencia`, com `diasSemana` só na semanal e `mensal` só na
   * mensal, porque o esquema da API recusa campo de outra frequência.
   */
  toJSON(): object {
    const comum = {
      frequencia: this.frequencia,
      intervalo: this.intervalo,
      termino: this.termino,
    };
    if (this.frequencia === "semanal") {
      return { ...comum, diasSemana: this.diasSemana };
    }
    if (this.frequencia === "mensal") {
      return { ...comum, mensal: this.mensal };
    }
    return comum;
  }
}
