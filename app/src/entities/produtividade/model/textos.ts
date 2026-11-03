import { pontosComUmaCasa } from "@/shared/lib/pontos";

import type { Produtividade } from "./Produtividade";

/** "78%", ou "—" quando nada conta. */
export function textoDoPercentual(percentual: number | null): string {
  return percentual === null ? "—" : `${String(percentual)}%`;
}

/**
 * "18 de 23 pontos" ("0 de 1 ponto" no singular, pelo total). O concluído,
 * que o tempo realizado deixa quebrado (fase 58), vai com uma casa, para
 * baixo: "17,6 de 23 pontos".
 */
export function textoDosPontos(produtividade: Produtividade): string {
  const palavra = produtividade.pontosTotais === 1 ? "ponto" : "pontos";
  return `${pontosComUmaCasa(produtividade.pontosConcluidos)} de ${String(produtividade.pontosTotais)} ${palavra}`;
}
