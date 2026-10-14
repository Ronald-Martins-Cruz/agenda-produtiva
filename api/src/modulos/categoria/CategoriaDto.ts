import {
  type Categoria,
  type CorCategoria,
  ordenarPorNome,
} from "./Categoria.js";

/**
 * Representacao HTTP da categoria, como o `GET /categorias` a mostra: sem
 * `usuarioId`, com `arquivada` derivada e as subcategorias dentro (vazia numa
 * subcategoria).
 */
export class CategoriaDto {
  readonly id: number;
  readonly nome: string;
  /** Nula na subcategoria: a tela usa a do pai. */
  readonly cor: CorCategoria | null;
  readonly paiId: number | null;
  readonly arquivada: boolean;
  readonly subcategorias: CategoriaDto[];

  constructor(categoria: Categoria, subcategorias: readonly Categoria[] = []) {
    this.id = categoria.id;
    this.nome = categoria.nome;
    this.cor = categoria.cor;
    this.paiId = categoria.paiId;
    this.arquivada = categoria.arquivada;
    this.subcategorias = ordenarPorNome(subcategorias).map(
      (subcategoria) => new CategoriaDto(subcategoria),
    );
  }
}

/** As categorias do usuario em arvore: as subcategorias dentro do pai. */
export function montarArvore(categorias: readonly Categoria[]): CategoriaDto[] {
  return ordenarPorNome(categorias.filter((categoria) => !categoria.ehSubcategoria)).map(
    (categoria) =>
      new CategoriaDto(
        categoria,
        categorias.filter((subcategoria) => subcategoria.paiId === categoria.id),
      ),
  );
}
