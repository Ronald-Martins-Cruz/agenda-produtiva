import type { ReactNode } from "react";

import type { ItemBacklog } from "@/entities/backlog";

import { ContextoAbrirItem } from "./_contextoAbrirItem";

type PropsProvedorAbrirItem = {
  /** Chamado com o item do cartão clicado (o do quadro, concluído ou descartado). */
  aoAbrirItem: (item: ItemBacklog) => void;
  children: ReactNode;
};

/**
 * O que o clique num cartão do `QuadroBacklog` faz (fase 49): a rota o põe em
 * volta do quadro e abre os detalhes do item. Sem ele, o cartão não abre
 * nada.
 */
export function ProvedorAbrirItem({ aoAbrirItem, children }: PropsProvedorAbrirItem) {
  return (
    <ContextoAbrirItem.Provider value={aoAbrirItem}>{children}</ContextoAbrirItem.Provider>
  );
}
