import {
  dataPorExtenso,
  numeroDoDia,
  type DataCivil,
} from "@/shared/lib/data-civil";
import { cn } from "@/shared/lib/tailwind";

import { ESPACO_ENTRE_LINHAS_PX } from "./_medidas";
import { useAbrirDia } from "./_useAbrirDia";

type PropsNumeroDaCelula = {
  dia: DataCivil;
  doMes: boolean;
  ehHoje: boolean;
};

/** O número do dia no topo da célula, que abre a visão Dia; hoje fica destacado. */
export function NumeroDaCelula({ dia, doMes, ehHoje }: PropsNumeroDaCelula) {
  const abrirDia = useAbrirDia();
  return (
    <div
      className="flex shrink-0 justify-center pt-1"
      style={{ marginBottom: ESPACO_ENTRE_LINHAS_PX }}
    >
      <button
        type="button"
        aria-label={`Abrir o dia ${dataPorExtenso(dia)}`}
        onClick={() => {
          abrirDia(dia);
        }}
        className={cn(
          "flex size-6 items-center justify-center rounded-full text-xs font-medium focus-visible:outline-2",
          ehHoje
            ? "bg-hoje text-hoje-foreground hover:brightness-110"
            : "hover:bg-sobreposicao",
          !ehHoje && (doMes ? "text-foreground" : "text-muted-foreground"),
        )}
      >
        {numeroDoDia(dia)}
      </button>
    </div>
  );
}
