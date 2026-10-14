import { CategoriaDaAnalise } from "./CategoriaDaAnalise";
import { TotalDaAnalise } from "./TotalDaAnalise";

/**
 * A Análise de um período, como `GET /analise?de&ate&hoje` a devolve
 * (handoff 29): as categorias com tarefa no período e o total.
 */
export class Analise {
  constructor(
    public readonly categorias: readonly CategoriaDaAnalise[],
    public readonly total: TotalDaAnalise,
  ) {}

  /** Nenhuma ocorrência no período (todo peso é pelo menos 1). */
  get vazia(): boolean {
    return this.total.pontos.planejado === 0;
  }

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({ categorias, total }: any): Analise {
    const lista: unknown = categorias;
    return new Analise(
      Array.isArray(lista)
        ? lista.map((categoria) => CategoriaDaAnalise.deObjeto(categoria))
        : [],
      TotalDaAnalise.deObjeto(total),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
