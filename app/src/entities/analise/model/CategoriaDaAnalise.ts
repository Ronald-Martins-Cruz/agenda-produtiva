import { NumerosDaAnalise } from "./NumerosDaAnalise";
import { SubcategoriaDaAnalise } from "./SubcategoriaDaAnalise";

/**
 * Uma categoria com alguma ocorrência no período (nela ou numa subcategoria),
 * arquivada inclusive, na ordem da API (pt-BR). Os números somam exatamente
 * as `subcategorias` dela, a "geral" incluída.
 */
export class CategoriaDaAnalise {
  constructor(
    public readonly id: number,
    public readonly nome: string,
    /** O nome da cor na paleta (`"verde"`), como a API guarda. */
    public readonly cor: string,
    public readonly arquivada: boolean,
    public readonly pontos: NumerosDaAnalise,
    public readonly minutos: NumerosDaAnalise,
    public readonly diaInteiro: number,
    public readonly subcategorias: readonly SubcategoriaDaAnalise[],
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({
    id,
    nome,
    cor,
    arquivada,
    pontos,
    minutos,
    diaInteiro,
    subcategorias,
  }: any): CategoriaDaAnalise {
    const filhas: unknown = subcategorias;
    return new CategoriaDaAnalise(
      Number(id),
      String(nome),
      String(cor),
      arquivada === true,
      NumerosDaAnalise.deObjeto(pontos),
      NumerosDaAnalise.deObjeto(minutos),
      Number(diaInteiro),
      Array.isArray(filhas)
        ? filhas.map((filha) => SubcategoriaDaAnalise.deObjeto(filha))
        : [],
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
