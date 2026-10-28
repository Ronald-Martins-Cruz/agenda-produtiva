import { useAnalise } from "@/entities/analise";
import { useCategorias } from "@/entities/categoria";
import { periodoCurtoDaAnalise, type PeriodoAnalise } from "@/entities/visao";

import type { Unidade } from "../model";
import { BarrasDaAnalise } from "./_BarrasDaAnalise";
import { CabecalhoDoDetalhe } from "./_CabecalhoDoDetalhe";
import { nivelDosGraficos, pizzaDoNivel } from "./_dadosDosGraficos";
import { PizzaDaAnalise } from "./_PizzaDaAnalise";
import { detalheDaColuna, NOME_DA_COLUNA } from "./_textosDaAnalise";

type PropsGraficosDaAnalise = {
  periodo: PeriodoAnalise;
  unidade: Unidade;
  /** A categoria aberta no detalhe, ou `null` nas categorias. */
  aberta: number | null;
  aoAbrirCategoria: (id: number) => void;
  aoVoltar: () => void;
};

/** O fundo do painel da Análise: o do vão entre as fatias e os segmentos. */
const SUPERFICIE = "var(--background)";
const PIZZA = "w-56";

/**
 * As pizzas do planejado e do concluído, lado a lado, e as barras do
 * concluído pelo período, em Pontos ou Horas. Nas categorias, clicar numa
 * fatia ou num segmento abre o detalhe; no detalhe, os gráficos mostram as
 * subcategorias da categoria aberta (com a "geral"), em tons da cor dela, e
 * "Todas as categorias" volta. Sem Análise (carregando, falha ou período
 * sem tarefas), nada: a tabela diz o que houve.
 */
export function GraficosDaAnalise({
  periodo,
  unidade,
  aberta,
  aoAbrirCategoria,
  aoVoltar,
}: PropsGraficosDaAnalise) {
  const { analise } = useAnalise();
  const { buscar } = useCategorias();
  if (analise === null || analise.vazia) {
    return null;
  }
  const nivel = nivelDosGraficos(analise, aberta, buscar);
  const curto = periodoCurtoDaAnalise(periodo);
  const { diaInteiro } = nivel.total;
  const abrir =
    nivel.categoria === null
      ? (chave: string) => {
          aoAbrirCategoria(Number(chave));
        }
      : undefined;

  return (
    <div className="flex flex-col gap-6">
      {nivel.categoria === null ? null : (
        <CabecalhoDoDetalhe categoria={nivel.categoria} aoVoltar={aoVoltar} />
      )}
      <div className="flex flex-wrap items-start gap-12 max-largo:flex-col max-largo:gap-8">
        <PizzaDaAnalise
          nome={NOME_DA_COLUNA.planejado}
          periodo={curto}
          detalhe={detalheDaColuna("planejado", periodo.tipo, unidade, diaInteiro)}
          {...pizzaDoNivel(nivel, "planejado", unidade)}
          superficie={SUPERFICIE}
          aoClicar={abrir}
          className={PIZZA}
        />
        <PizzaDaAnalise
          nome={NOME_DA_COLUNA.concluido}
          periodo={curto}
          detalhe={detalheDaColuna("concluido", periodo.tipo, unidade, diaInteiro)}
          {...pizzaDoNivel(nivel, "concluido", unidade)}
          superficie={SUPERFICIE}
          aoClicar={abrir}
          className={PIZZA}
        />
      </div>
      <BarrasDaAnalise
        nivel={nivel}
        periodo={periodo}
        unidade={unidade}
        aoAbrirCategoria={nivel.categoria === null ? aoAbrirCategoria : undefined}
      />
    </div>
  );
}
