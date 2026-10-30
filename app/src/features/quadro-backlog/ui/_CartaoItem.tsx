import { esperaDesde, textoDaEspera, type ItemBacklog } from "@/entities/backlog";
import { useHoje } from "@/shared/hooks";
import { cn } from "@/shared/lib/tailwind";

import { textoDoPeso } from "./_textos";

type PropsCartaoItem = {
  item: ItemBacklog;
  /**
   * O item saiu do quadro (concluído ou descartado): o cartão vem esmaecido,
   * com o título riscado, e sem o tempo de espera, que é de quem ainda espera.
   */
  fora?: boolean;
};

/**
 * Um cartão do quadro, como os do Trello: o título e, embaixo, a
 * subcategoria como etiqueta (quando o item é de uma), o peso e há quanto
 * tempo o item espera, desde a entrada, contra o "hoje" do navegador.
 */
export function CartaoItem({ item, fora = false }: PropsCartaoItem) {
  const hoje = useHoje();

  return (
    <li
      className={cn(
        "flex flex-col gap-1.5 rounded-lg border border-linha px-3 py-2",
        fora ? "bg-transparent text-muted-foreground" : "bg-card shadow-sm",
      )}
    >
      <h3
        className={cn(
          "text-sm leading-5 font-normal break-words",
          fora && "line-through",
        )}
      >
        {item.titulo}
      </h3>
      <div className="flex flex-wrap items-center gap-1.5 text-xs leading-4 text-muted-foreground">
        {item.subcategoria === null ? null : (
          <span
            data-testid="etiqueta-subcategoria"
            className="max-w-full truncate rounded-full bg-muted px-2 py-0.5"
          >
            {item.subcategoria.nome}
          </span>
        )}
        <span
          data-testid="peso-do-item"
          className="rounded-full border border-linha px-2 py-px font-medium"
        >
          {textoDoPeso(item.peso)}
        </span>
        {fora ? null : (
          <span data-testid="espera-do-item" className="ml-auto">
            {textoDaEspera(esperaDesde(item.criadoEm, hoje))}
          </span>
        )}
      </div>
    </li>
  );
}
