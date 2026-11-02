import { useCorDaTarefa } from "@/entities/categoria";
import { AlternadorDaSituacao, type Ocorrencia } from "@/entities/ocorrencia";
import { cn } from "@/shared/lib/tailwind";

import { CLASSES_DO_CONTORNO, corNoEstilo } from "./_contorno";
import type {
  AoAbrirTarefa,
  AoAlternarSituacao,
  EncaixeArraste,
} from "./_interacoes";
import { nomeDaTarefa, textoNaFaixa } from "./_textos";

type PropsTarefaDiaInteiro = {
  ocorrencia: Ocorrencia;
  /** Sem o ícone da situação (a Semana compacta, fase 41). */
  semIcone: boolean;
  aoAbrir?: AoAbrirTarefa | undefined;
  aoAlternar?: AoAlternarSituacao | undefined;
  arraste?: EncaixeArraste | undefined;
};

/**
 * Uma tarefa sem hora na faixa "dia inteiro": ícone e título numa linha,
 * com a duração depois do título na que tem (fase 56; o nome acessível não
 * muda), na cor da categoria (esmaecida e riscada na concluída; em contorno na
 * "Não fiz"). O ícone é o da situação (`AlternadorDaSituacao`), e o clique
 * nele a alterna sem abrir os detalhes; na Semana compacta, sem ele
 * (`semIcone`). Pressionar e arrastar a move (para
 * outro dia da faixa ou para a grade).
 */
export function TarefaDiaInteiro({
  ocorrencia,
  semIcone,
  aoAbrir,
  aoAlternar,
  arraste,
}: PropsTarefaDiaInteiro) {
  const cor = useCorDaTarefa(ocorrencia);
  return (
    <button
      type="button"
      aria-label={nomeDaTarefa(ocorrencia)}
      onClick={(evento) => {
        aoAbrir?.(ocorrencia, evento.currentTarget.getBoundingClientRect());
      }}
      onPointerDown={(evento) => {
        arraste?.aoPressionar(ocorrencia, evento);
      }}
      className={cn(
        "flex h-5.5 w-full min-w-0 shrink-0 items-center gap-1 rounded px-1.5 text-left text-xs font-medium select-none",
        // A área de toque do ícone, com o dedo, não passa da tarefa.
        "pointer-coarse:overflow-hidden",
        ocorrencia.concluida && "line-through",
        ocorrencia.naoFeita && CLASSES_DO_CONTORNO,
        arraste?.arrastada === ocorrencia.chave && "opacity-40",
      )}
      style={corNoEstilo(ocorrencia.naoFeita, cor)}
    >
      {semIcone ? null : (
        <AlternadorDaSituacao ocorrencia={ocorrencia} aoAlternar={aoAlternar} />
      )}
      <span className="min-w-0 truncate">{textoNaFaixa(ocorrencia)}</span>
    </button>
  );
}
