import { createContext } from "react";

import type { ValorPreferencias } from "./ValorPreferencias";

export const ContextoPreferencias = createContext<ValorPreferencias | null>(null);
