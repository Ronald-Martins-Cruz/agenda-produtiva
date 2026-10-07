import { useContext } from "react";

import { ContextoAlteracoes } from "./_contextoAlteracoes";
import type { ValorAlteracoes } from "./ValorAlteracoes";

/** A última alteração e o `registrar` (dentro do `ProvedorAlteracoes`). */
export function useAlteracoes(): ValorAlteracoes {
  const valor = useContext(ContextoAlteracoes);
  if (valor === null) {
    throw new Error("useAlteracoes precisa estar dentro de ProvedorAlteracoes.");
  }
  return valor;
}
