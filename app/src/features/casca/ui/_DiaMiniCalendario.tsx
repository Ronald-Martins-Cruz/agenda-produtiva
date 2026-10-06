import {
  dataPorExtenso,
  numeroDoDia,
  type DataCivil,
} from "@/shared/lib/data-civil";
import { cn } from "@/shared/lib/tailwind";

type PropsDiaMiniCalendario = {
  dia: DataCivil;
  ehHoje: boolean;
  doMesExibido: boolean;
  noPeriodo: boolean;
  /** A faixa do período exibido começa (ou termina) nesta célula. */
  abreFaixa: boolean;
  fechaFaixa: boolean;
  aoEscolher: (dia: DataCivil) => void;
};

/** Uma célula do minicalendário: o número do dia, como botão. */
export function DiaMiniCalendario({
  dia,
  ehHoje,
  doMesExibido,
  noPeriodo,
  abreFaixa,
  fechaFaixa,
  aoEscolher,
}: PropsDiaMiniCalendario) {
  return (
    <td
      aria-selected={noPeriodo}
      className={cn(
        "p-0 py-px",
        noPeriodo && "bg-selecao text-selecao-foreground",
        noPeriodo && abreFaixa && "rounded-l-full",
        noPeriodo && fechaFaixa && "rounded-r-full",
      )}
    >
      <button
        type="button"
        aria-label={dataPorExtenso(dia)}
        aria-current={ehHoje ? "date" : undefined}
        onClick={() => {
          aoEscolher(dia);
        }}
        className={cn(
          "mx-auto flex size-7 items-center justify-center rounded-full text-[11px] font-medium outline-none hover:bg-sobreposicao focus-visible:ring-2 focus-visible:ring-ring",
          !doMesExibido && !noPeriodo && "text-muted-foreground",
          ehHoje && "bg-hoje text-hoje-foreground hover:bg-hoje/90",
        )}
      >
        {numeroDoDia(dia)}
      </button>
    </td>
  );
}
