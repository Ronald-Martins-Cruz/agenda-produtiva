import { createContext } from "react";

import type { ValorCategorias } from "./ValorCategorias";

export const ContextoCategorias = createContext<ValorCategorias | null>(null);
