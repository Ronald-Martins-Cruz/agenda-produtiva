import { MINUTOS_NA_HORA } from "../model";

/**
 * Uma altura (ou distância a partir da meia-noite) em CSS, para `minutos` do
 * dia, pela altura da hora da grade (token `--altura-hora`). Nenhuma medida
 * em px fica no componente.
 */
export function alturaDosMinutos(minutos: number): string {
  return `calc(var(--altura-hora) * ${String(minutos / MINUTOS_NA_HORA)})`;
}
