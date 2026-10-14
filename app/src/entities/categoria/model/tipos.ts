import type { CorCategoria } from "./CorCategoria";

/** O corpo do `POST /categorias`: uma categoria (com cor) ou uma subcategoria (com o pai). */
export type DadosNovaCategoria =
  | { nome: string; cor: CorCategoria }
  | { nome: string; paiId: number };

/**
 * O corpo do `PATCH /categorias/:id`: só o que muda. `cor` vale só na
 * categoria; `paiId` (mover), só na subcategoria. A API recusa o resto.
 */
export type MudancasCategoria = {
  nome?: string;
  cor?: CorCategoria;
  paiId?: number;
  arquivada?: boolean;
};
