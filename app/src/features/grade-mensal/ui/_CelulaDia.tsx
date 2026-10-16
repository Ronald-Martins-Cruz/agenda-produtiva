import { useRef } from "react";

import type { Ocorrencia } from "@/entities/ocorrencia";
import { PercentualDoDia } from "@/entities/produtividade";
import type { Rascunho } from "@/entities/tarefa";
import { cliqueNoEspacoLivre } from "@/shared/lib/clique";
import { dataPorExtenso, type DataCivil } from "@/shared/lib/data-civil";

import { divisaoDaCelula, linhasQueCabem } from "../model";
import { FantasmaMes } from "./_FantasmaMes";
import type {
  AoAbrirTarefa,
  AoAlternarSituacao,
  AoClicarDia,
  EncaixeArraste,
} from "./_interacoes";
import { ALTURA_DA_LINHA_PX, ESPACO_ENTRE_LINHAS_PX } from "./_medidas";
import { NumeroDaCelula } from "./_NumeroDaCelula";
import { PopoverDia } from "./_PopoverDia";
import { TarefaMes } from "./_TarefaMes";
import { useAltura } from "./_useAltura";

type PropsCelulaDia = {
  dia: DataCivil;
  /** O dia é do mês exibido (os dos meses vizinhos ficam esmaecidos). */
  doMes: boolean;
  ehHoje: boolean;
  tarefas: readonly Ocorrencia[];
  /** A tarefa sendo criada neste dia (a linha fantasma), ou `null`. */
  fantasma: Rascunho | null;
  aoAbrirTarefa?: AoAbrirTarefa | undefined;
  aoAlternarSituacao?: AoAlternarSituacao | undefined;
  aoClicarDia?: AoClicarDia | undefined;
  arraste?: EncaixeArraste | undefined;
};

/**
 * Quantas tarefas aparecem e quantas vão para o "+N mais", com a linha
 * fantasma (quando há) contando como a primeira linha.
 */
function divisaoComFantasma(
  tarefas: number,
  comFantasma: boolean,
  linhas: number,
): { tarefasVisiveis: number; ocultas: number } {
  const extra = comFantasma ? 1 : 0;
  const { visiveis, ocultas } = divisaoDaCelula(tarefas + extra, linhas);
  return { tarefasVisiveis: Math.max(0, visiveis - extra), ocultas };
}

/**
 * A célula de um dia no Mês: o número (que abre a visão Dia) e as tarefas,
 * uma por linha. Quantas linhas cabem vem da altura real da lista, medida ao
 * vivo; quando não cabem todas, a última linha é "+N mais". A célula é também
 * o alvo de soltar da fase 14: nome acessível com a data por extenso,
 * `data-alvo-arraste="mes"` e a data em `data-data`. O clique no espaço livre
 * cria uma tarefa sem hora no dia.
 */
export function CelulaDia({
  dia,
  doMes,
  ehHoje,
  tarefas,
  fantasma,
  aoAbrirTarefa,
  aoAlternarSituacao,
  aoClicarDia,
  arraste,
}: PropsCelulaDia) {
  const lista = useRef<HTMLDivElement>(null);
  const altura = useAltura(lista);
  const nomeDoDia = dataPorExtenso(dia);

  const linhas =
    altura === null
      ? tarefas.length
      : linhasQueCabem(altura, ALTURA_DA_LINHA_PX, ESPACO_ENTRE_LINHAS_PX);
  const { tarefasVisiveis, ocultas } = divisaoComFantasma(
    tarefas.length,
    fantasma !== null,
    linhas,
  );

  return (
    <div
      role="group"
      aria-label={nomeDoDia}
      aria-current={ehHoje ? "date" : undefined}
      data-alvo-arraste="mes"
      data-data={dia}
      onClick={(evento) => {
        if (aoClicarDia !== undefined && cliqueNoEspacoLivre(evento)) {
          aoClicarDia(
            { data: dia, hora: null },
            evento.currentTarget.getBoundingClientRect(),
          );
        }
      }}
      className="relative flex min-h-0 min-w-0 flex-col overflow-hidden border-r border-b border-linha px-1 pb-1 nth-[7n]:border-r-0 nth-last-[-n+7]:border-b-0"
    >
      <NumeroDaCelula dia={dia} doMes={doMes} ehHoje={ehHoje} />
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
        {fantasma === null ? null : <FantasmaMes rascunho={fantasma} />}
        {tarefas.slice(0, tarefasVisiveis).map((ocorrencia) => (
          <TarefaMes
            key={ocorrencia.chave}
            ocorrencia={ocorrencia}
            aoAbrir={aoAbrirTarefa}
            aoAlternar={aoAlternarSituacao}
            arraste={arraste}
          />
        ))}
        {ocultas > 0 ? (
          <PopoverDia
            dia={dia}
            ehHoje={ehHoje}
            tarefas={tarefas}
            ocultas={ocultas}
            aoAbrirTarefa={aoAbrirTarefa}
            aoAlternarSituacao={aoAlternarSituacao}
            arraste={arraste}
          />
        ) : null}
      </div>
    </div>
  );
}
