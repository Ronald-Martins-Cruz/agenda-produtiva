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
  /**
   * O intervalo da carga planejada de cada dia: o da visão no Dia e na
   * Semana; nulo no Mês, que não a mostra (decisão 8 da v2.1).
   */
  periodoDaCarga: Periodo | null;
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
  periodoDosDias,
  periodoDaCarga,
  hoje,
  children,
}: PropsProvedorProdutividadeDaRota) {
  const { versao } = useOcorrencias();
  return (
    <ProvedorProdutividade
      de={periodo.inicio}
      ate={periodo.fim}
      dias={{ de: periodoDosDias.inicio, ate: periodoDosDias.fim }}
      carga={
        periodoDaCarga === null
          ? undefined
          : { de: periodoDaCarga.inicio, ate: periodoDaCarga.fim }
      }
      hoje={hoje}
      versao={versao}
    >
      {children}
    </ProvedorProdutividade>
  );
}
