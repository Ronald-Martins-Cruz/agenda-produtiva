import { useMemo, type ReactNode } from "react";

import { useAgora } from "@/shared/hooks";
import type { DataCivil } from "@/shared/lib/data-civil";
import { horaDosMinutos } from "@/shared/lib/hora";

import { produtividadeService } from "../api";
import { ContextoProdutividade } from "./_contextoProdutividade";
import { useConsulta } from "./_useConsulta";
import type { ValorProdutividade } from "./ValorProdutividade";

/** Um intervalo de datas, as duas pontas inclusas. */
type Intervalo = { de: DataCivil; ate: DataCivil };

type PropsProvedorProdutividade = {
  /** O período exibido (o da visão): o número do cabeçalho e do painel. */
  de: DataCivil;
  ate: DataCivil;
  /**
   * O intervalo dos % por dia (na Agenda, o da visão). Sem ele, os dias não
   * são pedidos: a Análise não os mostra.
   */
  dias?: Intervalo | undefined;
  /**
   * O intervalo da carga planejada de cada dia (no Dia e na Semana, o da
   * visão). Sem ele, a carga não é pedida: a Análise não a mostra.
   */
  carga?: Intervalo | undefined;
  /** O "hoje" do navegador. */
  hoje: DataCivil;
  /** Muda a cada `recarregar` das ocorrências; refaz as cargas. */
  versao: number;
  children: ReactNode;
};

/** Os itens por data, para cada dia da grade achar o seu. */
function porData<T extends { data: DataCivil }>(
  itens: readonly T[] | null | undefined,
): ReadonlyMap<DataCivil, T> {
  return new Map((itens ?? []).map((item) => [item.data, item] as const));
}

/**
 * Carrega `GET /produtividade` (o período exibido), `GET /produtividade/dias`
 * (o intervalo dos % por dia, se houver) e `GET /analise/dias` (a carga
 * planejada, se houver). As duas primeiras levam o agora do navegador (o
 * `hoje` e a hora do relógio da tela): contam o que já terminou nele. A carga
 * não, porque o planejado não depende dele. Todas são pedidas de novo quando
 * o intervalo delas, o `hoje` ou a `versao` mudam (`useConsulta`), e as duas
 * primeiras também a cada minuto, quando uma tarefa pode ter terminado:
 * depois de navegar, nada do período anterior aparece; numa recarga do mesmo
 * período, o número antigo fica até o novo chegar (a carga também na virada
 * do dia, que não muda o que ela soma). A falha não vira promessa rejeitada:
 * o período fica sem número (`falhou`), e os dias, sem % e sem carga.
 */
export function ProvedorProdutividade({
  de,
  ate,
  dias,
  carga,
  hoje,
  versao,
  children,
}: PropsProvedorProdutividade) {
  const hora = horaDosMinutos(useAgora().minutos);
  const gatilho = String(versao);
  const aCadaMinuto = `${gatilho}/${hora}`;
  const periodo = useConsulta(
    {
      chave: `${de}/${ate}/${hoje}`,
      consultar: (sinal) =>
        produtividadeService.doPeriodo(de, ate, hoje, hora, sinal),
    },
    aCadaMinuto,
  );
  const percentuais = useConsulta(
    dias === undefined
      ? null
      : {
          chave: `${dias.de}/${dias.ate}/${hoje}`,
          consultar: (sinal) =>
            produtividadeService.dosDias(dias.de, dias.ate, hoje, hora, sinal),
        },
    aCadaMinuto,
  );
  const planejado = useConsulta(
    carga === undefined
      ? null
      : {
          chave: `${carga.de}/${carga.ate}`,
          consultar: (sinal) =>
            produtividadeService.cargaDosDias(carga.de, carga.ate, sinal),
        },
    `${gatilho}/${hoje}`,
  );

  const mapaDosDias = useMemo(() => porData(percentuais), [percentuais]);
  const mapaDaCarga = useMemo(() => porData(planejado), [planejado]);
  const valor = useMemo<ValorProdutividade>(
    () => ({
      periodo: periodo ?? null,
      carregando: periodo === undefined,
      falhou: periodo === null,
      dias: mapaDosDias,
      carga: mapaDaCarga,
    }),
    [periodo, mapaDosDias, mapaDaCarga],
  );

  return (
    <ContextoProdutividade.Provider value={valor}>
      {children}
    </ContextoProdutividade.Provider>
  );
}
