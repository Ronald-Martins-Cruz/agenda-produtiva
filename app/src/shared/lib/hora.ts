/**
 * Hora do dia como texto "HH:mm" (00:00 a 23:59), o formato da API e dos
 * campos de hora, e o minuto do dia (0 a 1439).
 */
const MINUTOS_NA_HORA = 60;
const HORA_VALIDA = /^([01]\d|2[0-3]):[0-5]\d$/;

/** O texto é uma hora "HH:mm" válida. */
export function ehHora(texto: string): boolean {
  return HORA_VALIDA.test(texto);
}

/** O minuto do dia de "HH:mm". */
export function minutosDaHora(hora: string): number {
  const [horas = 0, minutos = 0] = hora.split(":").map(Number);
  return horas * MINUTOS_NA_HORA + minutos;
}

/** "HH:mm" de um minuto do dia. */
export function horaDosMinutos(minutos: number): string {
  const horas = Math.floor(minutos / MINUTOS_NA_HORA);
  const resto = minutos % MINUTOS_NA_HORA;
  return `${String(horas).padStart(2, "0")}:${String(resto).padStart(2, "0")}`;
}
