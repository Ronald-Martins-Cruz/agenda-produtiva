import type { CSSProperties } from "react";

import { useCorDaTarefa, type CorDaTarefa } from "@/entities/categoria";
import type { Ocorrencia } from "@/entities/ocorrencia";
import { cn } from "@/shared/lib/tailwind";

import type {
  AoAbrirTarefa,
  AoAlternarSituacao,
  EncaixeArraste,
} from "./_interacoes";
import { MarcadorDaLinha } from "./_MarcadorDaLinha";
import { ALTURA_DA_LINHA_PX } from "./_medidas";
import { nomeDaTarefa } from "./_textos";

type PropsTarefaMes = {
  ocorrencia: Ocorrencia;
  aoAbrir?: AoAbrirTarefa | undefined;
  /** O clique no ícone da sem hora (alterna a situação dela). */
  aoAlternar?: AoAlternarSituacao | undefined;
  arraste?: EncaixeArraste | undefined;
  /** Roda quando o arraste desta tarefa começa (o popover do dia se fecha). */
  aoComecarArraste?: (() => void) | undefined;
};

/**
 * As classes da linha: a sem hora é um bloco preenchido (a cor vem no
 * `style`), ou em contorno na "Não fiz" (a borda na cor, sem fundo, com o
 * texto do tema); a com hora, só texto, mais apagado na concluída.
 */
function classesDaLinha({ hora, concluida, naoFeita }: Ocorrencia): string {
  if (hora === null) {
    return naoFeita ? "border font-medium text-foreground" : "font-medium";
  }
  return concluida
    ? "text-muted-foreground hover:bg-sobreposicao"
    : "text-foreground hover:bg-sobreposicao";
}

/** As cores da sem hora, para `style`: o fundo e o texto da cor; na "Não fiz", só a borda. */
function corDaLinha(
  { hora, naoFeita }: Ocorrencia,
  cor: CorDaTarefa,
): CSSProperties {
  if (hora !== null) {
    return {};
  }
  return naoFeita
    ? { borderColor: cor.fundo }
    : { backgroundColor: cor.fundo, color: cor.texto };
}

/**
 * Uma tarefa numa linha da célula do Mês (e do popover do dia), como no
 * Google: a sem hora num bloco preenchido na cor da categoria; a com hora sem
 * fundo, com um ponto da cor e a hora antes do título. A concluída fica
 * riscada, com a cor esmaecida. A "Não fiz" fica em contorno (a sem hora) ou
 * com o ponto vazado (a com hora), e com o ✕ antes do título. Na sem hora, o
 * ícone é o da situação, e o clique nele a alterna sem abrir os detalhes. O
 * título longo é cortado com reticências. Pressionar e arrastar a move para
 * outro dia.
 */
export function TarefaMes({
  ocorrencia,
  aoAbrir,
  aoAlternar,
  arraste,
  aoComecarArraste,
}: PropsTarefaMes) {
  const { hora, concluida } = ocorrencia;
  const cor = useCorDaTarefa(ocorrencia);
  return (
    <button
      type="button"
      aria-label={nomeDaTarefa(ocorrencia)}
      onClick={(evento) => {
        aoAbrir?.(ocorrencia, evento.currentTarget.getBoundingClientRect());
      }}
      onPointerDown={(evento) => {
        arraste?.aoPressionar(ocorrencia, evento, aoComecarArraste);
      }}
      style={{ height: ALTURA_DA_LINHA_PX, ...corDaLinha(ocorrencia, cor) }}
      className={cn(
        "flex w-full min-w-0 shrink-0 items-center gap-1 rounded px-1.5 text-left text-xs select-none",
        concluida && "line-through",
        classesDaLinha(ocorrencia),
        arraste?.arrastada === ocorrencia.chave && "opacity-40",
      )}
    >
      <MarcadorDaLinha
        ocorrencia={ocorrencia}
        cor={cor.fundo}
        aoAlternar={aoAlternar}
      />
      <span className={cn("min-w-0 truncate", hora !== null && "font-medium")}>
        {ocorrencia.titulo}
      </span>
    </button>
  );
}
