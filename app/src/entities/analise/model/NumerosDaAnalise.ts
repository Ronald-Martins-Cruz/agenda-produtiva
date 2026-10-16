/**
 * Os quatro números de uma linha da Análise, em pontos (pesos) ou em minutos
 * (duração), como `GET /analise` os devolve (handoff 29). O app não calcula
 * nada: `cumprimento` é inteiro de 0 a 100, ou `null` quando nada conta
 * ("—").
 */
export class NumerosDaAnalise {
  constructor(
    /** Todas as ocorrências do período, inclusive as futuras pendentes. */
    public readonly planejado: number,
    /** As concluídas do período. */
    public readonly concluido: number,
    /** As que contam: até hoje e as futuras já concluídas ou marcadas "Não fiz". */
    public readonly contam: number,
    public readonly cumprimento: number | null,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({
    planejado,
    concluido,
    contam,
    cumprimento,
  }: any): NumerosDaAnalise {
    const valor: unknown = cumprimento ?? null;
    return new NumerosDaAnalise(
      Number(planejado),
      Number(concluido),
      Number(contam),
      valor === null ? null : Number(valor),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
