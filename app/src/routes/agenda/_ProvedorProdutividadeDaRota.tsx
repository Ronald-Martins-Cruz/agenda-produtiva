import type { ReactNode } from "react";

import { useOcorrencias } from "@/entities/ocorrencia";
import { ProvedorProdutividade } from "@/entities/produtividade";
import type { Periodo } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";

type PropsProvedorProdutividadeDaRota = {
  /** O período da visão: o número do cabeçalho e do painel (`periodoDaVisao`). */
  periodo: Periodo;
  /** O intervalo dos % por dia: o que a grade carrega (no Mês, a grade inteira). */
  periodoDosDias: Periodo;
  hoje: DataCivil;
  children: ReactNode;
};

/**
 * Pendura a carga da produtividade no ponto único de recarregar: a `versao`
 * do `useOcorrencias` muda a cada `recarregar`, e a produtividade refaz as
 * duas chamadas. Fica na rota porque uma entidade não importa outra.
 */
export function ProvedorProdutividadeDaRota({
  periodo,
  periodoDosDias,
  hoje,
  children,
}: PropsProvedorProdutividadeDaRota) {
  const { versao } = useOcorrencias();
  return (
    <ProvedorProdutividade
      de={periodo.inicio}
      ate={periodo.fim}
      diasDe={periodoDosDias.inicio}
      diasAte={periodoDosDias.fim}
      hoje={hoje}
      versao={versao}
    >
      {children}
    </ProvedorProdutividade>
  );
}
