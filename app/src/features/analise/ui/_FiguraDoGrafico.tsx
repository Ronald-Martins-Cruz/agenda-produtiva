import type { ReactNode } from "react";

import { cn } from "@/shared/lib/tailwind";

type PropsFiguraDoGrafico = {
  /** O que o gráfico mede: "Planejado", "Concluído por dia". */
  nome: string;
  /** O período à vista, curto: "4–10 out.". */
  periodo: string;
  /** O que o número calcula, no hover do rótulo. */
  detalhe: string;
  children: ReactNode;
  className?: string | undefined;
};

/**
 * A moldura de um gráfico: a `figure` com o rótulo à vista ("Planejado ·
 * 4–10 out.", como o cabeçalho da coluna da tabela), que é também o nome
 * dela, e o detalhe no hover.
 */
export function FiguraDoGrafico({
  nome,
  periodo,
  detalhe,
  children,
  className,
}: PropsFiguraDoGrafico) {
  return (
    <figure className={cn("flex flex-col gap-3", className)}>
      <figcaption title={detalhe} className="text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{nome}</span>
        {` · ${periodo}`}
      </figcaption>
      {children}
    </figure>
  );
}
