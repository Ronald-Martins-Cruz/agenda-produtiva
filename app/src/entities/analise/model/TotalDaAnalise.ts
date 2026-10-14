import { NumerosDaAnalise } from "./NumerosDaAnalise";

/**
 * Todas as ocorrências do período. Em pontos, é o painel: `concluido` é o N
 * e `contam` é o M do "N de M pontos", e `cumprimento` é o percentual.
 */
export class TotalDaAnalise {
  constructor(
    public readonly pontos: NumerosDaAnalise,
    public readonly minutos: NumerosDaAnalise,
    /** Quantas ocorrências do período não têm hora (fora dos minutos). */
    public readonly diaInteiro: number,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({ pontos, minutos, diaInteiro }: any): TotalDaAnalise {
    return new TotalDaAnalise(
      NumerosDaAnalise.deObjeto(pontos),
      NumerosDaAnalise.deObjeto(minutos),
      Number(diaInteiro),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
