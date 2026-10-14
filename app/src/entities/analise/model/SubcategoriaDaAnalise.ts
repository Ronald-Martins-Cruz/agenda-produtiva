import { NumerosDaAnalise } from "./NumerosDaAnalise";

/**
 * Uma linha embaixo da categoria na Análise: uma subcategoria com tarefa no
 * período, ou a "geral" (`geral: true`, com o id e o nome da própria
 * categoria), que é o que está direto nela e vem primeiro.
 */
export class SubcategoriaDaAnalise {
  constructor(
    public readonly id: number,
    public readonly nome: string,
    public readonly geral: boolean,
    public readonly arquivada: boolean,
    public readonly pontos: NumerosDaAnalise,
    public readonly minutos: NumerosDaAnalise,
    /** Quantas ocorrências do período não têm hora (fora dos minutos). */
    public readonly diaInteiro: number,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({
    id,
    nome,
    geral,
    arquivada,
    pontos,
    minutos,
    diaInteiro,
  }: any): SubcategoriaDaAnalise {
    return new SubcategoriaDaAnalise(
      Number(id),
      String(nome),
      geral === true,
      arquivada === true,
      NumerosDaAnalise.deObjeto(pontos),
      NumerosDaAnalise.deObjeto(minutos),
      Number(diaInteiro),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
