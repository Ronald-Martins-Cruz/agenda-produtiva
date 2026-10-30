import { useContext } from "react";

import type { ItemBacklog } from "@/entities/backlog";

import { ContextoAbrirItem } from "./_contextoAbrirItem";

/**
 * O `onClick` do cartão (fase 49): abre os detalhes do item, pelo
 * `ProvedorAbrirItem`; sem ele, `undefined`, e o cartão não abre nada. O
 * clique do fim de um arraste não chega aqui (`useEngolirClique`).
 */
export function useAbrirItem(item: ItemBacklog): (() => void) | undefined {
  const abrir = useContext(ContextoAbrirItem);
  if (abrir === null) {
    return undefined;
  }
  return () => {
    abrir(item);
  };
}
