import { formatarPontos } from "@/shared/lib/pontos";

export const TEXTOS = {
  quadro: "Quadro do backlog",
  falhaCarga: "Não foi possível carregar o backlog.",
  falhaCriacao: "Não foi possível criar o item.",
  falhaAoMover: "Não foi possível mover o item.",
  adicionarUmItem: "Adicionar um item",
  tituloDoItem: "Título do item",
  placeholderDoTitulo: "Insira um título para o item",
  adicionar: "Adicionar",
  concluidos: "Concluídos",
  descartados: "Descartados",
} as const;

/** O número com a palavra no singular (1) ou no plural. */
function contagem(quantidade: number, singular: string, plural: string): string {
  return `${String(quantidade)} ${quantidade === 1 ? singular : plural}`;
}

/** "5 pts", "2,5 pts" ou "1 pt" no singular. */
export function textoDoPeso(peso: number): string {
  return `${formatarPontos(peso)} ${peso === 1 ? "pt" : "pts"}`;
}

/** O topo da lista: "3 itens · 16 pts", "1 item · 1 pt", "0 itens · 0 pts". */
export function resumoDaLista(totalItens: number, somaPesos: number): string {
  return `${contagem(totalItens, "item", "itens")} · ${textoDoPeso(somaPesos)}`;
}

/** "Itens de Saúde", o nome da lista dos cartões do quadro. */
export function nomeDosItens(categoria: string): string {
  return `Itens de ${categoria}`;
}

/** "Concluídos (2)", o botão da seção recolhida. */
export function rotuloDaSecao(nome: string, total: number): string {
  return `${nome} (${String(total)})`;
}

/** "Concluídos de Saúde", o nome da lista da seção. */
export function nomeDaSecao(nome: string, categoria: string): string {
  return `${nome} de ${categoria}`;
}

/** "Movendo: Marcar o dentista", o nome do cartão que segue o ponteiro. */
export function nomeDoFantasma(titulo: string): string {
  return `Movendo: ${titulo}`;
}
