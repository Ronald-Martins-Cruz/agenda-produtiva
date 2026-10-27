import type { ReactNode } from "react";

import { useOcorrencias } from "@/entities/ocorrencia";
import { ProvedorProdutividade } from "@/entities/produtividade";
import type { Periodo } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";

type PropsProvedorProdutividadeDaRota = {
  /**
   * O período da visão (`periodoDaVisao`): o do número do cabeçalho e do
   * painel, o dos % por dia e o da carga planejada de cada dia.
   */
  periodo: Periodo;
  hoje: DataCivil;
  children: ReactNode;
};

/**
 * Pendura a carga da produtividade no ponto único de recarregar: a `versao`
 * do `useOcorrencias` muda a cada `recarregar`, e a produtividade refaz as
 * chamadas (a do período, a dos % por dia e a da carga). Fica na rota porque
 * uma entidade não importa outra.
 */
export function ProvedorProdutividadeDaRota({
  periodo,
  hoje,
  children,
}: PropsProvedorProdutividadeDaRota) {
  const { versao } = useOcorrencias();
  const intervalo = { de: periodo.inicio, ate: periodo.fim };
  return (
    <ProvedorProdutividade
      de={periodo.inicio}
      ate={periodo.fim}
      dias={intervalo}
      carga={intervalo}
      hoje={hoje}
      versao={versao}
    >
      {children}
    </ProvedorProdutividade>
  );
}
