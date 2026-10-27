import type { ReactNode } from "react";

import { ProvedorAnalise } from "@/entities/analise";
import { useOcorrencias } from "@/entities/ocorrencia";
import type { Periodo } from "@/entities/visao";
import type { DataCivil } from "@/shared/lib/data-civil";

type PropsProvedorAnaliseDaRota = {
  /** O período da visão (`periodoDaVisao`): o dia, ou de domingo a sábado. */
  periodo: Periodo;
  hoje: DataCivil;
  children: ReactNode;
};

/**
 * A Análise do período exibido, para a pizza do planejado da gaveta,
 * pendurada no ponto único de recarregar como a produtividade: a `versao` do
 * `useOcorrencias` muda a cada `recarregar` (criar, concluir, editar, mover,
 * excluir e desfazer), e a Análise é consultada de novo. Fica na rota porque
 * uma entidade não importa outra.
 */
export function ProvedorAnaliseDaRota({
  periodo,
  hoje,
  children,
}: PropsProvedorAnaliseDaRota) {
  const { versao } = useOcorrencias();
  return (
    <ProvedorAnalise
      de={periodo.inicio}
      ate={periodo.fim}
      hoje={hoje}
      versao={versao}
    >
      {children}
    </ProvedorAnalise>
  );
}
