import { createContext } from "react";

import type { ValorAlteracoes } from "./ValorAlteracoes";

export const ContextoAlteracoes = createContext<ValorAlteracoes | null>(null);
