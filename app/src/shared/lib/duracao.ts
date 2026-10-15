/**
 * Uma duração em minutos como texto, o formato da Análise (design §5.11) e
 * da carga planejada do cabeçalho dos dias (§4.3): um lugar só para os dois.
 */
const MINUTOS_NA_HORA = 60;
const DIGITOS_DOS_MINUTOS = 2;

/** "12 h 30", "12 h", "45 min" e "0 min"; os minutos em dois dígitos ("1 h 05"). */
export function textoDaDuracao(minutos: number): string {
  const horas = Math.floor(minutos / MINUTOS_NA_HORA);
  const resto = minutos % MINUTOS_NA_HORA;
  if (horas === 0) {
    return `${String(resto)} min`;
  }
  if (resto === 0) {
    return `${String(horas)} h`;
  }
  return `${String(horas)} h ${String(resto).padStart(DIGITOS_DOS_MINUTOS, "0")}`;
}
