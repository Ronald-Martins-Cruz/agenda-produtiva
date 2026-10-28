import { useCorDaTarefa } from "@/entities/categoria";
import { AlternadorDaSituacao, type Ocorrencia } from "@/entities/ocorrencia";
import { cn } from "@/shared/lib/tailwind";

import { CLASSES_DO_CONTORNO, corNoEstilo } from "./_contorno";
import type {
  AoAbrirTarefa,
  AoAlternarSituacao,
  EncaixeArraste,
} from "./_interacoes";
import { nomeDaTarefa } from "./_textos";
import { TextoDoBloco } from "./_TextoDoBloco";

type PropsTarefaDoGrupo = {
  ocorrencia: Ocorrencia;
  aoAbrir?: AoAbrirTarefa | undefined;
  aoAlternar?: AoAlternarSituacao | undefined;
  arraste?: EncaixeArraste | undefined;
  /** Roda quando o arraste desta tarefa começa (o popover do grupo se fecha). */
  aoComecarArraste: () => void;
};

/**
 * Uma tarefa do bloco agrupado, numa linha do popover dele: o ícone e
 * "título, 06:00", na cor da categoria (esmaecida e riscada na concluída; em
 * contorno na "Não fiz"), como o bloco curto de uma tarefa. O ícone alterna
 * a situação sem fechar o popover; o clique no resto abre os detalhes; e
 * pressionar e arrastar move a tarefa, fechando o popover quando o arraste
 * começa (aberto, ele cobriria a grade). Com o dedo (o toque longo, fase
 * 44), a linha não se arrasta, como a manhã da que atravessa a meia-noite: o
 * toque simples abre os detalhes, e segurar não faz nada.
 */
export function TarefaDoGrupo({
  ocorrencia,
  aoAbrir,
  aoAlternar,
  arraste,
  aoComecarArraste,
}: PropsTarefaDoGrupo) {
  const cor = useCorDaTarefa(ocorrencia);
  return (
    <button
      type="button"
      aria-label={nomeDaTarefa(ocorrencia)}
      onClick={(evento) => {
        aoAbrir?.(ocorrencia, evento.currentTarget.getBoundingClientRect());
      }}
      onPointerDown={(evento) => {
        // Com o dedo, a linha não se arrasta (design §5.8), como a manhã.
        if (evento.pointerType === "touch") {
          arraste?.aoPressionarSemArrastar(evento);
        } else {
          arraste?.aoPressionar(ocorrencia, evento, aoComecarArraste);
        }
      }}
      className={cn(
        "flex h-5.5 w-full min-w-0 shrink-0 items-center gap-1 rounded px-1.5 text-left text-xs select-none",
        // A área de toque do ícone, com o dedo, não passa da linha.
        "pointer-coarse:overflow-hidden",
        ocorrencia.concluida && "line-through",
        ocorrencia.naoFeita && CLASSES_DO_CONTORNO,
        arraste?.arrastada === ocorrencia.chave && "opacity-40",
      )}
      style={corNoEstilo(ocorrencia.naoFeita, cor)}
    >
      <AlternadorDaSituacao ocorrencia={ocorrencia} aoAlternar={aoAlternar} />
      <TextoDoBloco ocorrencia={ocorrencia} duasLinhas={false} />
    </button>
  );
}
