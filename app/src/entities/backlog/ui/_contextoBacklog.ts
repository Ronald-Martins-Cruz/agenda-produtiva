import { createContext } from "react";

import type { ValorBacklog } from "./ValorBacklog";

export const ContextoBacklog = createContext<ValorBacklog | null>(null);
