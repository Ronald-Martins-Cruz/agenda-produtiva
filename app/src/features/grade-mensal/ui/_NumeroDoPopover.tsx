import {
  dataPorExtenso,
  numeroDoDia,
  type DataCivil,
} from "@/shared/lib/data-civil";
import { cn } from "@/shared/lib/tailwind";

import { useAbrirDia } from "./_useAbrirDia";

type PropsNumeroDoPopover = {
  dia: DataCivil;
  ehHoje: boolean;
};

/**
 * O número do dia, grande, no topo do popover do "+N mais": abre a visão
 * Dia. Hoje fica destacado e marcado (`aria-current="date"`), como a célula.
 */
export function NumeroDoPopover({ dia, ehHoje }: PropsNumeroDoPopover) {
  const abrirDia = useAbrirDia();
  return (
    <button
      type="button"
      aria-label={`Abrir o dia ${dataPorExtenso(dia)}`}
      aria-current={ehHoje ? "date" : undefined}
      onClick={() => {
        abrirDia(dia);
      }}
      className={cn(
        "flex size-11 items-center justify-center rounded-full text-[26px] leading-none focus-visible:outline-2",
        ehHoje
          ? "bg-hoje text-hoje-foreground hover:brightness-110"
          : "hover:bg-sobreposicao",
      )}
    >
      {numeroDoDia(dia)}
    </button>
  );
}
