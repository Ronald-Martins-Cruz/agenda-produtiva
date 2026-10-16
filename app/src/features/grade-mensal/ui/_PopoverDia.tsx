import { X } from "lucide-react";
import { useState } from "react";

import type { Ocorrencia } from "@/entities/ocorrencia";
import {
  dataPorExtenso,
  diaDaSemanaAbreviado,
  type DataCivil,
} from "@/shared/lib/data-civil";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/shadcn/popover";

import type {
  AoAbrirTarefa,
  AoAlternarSituacao,
  EncaixeArraste,
} from "./_interacoes";
import { ALTURA_DA_LINHA_PX, ESPACO_ENTRE_LINHAS_PX } from "./_medidas";
import { NumeroDoPopover } from "./_NumeroDoPopover";
import { TarefaMes } from "./_TarefaMes";
import { textoDoMais } from "./_textos";

type PropsPopoverDia = {
  dia: DataCivil;
  ehHoje: boolean;
  /** Todas as tarefas do dia, na ordem da API. */
  tarefas: readonly Ocorrencia[];
  /** Quantas não couberam na célula (o N do "+N mais"). */
  ocultas: number;
  aoAbrirTarefa?: AoAbrirTarefa | undefined;
  aoAlternarSituacao?: AoAlternarSituacao | undefined;
  arraste?: EncaixeArraste | undefined;
};

/**
 * O "+N mais" da célula e o popover que ele abre, como no do Google: o dia da
 * semana e o número (`NumeroDoPopover`), o Fechar e todas as tarefas do
 * dia. O popover se ancora no topo da célula e a cobre; fecha com Esc, com
 * clique fora e com o Fechar, e também quando uma tarefa dele começa a ser
 * arrastada (aberto, ele cobriria as células onde soltar).
 */
export function PopoverDia({
  dia,
  ehHoje,
  tarefas,
  ocultas,
  aoAbrirTarefa,
  aoAlternarSituacao,
  arraste,
}: PropsPopoverDia) {
  const [aberto, setAberto] = useState(false);
  const nomeDoDia = dataPorExtenso(dia);

  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      {/* O topo da célula (a mais próxima com `relative`). */}
      <PopoverAnchor asChild>
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0" />
      </PopoverAnchor>
      <PopoverTrigger asChild>
        <button
          type="button"
          style={{ height: ALTURA_DA_LINHA_PX }}
          className="flex w-full shrink-0 items-center rounded px-1.5 text-left text-xs font-medium text-foreground hover:bg-sobreposicao"
        >
          {textoDoMais(ocultas)}
        </button>
      </PopoverTrigger>
      <PopoverContent
        aria-label={nomeDoDia}
        side="bottom"
        align="center"
        sideOffset={0}
        className="max-h-(--radix-popover-content-available-height) w-56 gap-2 overflow-y-auto rounded-2xl p-3 shadow-popover ring-0"
      >
        <div className="relative flex flex-col items-center gap-1">
          <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            {diaDaSemanaAbreviado(dia)}
          </span>
          <NumeroDoPopover dia={dia} ehHoje={ehHoje} />
          <button
            type="button"
            aria-label="Fechar"
            onClick={() => {
              setAberto(false);
            }}
            className="absolute top-0 right-0 flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-sobreposicao"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
        <div className="flex flex-col" style={{ rowGap: ESPACO_ENTRE_LINHAS_PX }}>
          {tarefas.map((ocorrencia) => (
            <TarefaMes
              key={ocorrencia.chave}
              ocorrencia={ocorrencia}
              aoAbrir={aoAbrirTarefa}
              aoAlternar={aoAlternarSituacao}
              arraste={arraste}
              aoComecarArraste={() => {
                setAberto(false);
              }}
            />
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
