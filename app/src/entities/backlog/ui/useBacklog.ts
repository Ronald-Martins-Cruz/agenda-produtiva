import { useContext } from "react";

import { ContextoBacklog } from "./_contextoBacklog";
import type { ValorBacklog } from "./ValorBacklog";

/** O quadro do backlog (dentro do `ProvedorBacklog`). */
export function useBacklog(): ValorBacklog {
  const valor = useContext(ContextoBacklog);
  if (valor === null) {
    throw new Error("useBacklog precisa estar dentro de ProvedorBacklog.");
  }
  return valor;
}
