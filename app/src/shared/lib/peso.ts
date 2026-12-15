import { PESO_CASAS_DECIMAIS } from "@/shared/config/constantes";

import { formatarPontos } from "./pontos";

const PADRAO_DECIMAL = /^\d+(?:[.,]\d+)?$/;

/** O peso como texto inicial no campo (`5` → `"5"`, `2.5` → `"2,5"`). */
export function pesoDigitado(peso: number): string {
  return formatarPontos(peso);
}

/**
 * O número digitado no campo de peso, aceitando vírgula ou ponto como
 * separador decimal, positivo e com até `PESO_CASAS_DECIMAIS` casas, ou
 * `null` se vazio ou inválido.
 */
export function lerPeso(texto: string): number | null {
  const limpo = texto.trim();
  if (!PADRAO_DECIMAL.test(limpo)) {
    return null;
  }
  const normalizado = limpo.replace(",", ".");
  const parteDecimal = normalizado.split(".")[1];
  if (parteDecimal !== undefined && parteDecimal.length > PESO_CASAS_DECIMAIS) {
    return null;
  }
  const valor = Number(normalizado);
  return Number.isFinite(valor) && valor > 0 ? valor : null;
}

/** O texto digitado representa um peso válido para envio à API. */
export function pesoValido(texto: string): boolean {
  return lerPeso(texto) !== null;
}

/** Dois textos representam o mesmo peso ("2,5" e "2.5" são iguais). */
export function mesmoPeso(a: string, b: string): boolean {
  const va = lerPeso(a);
  const vb = lerPeso(b);
  if (va !== null || vb !== null) {
    return va === vb;
  }
  return a.trim() === b.trim();
}
