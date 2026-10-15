import { useContext } from "react";

import { ContextoPreferencias } from "./_contextoPreferencias";
import type { ValorPreferencias } from "./ValorPreferencias";

/** As preferências da sessão (dentro do `ProvedorPreferencias`). */
export function usePreferencias(): ValorPreferencias {
  const valor = useContext(ContextoPreferencias);
  if (valor === null) {
    throw new Error("usePreferencias precisa estar dentro de ProvedorPreferencias.");
  }
  return valor;
}
