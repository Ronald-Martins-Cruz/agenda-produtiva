/**
 * A produtividade de um período, como `GET /produtividade` a devolve. O app
 * não calcula nada: `percentual` é inteiro de 0 a 100, ou `null` quando nada
 * conta ("—").
 */
export class Produtividade {
  constructor(
    public readonly pontosConcluidos: number,
    public readonly pontosTotais: number,
    public readonly percentual: number | null,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({
    pontosConcluidos,
    pontosTotais,
    percentual,
  }: any): Produtividade {
    const valor: unknown = percentual ?? null;
    return new Produtividade(
      Number(pontosConcluidos),
      Number(pontosTotais),
      valor === null ? null : Number(valor),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
