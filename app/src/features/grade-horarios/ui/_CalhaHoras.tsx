import { HORAS_NO_DIA, MINUTOS_NA_HORA } from "../model";
import { alturaDosMinutos } from "./_medidas";
import { textoDaHora } from "./_textos";

/** De 01:00 a 23:00: a meia-noite do topo fica sem rótulo, como no Google. */
const HORAS_ROTULADAS = Array.from(
  { length: HORAS_NO_DIA - 1 },
  (_, indice) => (indice + 1) * MINUTOS_NA_HORA,
);

/** A calha à esquerda da grade, com o rótulo de cada hora e um traço até a linha. */
export function CalhaHoras() {
  return (
    <div role="group" aria-label="Horas" className="relative w-calha shrink-0">
      {HORAS_ROTULADAS.map((minutos) => (
        <div
          key={minutos}
          className="absolute inset-x-0"
          style={{ top: alturaDosMinutos(minutos) }}
        >
          <span className="absolute right-3 -translate-y-1/2 text-[10px] leading-none text-muted-foreground">
            {textoDaHora(minutos)}
          </span>
          <span aria-hidden className="absolute right-0 w-2 border-t border-linha" />
        </div>
      ))}
    </div>
  );
}
