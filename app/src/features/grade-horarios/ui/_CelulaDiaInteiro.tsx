import type { Ocorrencia } from "@/entities/ocorrencia";
import type { Rascunho } from "@/entities/tarefa";
import { cliqueNoEspacoLivre } from "@/shared/lib/clique";
import { dataPorExtenso, type DataCivil } from "@/shared/lib/data-civil";

import { divisaoDaFaixa } from "../model";
import { FantasmaDiaInteiro } from "./_FantasmaDiaInteiro";
import type {
  AoAbrirTarefa,
  AoAlternarSituacao,
  AoClicarHorario,
  EncaixeArraste,
} from "./_interacoes";
import { TarefaDiaInteiro } from "./_TarefaDiaInteiro";

type PropsCelulaDiaInteiro = {
  dia: DataCivil;
  tarefas: readonly Ocorrencia[];
  /** A faixa está expandida: mostra todas as tarefas. */
  expandida: boolean;
  /** As tarefas sem o ícone da situação (a Semana compacta, fase 41). */
  semIcone: boolean;
  /** O "+N mais" expande a faixa inteira, como no Google. */
  aoExpandir: () => void;
  /** A tarefa sem hora sendo criada neste dia (o fantasma), ou `null`. */
  fantasma: Rascunho | null;
  aoAbrirTarefa?: AoAbrirTarefa | undefined;
  aoAlternarSituacao?: AoAlternarSituacao | undefined;
  aoClicarHorario?: AoClicarHorario | undefined;
  arraste?: EncaixeArraste | undefined;
};

/**
 * A célula de um dia na faixa "dia inteiro". É também o alvo de soltar da
 * fase 14 (tirar a hora): nome acessível "Dia inteiro, <data por extenso>",
 * `data-alvo-arraste="faixa"` e a data em `data-data`. O clique no espaço
 * livre cria uma tarefa sem hora naquele dia.
 */
export function CelulaDiaInteiro({
  dia,
  tarefas,
  expandida,
  semIcone,
  aoExpandir,
  fantasma,
  aoAbrirTarefa,
  aoAlternarSituacao,
  aoClicarHorario,
  arraste,
}: PropsCelulaDiaInteiro) {
  const { visiveis, ocultas } = divisaoDaFaixa(tarefas.length, expandida);
  return (
    <div
      role="group"
      aria-label={`Dia inteiro, ${dataPorExtenso(dia)}`}
      data-alvo-arraste="faixa"
      data-data={dia}
      onClick={(evento) => {
        if (aoClicarHorario !== undefined && cliqueNoEspacoLivre(evento)) {
          aoClicarHorario(
            { data: dia, hora: null },
            evento.currentTarget.getBoundingClientRect(),
          );
        }
      }}
      className="flex min-h-7 min-w-0 flex-1 flex-col gap-0.5 border-l border-linha py-1 pr-2"
    >
      {tarefas.slice(0, visiveis).map((ocorrencia) => (
        <TarefaDiaInteiro
          key={ocorrencia.chave}
          ocorrencia={ocorrencia}
          semIcone={semIcone}
          aoAbrir={aoAbrirTarefa}
          aoAlternar={aoAlternarSituacao}
          arraste={arraste}
        />
      ))}
      {fantasma === null ? null : <FantasmaDiaInteiro rascunho={fantasma} />}
      {ocultas > 0 ? (
        <button
          type="button"
          onClick={aoExpandir}
          className="flex h-5.5 shrink-0 items-center rounded px-1.5 text-left text-xs font-medium text-foreground hover:bg-sobreposicao"
        >
          {`+${String(ocultas)} mais`}
        </button>
      ) : null}
    </div>
  );
}
