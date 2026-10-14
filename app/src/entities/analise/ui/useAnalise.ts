import { useContext } from "react";

import { ContextoAnalise } from "./_contextoAnalise";
import type { ValorAnalise } from "./ValorAnalise";

/** A Análise do período (dentro do `ProvedorAnalise`). */
export function useAnalise(): ValorAnalise {
  const valor = useContext(ContextoAnalise);
  if (valor === null) {
    throw new Error("useAnalise precisa estar dentro de ProvedorAnalise.");
  }
  return valor;
}
