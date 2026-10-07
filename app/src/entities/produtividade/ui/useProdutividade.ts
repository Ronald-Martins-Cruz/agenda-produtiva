import { useContext } from "react";

import { ContextoProdutividade } from "./_contextoProdutividade";
import type { ValorProdutividade } from "./ValorProdutividade";

/** A produtividade do período exibido e dos dias (dentro do `ProvedorProdutividade`). */
export function useProdutividade(): ValorProdutividade {
  const valor = useContext(ContextoProdutividade);
  if (valor === null) {
    throw new Error(
      "useProdutividade precisa estar dentro de ProvedorProdutividade.",
    );
  }
  return valor;
}
