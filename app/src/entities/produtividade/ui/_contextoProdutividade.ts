import { createContext } from "react";

import type { ValorProdutividade } from "./ValorProdutividade";

export const ContextoProdutividade =
  createContext<ValorProdutividade | null>(null);
