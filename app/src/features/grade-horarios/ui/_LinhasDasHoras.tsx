import { HORAS_NO_DIA } from "../model";

const HORAS = Array.from({ length: HORAS_NO_DIA }, (_, hora) => hora);

/** As linhas horizontais das horas, atrás das colunas. */
export function LinhasDasHoras() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 flex flex-col"
    >
      {HORAS.map((hora) => (
        <div
          key={hora}
          className="h-hora shrink-0 border-b border-linha last:border-b-0"
        />
      ))}
    </div>
  );
}
