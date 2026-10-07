import { alturaDosMinutos } from "./_medidas";
import { textoDaHora } from "./_textos";

type PropsLinhaHoraAtual = { minutos: number };

/** A linha vermelha da hora atual, com a bolinha na borda esquerda da coluna. */
export function LinhaHoraAtual({ minutos }: PropsLinhaHoraAtual) {
  return (
    <div
      role="img"
      aria-label={`Hora atual, ${textoDaHora(minutos)}`}
      className="pointer-events-none absolute right-0 -left-px z-10 h-0.5 -translate-y-1/2 bg-agora"
      style={{ top: alturaDosMinutos(minutos) }}
    >
      <span className="absolute top-1/2 -left-1.5 size-3 -translate-y-1/2 rounded-full bg-agora" />
    </div>
  );
}
