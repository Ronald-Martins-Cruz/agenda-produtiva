import type { Visao } from "@/entities/visao";
import {
  dataPorExtenso,
  diaDaSemanaAbreviado,
  diaDaSemanaPorExtenso,
  numeroDoDia,
  semanaDe,
  type DataCivil,
} from "@/shared/lib/data-civil";
import { cn } from "@/shared/lib/tailwind";

type PropsCabecalhoColunas = {
  visao: Visao;
  data: DataCivil;
  hoje: DataCivil;
};

/**
 * A linha de cabeçalho das colunas. No Dia e na Semana, cada coluna é um dia
 * (dia da semana e número; hoje destacado, com `aria-current="date"`), depois
 * de uma calha à esquerda para as horas. No Mês, as colunas são os dias da
 * semana.
 */
export function CabecalhoColunas({ visao, data, hoje }: PropsCabecalhoColunas) {
  if (visao === "mes") {
    return (
      <div role="row" className="flex border-b border-linha">
        {semanaDe(data).map((dia) => (
          <div
            key={dia}
            role="columnheader"
            aria-label={diaDaSemanaPorExtenso(dia)}
            className="flex-1 py-2 text-center text-[11px] font-medium tracking-wide text-muted-foreground uppercase"
          >
            {diaDaSemanaAbreviado(dia)}
          </div>
        ))}
      </div>
    );
  }

  const dias = visao === "dia" ? [data] : semanaDe(data);
  return (
    <div role="row" className="flex border-b border-linha">
      <div aria-hidden className="w-calha shrink-0" />
      {dias.map((dia) => {
        const ehHoje = dia === hoje;
        return (
          <div
            key={dia}
            role="columnheader"
            aria-label={dataPorExtenso(dia)}
            aria-current={ehHoje ? "date" : undefined}
            className={cn(
              "flex flex-1 flex-col items-center gap-1 pt-3 pb-2",
              visao === "dia" && "items-start pl-2",
            )}
          >
            <span
              className={cn(
                "text-[11px] font-medium tracking-wide text-muted-foreground uppercase",
                ehHoje && "text-primary",
              )}
            >
              {diaDaSemanaAbreviado(dia)}
            </span>
            <span
              className={cn(
                "flex size-11 items-center justify-center rounded-full text-[26px] leading-none",
                ehHoje && "bg-hoje text-hoje-foreground",
              )}
            >
              {numeroDoDia(dia)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
