import { createContext } from "react";

import type { ItemBacklog } from "@/entities/backlog";

/**
 * O que o clique num cartão faz (fase 49): abre os detalhes do item. O
 * `ProvedorAbrirItem` o põe em volta do quadro, e cada cartão o lê, sem a
 * função passar por cada lista e seção. `null`: o cartão não abre nada.
 */
export const ContextoAbrirItem = createContext<((item: ItemBacklog) => void) | null>(
  null,
);
