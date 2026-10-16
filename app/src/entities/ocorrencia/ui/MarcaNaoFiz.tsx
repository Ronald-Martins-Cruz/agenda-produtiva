import { X } from "lucide-react";

import { cn } from "@/shared/lib/tailwind";

type PropsMarcaNaoFiz = { className?: string };

/**
 * O ✕ da tarefa "Não fiz" (fase 34), antes do título: na cor do texto em
 * volta e do tamanho dos ícones da tarefa. Nas grades, é o ícone da "Não
 * fiz" no `AlternadorDaSituacao`. Decorativo: o nome da tarefa já diz "não
 * feita".
 */
export function MarcaNaoFiz({ className }: PropsMarcaNaoFiz) {
  return (
    <X
      aria-hidden
      data-testid="marca-nao-fiz"
      className={cn("size-3.5 shrink-0", className)}
    />
  );
}
