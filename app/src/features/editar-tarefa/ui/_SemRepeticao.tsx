import { Repeat } from "lucide-react";

import { SEM_REPETICAO_NO_BACKLOG } from "./_textos";

/**
 * No lugar do seletor de repetição, na tarefa agendada de um item do backlog
 * (fase 49): ela não se repete, e a página diz por quê.
 */
export function SemRepeticao() {
  return (
    <div className="flex items-center gap-4">
      <Repeat aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      <p className="text-sm text-muted-foreground">{SEM_REPETICAO_NO_BACKLOG}</p>
    </div>
  );
}
