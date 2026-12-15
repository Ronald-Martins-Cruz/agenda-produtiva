import { useState } from "react";

import { useAnalise } from "@/entities/analise";
import type { PeriodoAnalise } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";

import { categoriaQueFica, UNIDADE_INICIAL, type Unidade } from "../model";
import { AlternadorUnidade } from "./_AlternadorUnidade";
import { GraficosDaAnalise } from "./_GraficosDaAnalise";
import { PeriodoPersonalizado } from "./_PeriodoPersonalizado";
import { TabelaAnalise } from "./_TabelaAnalise";
import { useIrParaAnalise } from "./_useIrParaAnalise";

type PropsTelaAnalise = {
  periodo: PeriodoAnalise;
  hoje: DataCivil;
};

/**
 * O painel principal da Análise (design §5.11): no topo, os campos do
 * Personalizado (só nele) e o alternador Pontos | Horas; embaixo, os
 * gráficos (as pizzas e as barras) e a tabela. Precisa do `ProvedorAnalise`
 * acima (a rota o monta).
 *
 * A unidade e a categoria aberta no detalhe são estado desta tela, fora da
 * URL e independentes uma da outra: a unidade começa em Pontos, e o detalhe,
 * nas categorias. As duas duram enquanto a Análise estiver aberta (a rota
 * não remonta a tela ao trocar de período), com uma regra para o detalhe:
 * quando chega a Análise de um período em que a categoria aberta não
 * aparece, ele volta para todas (`categoriaQueFica`), e voltar a um período
 * com ela não o reabre.
 */
export function TelaAnalise({ periodo, hoje }: PropsTelaAnalise) {
  const [unidade, setUnidade] = useState<Unidade>(UNIDADE_INICIAL);
  const [aberta, setAberta] = useState<number | null>(null);
  const { analise } = useAnalise();
  const irPara = useIrParaAnalise();
  const fica = categoriaQueFica(aberta, analise);
  if (fica !== aberta) {
    setAberta(fica);
  }

  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <div className="flex flex-col gap-6 px-6 pt-4 pb-8 max-largo:px-4">
        <div className="flex flex-wrap items-start gap-4">
          {periodo.tipo === "personalizado" ? (
            <PeriodoPersonalizado
              de={periodo.de}
              ate={periodo.ate}
              hoje={hoje}
              aoEscolher={(de, ate) => {
                irPara({ tipo: "personalizado", de, ate });
              }}
            />
          ) : null}
          <div className="flex-1" />
          <AlternadorUnidade valor={unidade} aoMudar={setUnidade} />
        </div>
        <GraficosDaAnalise
          periodo={periodo}
          unidade={unidade}
          aberta={fica}
          aoAbrirCategoria={setAberta}
          aoVoltar={() => {
            setAberta(null);
          }}
        />
        <TabelaAnalise
          periodo={periodo}
          hoje={hoje}
          unidade={unidade}
          aberta={fica}
          aoAbrirCategoria={setAberta}
        />
      </div>
    </div>
  );
}
