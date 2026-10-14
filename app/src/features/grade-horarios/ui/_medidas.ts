import { MINUTOS_NA_HORA } from "../model";

/**
 * Uma altura (ou distância a partir da meia-noite) em CSS, para `minutos` do
 * dia, pela altura da hora da grade (token `--altura-hora`). Nenhuma medida
 * em px fica no componente.
 */
export function alturaDosMinutos(minutos: number): string {
  return `calc(var(--altura-hora) * ${String(minutos / MINUTOS_NA_HORA)})`;
}

/**
 * A partir de quantos minutos desenhados o bloco mostra o título e o
 * intervalo em duas linhas, como no Google; abaixo disso, título e início
 * numa linha só. É o que cabe: duas linhas de `text-xs` com `leading-tight`
 * (15 px cada), o respiro de cima e de baixo (4 px) e a borda (2 px) somam
 * 36 px, que são 45 min na hora de 48 px (`--altura-hora`, 3rem).
 */
export const MINUTOS_PARA_DUAS_LINHAS = 45;
