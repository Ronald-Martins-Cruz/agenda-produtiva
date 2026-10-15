import type { DataCivil } from "@/shared/lib/data-civil";
import { cn } from "@/shared/lib/tailwind";

import {
  detalheDaCarga,
  horasDaCarga,
  pontosDaCarga,
  textoDaCarga,
} from "./_textosDaCarga";
import { useProdutividade } from "./useProdutividade";

type PropsPlanejadoDoDia = {
  dia: DataCivil;
  className?: string;
};

/**
 * A carga planejada de um dia ("12 pts · 5 h"), discreta, como a API a soma,
 * com o detalhe no hover. Dia sem tarefa, carga que falhou e provedor que não
 * pede a carga não mostram nada. A posição e a largura máxima são de quem o
 * usa (`className`).
 *
 * Os pontos e as horas são duas partes: quando não cabem numa linha, as horas
 * descem para a segunda, embaixo dos pontos. O "·" entre elas não ocupa
 * lugar na linha (a margem negativa o anula) e fica na margem das horas;
 * quando elas descem, ele sobra à direita dos pontos, fora da caixa, e é
 * cortado (`overflow-hidden`).
 */
export function PlanejadoDoDia({ dia, className }: PropsPlanejadoDoDia) {
  const { carga } = useProdutividade();
  const doDia = carga.get(dia);
  if (doDia === undefined) {
    return null;
  }
  const horas = horasDaCarga(doDia);
  return (
    <span
      role="img"
      aria-label={`Planejado do dia: ${textoDaCarga(doDia)}`}
      title={detalheDaCarga(doDia)}
      className={cn(
        "flex flex-wrap justify-end overflow-hidden text-[11px] leading-none font-medium text-muted-foreground",
        className,
      )}
    >
      <span className="whitespace-nowrap">{pontosDaCarga(doDia)}</span>
      {horas !== null && (
        <>
          <span className="-mr-3 w-3 shrink-0 text-center">·</span>
          <span className="ml-3 whitespace-nowrap">{horas}</span>
        </>
      )}
    </span>
  );
}
