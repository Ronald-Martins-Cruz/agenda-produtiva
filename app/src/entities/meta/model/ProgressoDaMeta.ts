import { dataCivil, type DataCivil } from "@/shared/lib/data-civil";

import { ehVereditoMeta, type VereditoMeta } from "./definicaoDaMeta";

/**
 * Um período julgado, como a API o dá (handoff 57, `ProgressoMeta`): uma
 * semana da semanal, ou o período inteiro da fixa. `valor` é o que vale nele
 * e `numero`, o que se fez, na mesma unidade (percentual, vezes ou minutos);
 * `numero` é nulo só na produtividade sem nada que conte (a neutra). Nada
 * daqui se calcula na tela.
 */
export class ProgressoDaMeta {
  constructor(
    public readonly de: DataCivil,
    public readonly ate: DataCivil,
    public readonly valor: number,
    public readonly numero: number | null,
    public readonly veredito: VereditoMeta,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({ de, ate, valor, numero, veredito }: any): ProgressoDaMeta {
    return new ProgressoDaMeta(
      dataCivil(String(de)),
      dataCivil(String(ate)),
      Number(valor),
      numero === null || numero === undefined ? null : Number(numero),
      ehVereditoMeta(veredito) ? veredito : "em_andamento",
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
