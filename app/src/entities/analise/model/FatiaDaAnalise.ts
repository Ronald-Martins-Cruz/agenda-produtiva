import { dataCivil, type DataCivil } from "@/shared/lib/data-civil";

import { ConcluidoDaFatia } from "./ConcluidoDaFatia";

/**
 * Uma fatia do período (um dia, uma semana de domingo a sábado ou um mês,
 * cortados nas bordas do período), com o concluído de cada um que concluiu
 * algo nela, na ordem do `GET /analise`. A fatia sem nada vem com
 * `concluido` vazio.
 */
export class FatiaDaAnalise {
  constructor(
    public readonly de: DataCivil,
    public readonly ate: DataCivil,
    public readonly concluido: readonly ConcluidoDaFatia[],
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({ de, ate, concluido }: any): FatiaDaAnalise {
    const lista: unknown = concluido;
    return new FatiaDaAnalise(
      dataCivil(String(de)),
      dataCivil(String(ate)),
      Array.isArray(lista)
        ? lista.map((item) => ConcluidoDaFatia.deObjeto(item))
        : [],
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
