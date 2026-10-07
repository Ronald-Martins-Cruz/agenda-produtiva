import { useRef } from "react";

import type { Ocorrencia } from "@/entities/ocorrencia";
import { PercentualDoDia } from "@/entities/produtividade";
import {
  dataPorExtenso,
  numeroDoDia,
  type DataCivil,
} from "@/shared/lib/data-civil";
import { cn } from "@/shared/lib/tailwind";

import { divisaoDaCelula, linhasQueCabem } from "../model";
import { ALTURA_DA_LINHA_PX, ESPACO_ENTRE_LINHAS_PX } from "./_medidas";
import { PopoverDia } from "./_PopoverDia";
import { TarefaMes } from "./_TarefaMes";
import { useAbrirDia } from "./_useAbrirDia";
import { useAltura } from "./_useAltura";

type PropsCelulaDia = {
  dia: DataCivil;
  /** O dia é do mês exibido (os dos meses vizinhos ficam esmaecidos). */
  doMes: boolean;
  ehHoje: boolean;
  tarefas: readonly Ocorrencia[];
};

/**
 * A célula de um dia no Mês: o número (que abre a visão Dia) e as tarefas,
 * uma por linha. Quantas linhas cabem vem da altura real da lista, medida ao
 * vivo; quando não cabem todas, a última linha é "+N mais". A célula é também
 * o alvo de soltar da fase 14: nome acessível com a data por extenso e a data
 * em `data-data`.
 */
export function CelulaDia({ dia, doMes, ehHoje, tarefas }: PropsCelulaDia) {
  const lista = useRef<HTMLDivElement>(null);
  const altura = useAltura(lista);
  const abrirDia = useAbrirDia();
  const nomeDoDia = dataPorExtenso(dia);

  const linhas =
    altura === null
      ? tarefas.length
      : linhasQueCabem(altura, ALTURA_DA_LINHA_PX, ESPACO_ENTRE_LINHAS_PX);
  const { visiveis, ocultas } = divisaoDaCelula(tarefas.length, linhas);

  return (
    <div
      role="group"
      aria-label={nomeDoDia}
      aria-current={ehHoje ? "date" : undefined}
      data-data={dia}
      className="relative flex min-h-0 min-w-0 flex-col overflow-hidden border-r border-b border-linha px-1 pb-1 nth-[7n]:border-r-0 nth-last-[-n+7]:border-b-0"
    >
      <div
        className="flex shrink-0 justify-center pt-1"
        style={{ marginBottom: ESPACO_ENTRE_LINHAS_PX }}
      >
        <button
          type="button"
          aria-label={`Abrir o dia ${nomeDoDia}`}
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
      {/* No canto da faixa do número (28 px = pt-1 + o número de 24 px), fora
          do fluxo: uma linha a mais mudaria o N do "+N mais". */}
      <PercentualDoDia
        dia={dia}
        doMes={doMes}
        className="absolute top-1 right-1 flex h-6 items-center"
      />
      <div
        ref={lista}
        // A área medida pelo "+N mais"; o E2E mede contra ela.
        data-testid="tarefas-do-dia"
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
        style={{ rowGap: ESPACO_ENTRE_LINHAS_PX }}
      >
        {tarefas.slice(0, visiveis).map((ocorrencia) => (
          <TarefaMes key={ocorrencia.chave} ocorrencia={ocorrencia} />
        ))}
        {ocultas > 0 ? (
          <PopoverDia
            dia={dia}
            ehHoje={ehHoje}
            tarefas={tarefas}
            ocultas={ocultas}
          />
        ) : null}
      </div>
    </div>
  );
}
