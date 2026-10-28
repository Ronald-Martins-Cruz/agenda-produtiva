import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

import type { Ocorrencia } from "@/entities/ocorrencia";
import type { Rascunho } from "@/entities/tarefa";
import type { DataCivil } from "@/shared/lib/data-civil";

import { faixaTransborda, type TarefasDoDia } from "../model";
import { CelulaDiaInteiro } from "./_CelulaDiaInteiro";
import type {
  AoAbrirTarefa,
  AoAlternarSituacao,
  AoClicarHorario,
  EncaixeArraste,
} from "./_interacoes";

type PropsFaixaDiaInteiro = {
  dias: readonly DataCivil[];
  porDia: ReadonlyMap<DataCivil, TarefasDoDia>;
  /** A tarefa sendo criada; aparece aqui quando não tem hora. */
  rascunho: Rascunho | null;
  /** As tarefas sem o ícone da situação (a Semana compacta, fase 41). */
  semIcone: boolean;
  aoAbrirTarefa?: AoAbrirTarefa | undefined;
  aoAlternarSituacao?: AoAlternarSituacao | undefined;
  aoClicarHorario?: AoClicarHorario | undefined;
  arraste?: EncaixeArraste | undefined;
};

const NENHUMA: readonly Ocorrencia[] = [];

/**
 * A faixa "dia inteiro" acima da grade, fora da rolagem: as tarefas sem hora,
 * uma célula por dia, alinhada às colunas (a calha à esquerda e a mesma
 * reserva de barra de rolagem da grade). Ela cresce com as tarefas até
 * `LINHAS_FAIXA_RECOLHIDA`; quando algum dia passa disso, mostra "+N mais" e,
 * na calha, o botão que expande e recolhe a faixa inteira.
 */
export function FaixaDiaInteiro({
  dias,
  porDia,
  rascunho,
  semIcone,
  aoAbrirTarefa,
  aoAlternarSituacao,
  aoClicarHorario,
  arraste,
}: PropsFaixaDiaInteiro) {
  const [expandida, setExpandida] = useState(false);
  const tarefasDe = (dia: DataCivil): readonly Ocorrencia[] =>
    porDia.get(dia)?.semHora ?? NENHUMA;
  const transborda = faixaTransborda(dias.map((dia) => tarefasDe(dia).length));

  return (
    <div
      role="group"
      aria-label="Dia inteiro"
      className="flex shrink-0 overflow-hidden border-b border-linha [scrollbar-gutter:stable]"
    >
      <div className="flex w-calha shrink-0 items-end justify-center pb-1">
        {transborda ? (
          <button
            type="button"
            aria-expanded={expandida}
            aria-label={
              expandida
                ? "Recolher a faixa de dia inteiro"
                : "Expandir a faixa de dia inteiro"
            }
            onClick={() => {
              setExpandida((atual) => !atual);
            }}
            className="flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-sobreposicao"
          >
            {expandida ? (
              <ChevronUp aria-hidden className="size-5" />
            ) : (
              <ChevronDown aria-hidden className="size-5" />
            )}
          </button>
        ) : null}
      </div>
      {dias.map((dia) => (
        <CelulaDiaInteiro
          key={dia}
          dia={dia}
          tarefas={tarefasDe(dia)}
          expandida={expandida}
          semIcone={semIcone}
          aoExpandir={() => {
            setExpandida(true);
          }}
          fantasma={
            rascunho?.data === dia && rascunho.hora === null ? rascunho : null
          }
          aoAbrirTarefa={aoAbrirTarefa}
          aoAlternarSituacao={aoAlternarSituacao}
          aoClicarHorario={aoClicarHorario}
          arraste={arraste}
        />
      ))}
    </div>
  );
}
