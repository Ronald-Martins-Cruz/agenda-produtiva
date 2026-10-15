import { cn } from "@/shared/lib/tailwind";

import type { ItemDaLegenda } from "./graficos";

type PropsLegendaDoGrafico = {
  itens: readonly ItemDaLegenda[];
  /** O nome acessível da lista ("Legenda: Planejado · 4–10 out."). */
  rotulo: string;
  className?: string | undefined;
};

/**
 * A legenda de um gráfico, fora do desenho, em texto: uma lista com a cor de
 * cada série num quadradinho ao lado do nome (o texto fica na cor do texto,
 * nunca na da série) e, se houver, o valor, alinhado à direita.
 */
export function LegendaDoGrafico({
  itens,
  rotulo,
  className,
}: PropsLegendaDoGrafico) {
  return (
    <ul aria-label={rotulo} className={cn("flex flex-col gap-1 text-xs", className)}>
      {itens.map((item) => (
        <li key={item.chave} className="flex items-center gap-2">
          <span
            aria-hidden
            className="size-2.5 shrink-0 rounded-[2px]"
            style={{ backgroundColor: item.cor }}
          />
          <span className="min-w-0 flex-1 truncate">{item.nome}</span>
          {item.valor === undefined ? null : (
            <span className="text-muted-foreground tabular-nums">{item.valor}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
