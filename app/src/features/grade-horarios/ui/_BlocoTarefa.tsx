import { useCorDaTarefa } from "@/entities/categoria";
import { AlternadorDaSituacao } from "@/entities/ocorrencia";
import { cn } from "@/shared/lib/tailwind";

import type { BlocoDeTarefa } from "../model";
import { CLASSES_DO_CONTORNO, corNoEstilo } from "./_contorno";
import type {
  AoAbrirTarefa,
  AoAlternarSituacao,
  EncaixeArraste,
} from "./_interacoes";
import { alturaDosMinutos, MINUTOS_PARA_DUAS_LINHAS } from "./_medidas";
import { nomeDaTarefa } from "./_textos";
import { TextoDoBloco } from "./_TextoDoBloco";

const CEM_POR_CENTO = 100;

type PropsBlocoTarefa = {
  bloco: BlocoDeTarefa;
  /** Sem o ícone da situação (a Semana compacta, fase 41). */
  semIcone: boolean;
  aoAbrir?: AoAbrirTarefa | undefined;
  aoAlternar?: AoAlternarSituacao | undefined;
  arraste?: EncaixeArraste | undefined;
};

/**
 * Uma tarefa com hora: o bloco vai do início ao término (no mínimo
 * `MINUTOS_MINIMOS_BLOCO`), com o ícone e o texto (`TextoDoBloco`), na cor
 * da categoria (`useCorDaTarefa`; esmaecida e riscada na concluída; em
 * contorno na "Não fiz"). O ícone é o da situação (`AlternadorDaSituacao`:
 * o círculo vazio, o ✓ ou o ✕), e o clique nele a alterna sem abrir os
 * detalhes; na Semana compacta, sem ele (`semIcone`). A
 * largura é a da coluna dividida pelas tarefas cujos blocos se cruzam
 * (`disporLadoALado`). Pressionar e arrastar move a tarefa; o original fica
 * esmaecido enquanto o fantasma segue o ponteiro. A manhã de uma tarefa que
 * atravessa a meia-noite não se arrasta (o arraste começa pela noite, no dia
 * do início): o ponteiro sobre ela é o de clique, o clique abre os detalhes,
 * como em qualquer bloco, e andar e soltar não faz nada (o clique que viria
 * é engolido, para não abrir a criação na coluna).
 */
export function BlocoTarefa({
  bloco,
  semIcone,
  aoAbrir,
  aoAlternar,
  arraste,
}: PropsBlocoTarefa) {
  const { ocorrencia } = bloco;
  const largura = CEM_POR_CENTO / bloco.colunas;
  const arrastavel = bloco.parte !== "manha";
  const cor = useCorDaTarefa(ocorrencia);
  return (
    <button
      type="button"
      aria-label={nomeDaTarefa(ocorrencia)}
      onClick={(evento) => {
        aoAbrir?.(ocorrencia, evento.currentTarget.getBoundingClientRect());
      }}
      onPointerDown={(evento) => {
        if (arrastavel) {
          arraste?.aoPressionar(ocorrencia, evento);
        } else {
          arraste?.aoPressionarSemArrastar(evento);
        }
      }}
      className={cn(
        "absolute flex min-w-0 items-start gap-1 overflow-hidden rounded border border-background px-1 py-0.5 text-left text-xs select-none",
        ocorrencia.concluida && "line-through",
        ocorrencia.naoFeita && CLASSES_DO_CONTORNO,
        !arrastavel && "cursor-pointer",
        arraste?.arrastada === ocorrencia.chave && "opacity-40",
      )}
      style={{
        top: alturaDosMinutos(bloco.inicio),
        height: alturaDosMinutos(bloco.fim - bloco.inicio),
        left: `${String(bloco.coluna * largura)}%`,
        width: `${String(largura)}%`,
        ...corNoEstilo(ocorrencia.naoFeita, cor),
      }}
    >
      {semIcone ? null : (
        <AlternadorDaSituacao
          ocorrencia={ocorrencia}
          aoAlternar={aoAlternar}
          className="mt-px"
        />
      )}
      <TextoDoBloco
        ocorrencia={ocorrencia}
        duasLinhas={bloco.fim - bloco.inicio >= MINUTOS_PARA_DUAS_LINHAS}
      />
    </button>
  );
}
