import { dataCivil, type DataCivil } from "@/shared/lib/data-civil";

import { Produtividade } from "./Produtividade";

/** Um item de `GET /produtividade/dias`: a produtividade de um dia que conta. */
export class ProdutividadeDoDia extends Produtividade {
  constructor(
    public readonly data: DataCivil,
    pontosConcluidos: number,
    pontosTotais: number,
    percentual: number | null,
  ) {
    super(pontosConcluidos, pontosTotais, percentual);
  }

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static override deObjeto({ data, ...resto }: any): ProdutividadeDoDia {
    const base = Produtividade.deObjeto(resto);
    return new ProdutividadeDoDia(
      dataCivil(String(data)),
      base.pontosConcluidos,
      base.pontosTotais,
      base.percentual,
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
