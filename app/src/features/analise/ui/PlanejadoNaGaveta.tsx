import { useAnalise } from "@/entities/analise";
import { useCategorias } from "@/entities/categoria";
import type { Visao } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";
import { GraficoPizza } from "@/shared/ui/GraficoPizza";
import { LegendaDoGrafico } from "@/shared/ui/LegendaDoGrafico";

import { nivelDosGraficos, pizzaDoNivel } from "./_dadosDosGraficos";
import { FiguraDoGrafico } from "./_FiguraDoGrafico";
import {
  detalheDoPlanejadoDaAgenda,
  NOME_DA_COLUNA,
} from "./_textosDaAnalise";
import { periodoCurtoDaVisao } from "./_textosDosGraficos";

type PropsPlanejadoNaGaveta = {
  /** A visão e a data da agenda: o rótulo diz o período delas. */
  visao: Visao;
  data: DataCivil;
};

/** O fundo da gaveta: o do vão entre as fatias. */
const SUPERFICIE = "var(--superficie)";
const AVISO = "text-sm text-muted-foreground";

/**
 * A pizza do planejado da gaveta da Agenda (escopo v2 §4): o planejado do
 * período exibido, por categoria, só em pontos, com a legenda e o rótulo
 * "Planejado · 4–10 out." (o detalhe no hover). As fatias não abrem
 * detalhe. Precisa do `ProvedorAnalise` acima, com o período da visão e a
 * `versao` das ocorrências (a rota o monta): ela recarrega junto com o
 * painel. Sem tarefas no período, diz isso em texto.
 */
export function PlanejadoNaGaveta({ visao, data }: PropsPlanejadoNaGaveta) {
  const { analise, falhou } = useAnalise();
  const { buscar } = useCategorias();
  const pizza =
    analise === null || analise.vazia
      ? null
      : pizzaDoNivel(nivelDosGraficos(analise, null, buscar), "planejado", "pontos");

  return (
    <FiguraDoGrafico
      nome={NOME_DA_COLUNA.planejado}
      periodo={periodoCurtoDaVisao(visao, data)}
      detalhe={detalheDoPlanejadoDaAgenda(visao)}
      className="px-4"
    >
      {falhou ? <p className={AVISO}>Não foi possível carregar o planejado.</p> : null}
      {analise?.vazia === true ? (
        <p className={AVISO}>Nenhuma tarefa neste período.</p>
      ) : null}
      {pizza === null ? null : (
        <>
          <GraficoPizza
            fatias={pizza.fatias}
            superficie={SUPERFICIE}
            className="mx-auto max-w-40"
          />
          <LegendaDoGrafico
            itens={pizza.legenda}
            rotulo={`Legenda: ${NOME_DA_COLUNA.planejado}`}
          />
        </>
      )}
    </FiguraDoGrafico>
  );
}
