import { dataCivil, type DataCivil } from "@/shared/lib/data-civil";

/**
 * Um valor da meta e o dia de onde ele vale (`desde`): na semanal, o domingo
 * da semana em que o valor começou; na fixa, há um só, desde o `de`. O valor
 * está na unidade gravada: percentual, vezes ou minutos.
 */
export class VigenciaDaMeta {
  constructor(
    public readonly desde: DataCivil,
    public readonly valor: number,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({ desde, valor }: any): VigenciaDaMeta {
    return new VigenciaDaMeta(dataCivil(String(desde)), Number(valor));
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
