import { createContext } from "react";

import type { ValorOcorrencias } from "./ValorOcorrencias";

export const ContextoOcorrencias = createContext<ValorOcorrencias | null>(
  null,
);
