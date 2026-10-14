import { useContext } from "react";

import { ContextoCategorias } from "./_contextoCategorias";
import type { ValorCategorias } from "./ValorCategorias";

/** As categorias da sessão (dentro do `ProvedorCategorias`). */
export function useCategorias(): ValorCategorias {
  const valor = useContext(ContextoCategorias);
  if (valor === null) {
    throw new Error("useCategorias precisa estar dentro de ProvedorCategorias.");
  }
  return valor;
}
