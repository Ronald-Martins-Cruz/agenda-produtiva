import type { PointerEvent as EventoPonteiro } from "react";

import {
  dataDaEntrada,
  esperaDesde,
  textoDaEspera,
  type ItemBacklog,
} from "@/entities/backlog";
import { useHoje } from "@/shared/hooks";
import { cn } from "@/shared/lib/tailwind";

import type { LadoDaQueda } from "../model";
import { MarcaDaAgenda } from "./_MarcaDaAgenda";
import { PontoDeQueda } from "./_PontoDeQueda";
import { textoDoPeso } from "./_textos";
import { useAbrirItem } from "./_useAbrirItem";

type PropsCartaoItem = {
  item: ItemBacklog;
  /**
   * O item saiu do quadro (concluído ou descartado): o cartão vem esmaecido,
   * com o título riscado, e sem a entrada e o tempo de espera, que são de
   * quem ainda espera.
   */
  fora?: boolean;
  /**
   * O `pointerdown` do arraste (fase 50): só o cartão do quadro o tem, e só
   * ele leva a marca `data-cartao-backlog`, que o arraste mede.
   */
  aoPressionar?: (evento: EventoPonteiro<HTMLElement>) => void;
  /** O cartão está sendo arrastado: o original fica esmaecido no lugar. */
  arrastado?: boolean;
  /** A linha do ponto de inserção, no vão antes ou depois deste cartão. */
  queda?: LadoDaQueda | null;
};

/**
 * O cartão: no quadro, com fundo e sombra; fora dele, esmaecido pela cor do
 * texto. O que se arrasta não seleciona texto, e o original de um arraste fica
 * esmaecido no lugar. O que abre os detalhes no clique tem o ponteiro de clique.
 */
function classesDoCartao(
  fora: boolean,
  arrastavel: boolean,
  arrastado: boolean,
  clicavel: boolean,
): string {
  return cn(
    "relative flex flex-col gap-1.5 rounded-lg border border-linha px-3 py-2",
    fora ? "bg-transparent text-muted-foreground" : "bg-card shadow-sm",
    arrastavel && "select-none",
    arrastado && "opacity-40",
    clicavel && "cursor-pointer hover:shadow-md",
  );
}

/**
 * Um cartão do quadro, como os do Trello: o título e, embaixo, a
 * subcategoria como etiqueta (quando o item é de uma), o peso, a data da
 * entrada e há quanto tempo o item espera, contra o "hoje" do navegador; no do
 * quadro, a marca da agenda (fase 49). O clique abre os detalhes do item.
 */
export function CartaoItem({
  item,
  fora = false,
  aoPressionar,
  arrastado = false,
  queda = null,
}: PropsCartaoItem) {
  const hoje = useHoje();
  const arrastavel = aoPressionar !== undefined;
  const aoClicar = useAbrirItem(item);

  return (
    <li
      data-cartao-backlog={arrastavel ? "" : undefined}
      onPointerDown={aoPressionar}
      onClick={aoClicar}
      className={classesDoCartao(fora, arrastavel, arrastado, aoClicar !== undefined)}
    >
      {queda === null ? null : <PontoDeQueda lugar={queda} />}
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
          <span className="ml-auto whitespace-nowrap">
            <span data-testid="entrada-do-item">{dataDaEntrada(item.criadoEm)}</span>
            {" · "}
            <span data-testid="espera-do-item">
              {textoDaEspera(esperaDesde(item.criadoEm, hoje))}
            </span>
          </span>
        )}
      </div>
      <MarcaDaAgenda item={item} />
    </li>
  );
}
