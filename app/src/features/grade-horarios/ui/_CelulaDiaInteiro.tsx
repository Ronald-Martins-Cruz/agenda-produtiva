import type { Ocorrencia } from "@/entities/ocorrencia";
import { dataPorExtenso, type DataCivil } from "@/shared/lib/data-civil";

import { divisaoDaFaixa } from "../model";
import { TarefaDiaInteiro } from "./_TarefaDiaInteiro";

type PropsCelulaDiaInteiro = {
  dia: DataCivil;
  tarefas: readonly Ocorrencia[];
  /** A faixa está expandida: mostra todas as tarefas. */
  expandida: boolean;
  /** O "+N mais" expande a faixa inteira, como no Google. */
  aoExpandir: () => void;
};

/**
 * A célula de um dia na faixa "dia inteiro". É também o alvo de soltar da
 * fase 14 (tirar a hora): nome acessível "Dia inteiro, <data por extenso>" e
 * a data em `data-data`.
 */
export function CelulaDiaInteiro({
  dia,
  tarefas,
  expandida,
  aoExpandir,
}: PropsCelulaDiaInteiro) {
  const { visiveis, ocultas } = divisaoDaFaixa(tarefas.length, expandida);
  return (
    <div
      role="group"
      aria-label={`Dia inteiro, ${dataPorExtenso(dia)}`}
      data-data={dia}
      className="flex min-h-7 min-w-0 flex-1 flex-col gap-0.5 border-l border-linha py-1 pr-2"
    >
      {tarefas.slice(0, visiveis).map((ocorrencia) => (
        <TarefaDiaInteiro key={ocorrencia.chave} ocorrencia={ocorrencia} />
      ))}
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
