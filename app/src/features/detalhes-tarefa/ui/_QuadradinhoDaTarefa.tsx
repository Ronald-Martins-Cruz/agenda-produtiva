import { useCorDaTarefa } from "@/entities/categoria";
import type { Ocorrencia } from "@/entities/ocorrencia";
import { cn } from "@/shared/lib/tailwind";

/**
 * O quadradinho ao lado do título, na cor da tarefa (`useCorDaTarefa`:
 * esmaecida na concluída), como o do Google; vazado na "Não fiz", só com a
 * borda na cor, como o contorno das grades.
 */
export function QuadradinhoDaTarefa({ ocorrencia }: { ocorrencia: Ocorrencia }) {
  const cor = useCorDaTarefa(ocorrencia);
  return (
    <span
      aria-hidden
      data-testid="cor-da-tarefa"
      className={cn(
        "mt-2 size-3.5 shrink-0 rounded",
        ocorrencia.naoFeita && "border-2",
      )}
      style={
        ocorrencia.naoFeita
          ? { borderColor: cor.fundo }
          : { backgroundColor: cor.fundo }
      }
    />
  );
}
