import { ehCorDaPaleta, type CorCategoria } from "./CorCategoria";

/**
 * Uma categoria como `GET /categorias` a devolve (handoff 20): a categoria
 * (`paiId` nulo, com a cor) e, dentro dela, as subcategorias (`paiId` dela,
 * `cor` nula e sem subcategorias). As arquivadas vêm junto, marcadas.
 */
export class Categoria {
  constructor(
    public readonly id: number,
    public readonly nome: string,
    public readonly cor: CorCategoria | null,
    public readonly paiId: number | null,
    public readonly arquivada: boolean,
    public readonly subcategorias: readonly Categoria[],
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({
    id,
    nome,
    cor,
    paiId,
    arquivada,
    subcategorias,
  }: any): Categoria {
    const filhas: unknown = subcategorias;
    return new Categoria(
      Number(id),
      String(nome),
      ehCorDaPaleta(cor) ? cor : null,
      paiId === null || paiId === undefined ? null : Number(paiId),
      arquivada === true,
      Array.isArray(filhas) ? filhas.map((filha) => Categoria.deObjeto(filha)) : [],
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
