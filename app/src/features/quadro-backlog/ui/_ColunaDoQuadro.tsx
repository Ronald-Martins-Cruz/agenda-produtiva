import { useId } from "react";

import type { ColunaBacklog } from "@/entities/backlog";
import { AmostraCor } from "@/entities/categoria";

import { ladoDaQueda } from "../model";
import { AdicionarItem } from "./_AdicionarItem";
import { CartaoItem } from "./_CartaoItem";
import { PontoDeQueda } from "./_PontoDeQueda";
import { SecaoRecolhida } from "./_SecaoRecolhida";
import type { EncaixeDoCartao } from "./_useArrasteCartao";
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
 *
 * Os cartões do quadro se arrastam (`arraste`, fase 50): a `section` leva o
 * `id` da categoria em `data-lista-backlog`, para o arraste achar a lista sob
 * o ponteiro, e a linha do ponto de inserção aparece no vão em que o cartão
 * entraria (na lista vazia, no lugar dos cartões).
 */
export function ColunaDoQuadro({
  coluna,
  arraste,
}: {
  coluna: ColunaBacklog;
  arraste: EncaixeDoCartao;
}) {
  const idDoNome = useId();
  const lacuna =
    arraste.lugar?.colunaId === coluna.id ? arraste.lugar.lacuna : null;
  const total = coluna.itens.length;

  return (
    // No compacto, quase a largura da tela (com um pedaço da lista seguinte à
    // vista), e a rolagem do quadro para no começo dela.
    <section
      aria-labelledby={idDoNome}
      data-lista-backlog={coluna.id}
      className="flex max-h-full w-68 shrink-0 flex-col rounded-xl bg-muted max-largo:w-[calc(100vw-3rem)] max-largo:min-w-75 max-largo:snap-start"
    >
      <div className="flex flex-col gap-0.5 px-4 pt-3 pb-0.5">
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
      {/* O `pt-1.5` deixa à vista a linha antes do primeiro cartão. */}
      <div className="flex min-h-0 flex-col gap-2 overflow-y-auto px-2 pt-1.5 pb-2">
        <ul aria-label={nomeDosItens(coluna.nome)} className="space-y-2">
          {coluna.itens.map((item, indice) => (
            <CartaoItem
              key={item.id}
              item={item}
              aoPressionar={(evento) => {
                arraste.aoPressionar(item, evento);
              }}
              arrastado={arraste.arrastado === item.id}
              queda={lacuna === null ? null : ladoDaQueda(indice, total, lacuna)}
            />
          ))}
          {lacuna !== null && total === 0 ? (
            <li aria-hidden className="relative h-0.5">
              <PontoDeQueda lugar="aqui" />
            </li>
          ) : null}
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
