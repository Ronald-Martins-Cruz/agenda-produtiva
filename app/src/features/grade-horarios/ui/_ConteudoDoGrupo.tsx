import { X } from "lucide-react";

import { PopoverContent } from "@/shared/shadcn/popover";

import type { BlocoAgrupado } from "../model";
import type {
  AoAbrirTarefa,
  AoAlternarSituacao,
  EncaixeArraste,
} from "./_interacoes";
import { TarefaDoGrupo } from "./_TarefaDoGrupo";
import { nomeDoGrupo, textoDoIntervalo } from "./_textos";

type PropsConteudoDoGrupo = {
  bloco: BlocoAgrupado;
  aoAbrir?: AoAbrirTarefa | undefined;
  aoAlternar?: AoAlternarSituacao | undefined;
  arraste?: EncaixeArraste | undefined;
  /** Fecha o popover (o Fechar e o começo do arraste de uma tarefa). */
  fechar: () => void;
};

/**
 * O popover do bloco agrupado, ao lado dele: um `dialog` com o nome do bloco
 * ("Alongar + Vitaminas, 06:00"), o intervalo do grupo, o Fechar e uma linha
 * por tarefa (`TarefaDoGrupo`), na ordem do bloco. Fecha também com Esc e
 * com o clique fora.
 */
export function ConteudoDoGrupo({
  bloco,
  aoAbrir,
  aoAlternar,
  arraste,
  fechar,
}: PropsConteudoDoGrupo) {
  return (
    <PopoverContent
      aria-label={nomeDoGrupo(bloco)}
      side="right"
      align="start"
      sideOffset={8}
      collisionPadding={16}
      className="w-56 gap-2 rounded-2xl p-3 shadow-popover ring-0"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {textoDoIntervalo(bloco)}
        </span>
        <button
          type="button"
          aria-label="Fechar"
          onClick={fechar}
          className="flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-sobreposicao"
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
      <div className="flex flex-col gap-0.5">
        {bloco.ocorrencias.map((ocorrencia) => (
          <TarefaDoGrupo
            key={ocorrencia.chave}
            ocorrencia={ocorrencia}
            aoAbrir={aoAbrir}
            aoAlternar={aoAlternar}
            arraste={arraste}
            aoComecarArraste={fechar}
          />
        ))}
      </div>
    </PopoverContent>
  );
}
