import { createContext } from "react";

import type { ValorAnalise } from "./ValorAnalise";

export const ContextoAnalise = createContext<ValorAnalise | null>(null);
