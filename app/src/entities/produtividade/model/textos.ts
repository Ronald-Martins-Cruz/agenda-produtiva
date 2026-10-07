import type { Produtividade } from "./Produtividade";

/** "78%", ou "—" quando nada conta. */
export function textoDoPercentual(percentual: number | null): string {
  return percentual === null ? "—" : `${String(percentual)}%`;
}

/** "18 de 23 pontos" ("0 de 1 ponto" no singular). */
export function textoDosPontos(produtividade: Produtividade): string {
  const palavra = produtividade.pontosTotais === 1 ? "ponto" : "pontos";
  return `${String(produtividade.pontosConcluidos)} de ${String(produtividade.pontosTotais)} ${palavra}`;
}
