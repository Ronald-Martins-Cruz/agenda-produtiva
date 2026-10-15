import { FatiaDaAnalise } from "./FatiaDaAnalise";

/**
 * Como a API fatiou o período, pelo tamanho dele (design §4.4): por dia, por
 * semana de domingo a sábado ou por mês. Quem decide é a API; o app só lê.
 */
export const TIPOS_DE_FATIA = ["dia", "semana", "mes"] as const;

export type TipoDeFatia = (typeof TIPOS_DE_FATIA)[number];

function ehTipoDeFatia(valor: unknown): valor is TipoDeFatia {
  return TIPOS_DE_FATIA.some((tipo) => tipo === valor);
}

/** A API sempre manda um dos três; este só cobre o tipo. */
const TIPO_SEM_RESPOSTA: TipoDeFatia = "dia";

/**
 * O concluído do período fatiado, como `GET /analise/fatias?de&ate[&categoria]`
 * o devolve (handoff 29): o tipo da fatia e todas as fatias, em ordem de
 * data, cada uma só com quem concluiu algo nela (as barras preenchem os
 * zeros). Sem `categoria`, por categoria; com ela, pelas subcategorias dela
 * e pela "geral".
 */
export class FatiasDaAnalise {
  constructor(
    public readonly tipo: TipoDeFatia,
    public readonly fatias: readonly FatiaDaAnalise[],
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({ tipo, fatias }: any): FatiasDaAnalise {
    const lista: unknown = fatias;
    return new FatiasDaAnalise(
      ehTipoDeFatia(tipo) ? tipo : TIPO_SEM_RESPOSTA,
      Array.isArray(lista)
        ? lista.map((fatia) => FatiaDaAnalise.deObjeto(fatia))
        : [],
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
