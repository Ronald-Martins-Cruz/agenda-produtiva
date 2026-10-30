/**
 * A subcategoria de um item do backlog, como o `GET /backlog` a dá
 * (`subcategoria: { id, nome }`): o cartão a mostra como etiqueta. O item da
 * própria categoria (a raiz da lista) não tem.
 */
export class SubcategoriaDoItem {
  constructor(
    public readonly id: number,
    public readonly nome: string,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({ id, nome }: any): SubcategoriaDoItem {
    return new SubcategoriaDoItem(Number(id), String(nome));
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
