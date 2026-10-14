import { useState } from "react";

import type { PeriodoAnalise } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";

import { UNIDADE_INICIAL, type Unidade } from "../model";
import { AlternadorUnidade } from "./_AlternadorUnidade";
import { PeriodoPersonalizado } from "./_PeriodoPersonalizado";
import { TabelaAnalise } from "./_TabelaAnalise";
import { useIrParaAnalise } from "./_useIrParaAnalise";

type PropsTelaAnalise = {
  periodo: PeriodoAnalise;
  hoje: DataCivil;
};

/**
 * O painel principal da Análise (design §5.11): no topo, os campos do
 * Personalizado (só nele) e o alternador Pontos | Horas; embaixo, a tabela.
 * Precisa do `ProvedorAnalise` acima (a rota o monta).
 *
 * A unidade é estado desta tela: começa em Pontos, fica fora da URL e dura
 * enquanto a Análise estiver aberta (trocar de período não a desfaz). Os
 * gráficos (fase 31) usam a mesma.
 */
export function TelaAnalise({ periodo, hoje }: PropsTelaAnalise) {
  const [unidade, setUnidade] = useState<Unidade>(UNIDADE_INICIAL);
  const irPara = useIrParaAnalise();

  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <div className="flex flex-col gap-6 px-6 pt-4 pb-8">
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
        <TabelaAnalise periodo={periodo} unidade={unidade} />
      </div>
    </div>
  );
}
