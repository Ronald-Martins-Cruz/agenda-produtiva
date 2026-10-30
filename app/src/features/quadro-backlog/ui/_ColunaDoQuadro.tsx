import { useId } from "react";

import type { ColunaBacklog } from "@/entities/backlog";
import { AmostraCor } from "@/entities/categoria";

import { AdicionarItem } from "./_AdicionarItem";
import { CartaoItem } from "./_CartaoItem";
import { SecaoRecolhida } from "./_SecaoRecolhida";
import {
  nomeDaSecao,
  nomeDosItens,
  resumoDaLista,
  TEXTOS,
} from "./_textos";

/**
 * A lista de uma categoria ativa, lado a lado com as outras: no topo, a cor,
 * o nome e quantos itens ela tem com a soma dos pesos (os números da API);
 * embaixo, os cartões do quadro, na ordem dela, "+ Adicionar um item" e as
 * seções recolhidas dos concluídos e dos descartados. A lista cresce com os
 * cartões até a altura do quadro, e daí rola por dentro.
 */
export function ColunaDoQuadro({ coluna }: { coluna: ColunaBacklog }) {
  const idDoNome = useId();

  return (
    <section
      aria-labelledby={idDoNome}
      className="flex max-h-full w-68 shrink-0 flex-col rounded-xl bg-muted"
    >
      <div className="flex flex-col gap-0.5 px-4 pt-3 pb-2">
        <h2
          id={idDoNome}
          className="flex min-w-0 items-center gap-2 text-sm leading-5 font-medium"
        >
          {coluna.cor === null ? null : <AmostraCor cor={coluna.cor} />}
          <span className="truncate">{coluna.nome}</span>
        </h2>
        <p
          data-testid="resumo-da-lista"
          className="text-xs leading-4 text-muted-foreground"
        >
          {resumoDaLista(coluna.totalItens, coluna.somaPesos)}
        </p>
      </div>
      <div className="flex min-h-0 flex-col gap-2 overflow-y-auto px-2 pb-2">
        <ul aria-label={nomeDosItens(coluna.nome)} className="space-y-2">
          {coluna.itens.map((item) => (
            <CartaoItem key={item.id} item={item} />
          ))}
        </ul>
        <AdicionarItem categoriaId={coluna.id} />
        <SecaoRecolhida
          rotulo={TEXTOS.concluidos}
          total={coluna.concluidosCount}
          itens={coluna.concluidos}
          nomeDaLista={nomeDaSecao(TEXTOS.concluidos, coluna.nome)}
        />
        <SecaoRecolhida
          rotulo={TEXTOS.descartados}
          total={coluna.descartadosCount}
          itens={coluna.descartados}
          nomeDaLista={nomeDaSecao(TEXTOS.descartados, coluna.nome)}
        />
      </div>
    </section>
  );
}
