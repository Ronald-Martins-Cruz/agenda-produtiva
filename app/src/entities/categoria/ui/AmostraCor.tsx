import { cn } from "@/shared/lib/tailwind";

import type { CorCategoria } from "../model";
import { tokensDaCor } from "./paleta";

type PropsAmostraCor = {
  cor: CorCategoria;
  /** O tamanho e a posição são de quem a usa (padrão: um círculo de 12 px). */
  className?: string;
};

/**
 * Um círculo na cor da categoria, no tema em vigor: a cor ao lado do nome,
 * nas listas e nas legendas. É decorativo: o nome vai ao lado, em texto.
 */
export function AmostraCor({ cor, className }: PropsAmostraCor) {
  return (
    <span
      aria-hidden
      data-testid="amostra-cor"
      className={cn("inline-block size-3 shrink-0 rounded-full", className)}
      style={{ backgroundColor: tokensDaCor(cor).fundo }}
    />
  );
}
