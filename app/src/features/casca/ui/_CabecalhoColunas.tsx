import { PercentualDoDia, PlanejadoDoDia } from "@/entities/produtividade";
import type { Visao } from "@/entities/visao";
import {
  comparar,
  dataPorExtenso,
  diaDaSemanaAbreviado,
  diaDaSemanaPorExtenso,
  numeroDoDia,
  semanaDe,
  type DataCivil,
} from "@/shared/lib/data-civil";
import { cn } from "@/shared/lib/tailwind";

import { useIrPara } from "./_useIrPara";

type PropsCabecalhoColunas = {
  visao: Visao;
  data: DataCivil;
  hoje: DataCivil;
};

/**
 * A linha de cabeçalho das colunas. No Dia e na Semana, cada coluna é um dia
 * (dia da semana e número; hoje destacado, com `aria-current="date"`), depois
 * de uma calha à esquerda para as horas. No Mês, as colunas são os dias da
 * semana. No Dia e na Semana, o número do dia abre a visão Dia, e o canto
 * de cada coluna mostra o % do dia (antes de hoje) ou a carga planejada (de
 * hoje em diante, design §4.3).
 */
export function CabecalhoColunas({ visao, data, hoje }: PropsCabecalhoColunas) {
  const irPara = useIrPara();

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
              "relative flex flex-1 flex-col items-center gap-1 pt-3 pb-2",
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
            <button
              type="button"
              aria-label={`Abrir o dia ${dataPorExtenso(dia)}`}
              onClick={() => {
                irPara("dia", dia);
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
            {/*
              Fora do fluxo: não muda a altura do cabeçalho nem o alinhamento.
              Antes de hoje, o %; de hoje em diante, a carga planejada, que
              não passa da metade da coluna menos 1,5rem (a folga do canto e a
              metade do nome do dia): não cobre o nome e, em duas linhas,
              acaba acima do número.
            */}
            {comparar(dia, hoje) < 0 ? (
              <PercentualDoDia dia={dia} className="absolute top-2 right-2" />
            ) : (
              <PlanejadoDoDia
                dia={dia}
                className="absolute top-2 right-2 max-w-[calc(50%-1.5rem)]"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
