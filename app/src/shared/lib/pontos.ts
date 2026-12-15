/**
 * Os pontos como a tela os mostra (escopo v3.2 §2.1, fase 58). Com o tempo
 * realizado, o concluído deixa de ser inteiro, e a API o manda com até três
 * casas (`4.166`); a tela mostra uma casa, arredondada para baixo, sem o
 * ",0", com vírgula. A conta é em inteiros (os milésimos, como a API soma),
 * para o ponto flutuante não errar a casa (`0.3 × 10`, `4.1 × 1000`).
 */
const MILESIMOS_POR_PONTO = 1000;
const MILESIMOS_POR_DECIMO = 100;
const DECIMOS_POR_PONTO = 10;
const DIGITOS_MILESIMOS = 3;

/** "17,6" de `17.65`, "4" de `4`, "4,9" de `4.999`: uma casa, para baixo. */
export function pontosComUmaCasa(pontos: number): string {
  const milesimos = Math.round(pontos * MILESIMOS_POR_PONTO);
  const decimos = Math.floor(milesimos / MILESIMOS_POR_DECIMO);
  const inteiro = Math.floor(decimos / DECIMOS_POR_PONTO);
  const casa = decimos % DECIMOS_POR_PONTO;
  return casa === 0 ? String(inteiro) : `${String(inteiro)},${String(casa)}`;
}

/**
 * Pontos exatos (até três casas), com vírgula e sem zeros à direita:
 * `5` → `"5"`, `2.5` → `"2,5"`, `0.25` → `"0,25"`, `1000.125` → `"1000,125"`.
 */
export function formatarPontos(pontos: number): string {
  const milesimos = Math.round(pontos * MILESIMOS_POR_PONTO);
  const inteiro = Math.floor(milesimos / MILESIMOS_POR_PONTO);
  const resto = milesimos % MILESIMOS_POR_PONTO;
  if (resto === 0) {
    return String(inteiro);
  }
  const decimais = String(resto).padStart(DIGITOS_MILESIMOS, "0").replace(/0+$/, "");
  return `${String(inteiro)},${decimais}`;
}
