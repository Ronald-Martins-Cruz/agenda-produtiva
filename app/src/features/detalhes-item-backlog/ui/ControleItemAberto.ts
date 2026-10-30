import type { ItemBacklog } from "@/entities/backlog";

/** O estado dos detalhes do item que a rota guarda (`useItemAberto`). */
export type ControleItemAberto = {
  /** O item aberto (como o cartão o mostrava), ou `null` com a janela fechada. */
  item: ItemBacklog | null;
  /** Muda a cada abertura: a janela remonta do zero. */
  abertura: number;
  abrir: (item: ItemBacklog) => void;
  fechar: () => void;
};
