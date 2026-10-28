import { PercentualDoDia, PlanejadoDoDia } from "@/entities/produtividade";
import type { Visao } from "@/entities/visao";
import { useLayoutCompacto } from "@/shared/hooks";
import {
  comparar,
  dataPorExtenso,
  diaDaSemanaAbreviado,
  numeroDoDia,
  semanaDe,
  type DataCivil,
} from "@/shared/lib/data-civil";
import { cn } from "@/shared/lib/tailwind";

import { useIrPara } from "./_useIrPara";

/*
 * A Semana compacta (fase 41): as colunas têm uns 50 px, e o canto não cabe
 * ao lado do nome do dia. O número fica menor, e o canto desce para baixo
 * dele, centrado, num espaço que o cabeçalho reserva embaixo (a altura não
 * muda com o canto vazio). Classes do compacto por cima das do largo, que
 * ficam como estavam.
 */
const COLUNA_NA_SEMANA_COMPACTA = "max-largo:gap-0.5 max-largo:pt-2 max-largo:pb-5";
const NUMERO_NA_SEMANA_COMPACTA = "max-largo:size-8 max-largo:text-lg";
const CANTO_NA_SEMANA_COMPACTA =
  "max-largo:inset-x-0 max-largo:top-auto max-largo:bottom-1.5 max-largo:max-w-none max-largo:justify-center max-largo:text-center";

type PropsCabecalhoColunas = {
  visao: Visao;
  data: DataCivil;
  hoje: DataCivil;
};

/**
 * A linha de cabeçalho das colunas. Cada coluna é um dia (dia da semana e
 * número; hoje destacado, com `aria-current="date"`), depois de uma calha à
 * esquerda para as horas. O número do dia abre a visão Dia, e o canto de
 * cada coluna mostra o % do dia (antes de hoje) ou a carga planejada (de
 * hoje em diante, design §4.3). Na Semana compacta, o número é menor e o
 * canto, embaixo dele, mostra só o % ou os pontos da carga.
 */
export function CabecalhoColunas({ visao, data, hoje }: PropsCabecalhoColunas) {
  const irPara = useIrPara();
  const naSemana = visao === "semana";
  const soPontos = useLayoutCompacto() && naSemana;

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
              naSemana && COLUNA_NA_SEMANA_COMPACTA,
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
                naSemana && NUMERO_NA_SEMANA_COMPACTA,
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
              <PercentualDoDia
                dia={dia}
                className={cn(
                  "absolute top-2 right-2",
                  naSemana && CANTO_NA_SEMANA_COMPACTA,
                )}
              />
            ) : (
              <PlanejadoDoDia
                dia={dia}
                soPontos={soPontos}
                className={cn(
                  "absolute top-2 right-2 max-w-[calc(50%-1.5rem)]",
                  naSemana && CANTO_NA_SEMANA_COMPACTA,
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
