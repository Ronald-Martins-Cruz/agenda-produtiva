import { useContext } from "react";

import { ContextoOcorrencias } from "./_contextoOcorrencias";
import type { ValorOcorrencias } from "./ValorOcorrencias";

/** As ocorrências do período visível e o `recarregar` (dentro do `ProvedorOcorrencias`). */
export function useOcorrencias(): ValorOcorrencias {
  const valor = useContext(ContextoOcorrencias);
  if (valor === null) {
    throw new Error(
      "useOcorrencias precisa estar dentro de ProvedorOcorrencias.",
    );
  }
  return valor;
}
