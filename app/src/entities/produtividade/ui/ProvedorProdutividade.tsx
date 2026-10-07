import { useEffect, useMemo, useState, type ReactNode } from "react";

import type { DataCivil } from "@/shared/lib/data-civil";

import { produtividadeService } from "../api";
import type { Produtividade, ProdutividadeDoDia } from "../model";
import { ContextoProdutividade } from "./_contextoProdutividade";
import type { ValorProdutividade } from "./ValorProdutividade";

type PropsProvedorProdutividade = {
  /** O período exibido (o da visão): o número do cabeçalho e do painel. */
  de: DataCivil;
  ate: DataCivil;
  /** O intervalo dos % por dia (no Mês, a grade inteira, com os vizinhos). */
  diasDe: DataCivil;
  diasAte: DataCivil;
  /** O "hoje" do navegador. */
  hoje: DataCivil;
  /** Muda a cada `recarregar` das ocorrências; refaz as duas cargas. */
  versao: number;
  children: ReactNode;
};

/** O resultado de uma carga, com a chave dos parâmetros que a pediram. */
type Carga<T> = { chave: string; valor: T | null };

const SEM_DIAS: ReadonlyMap<DataCivil, ProdutividadeDoDia> = new Map();

/**
 * Carrega `GET /produtividade` (o período exibido) e `GET /produtividade/dias`
 * (o intervalo dos % por dia), sempre com o `hoje` do navegador. Refaz as
 * cargas quando o período, o `hoje` ou a `versao` mudam. Uma carga nova
 * cancela a anterior; nada do que chega fora de hora entra no estado. Depois
 * de navegar, nada do período anterior aparece; numa recarga do mesmo
 * período, o número antigo fica até o novo chegar. A falha não vira promessa
 * rejeitada: o período fica sem número (`falhou`) e os dias, sem %.
 */
export function ProvedorProdutividade({
  de,
  ate,
  diasDe,
  diasAte,
  hoje,
  versao,
  children,
}: PropsProvedorProdutividade) {
  const [periodo, setPeriodo] = useState<Carga<Produtividade> | null>(null);
  const [dias, setDias] = useState<Carga<ProdutividadeDoDia[]> | null>(null);
  const chavePeriodo = `${de}/${ate}/${hoje}`;
  const chaveDias = `${diasDe}/${diasAte}/${hoje}`;

  useEffect(() => {
    const controle = new AbortController();
    void produtividadeService.doPeriodo(de, ate, hoje, controle.signal).then(
      (valor) => {
        if (!controle.signal.aborted) {
          setPeriodo({ chave: chavePeriodo, valor });
        }
      },
      () => {
        if (!controle.signal.aborted) {
          setPeriodo({ chave: chavePeriodo, valor: null });
        }
      },
    );
    return () => {
      controle.abort();
    };
  }, [de, ate, hoje, versao, chavePeriodo]);

  useEffect(() => {
    const controle = new AbortController();
    void produtividadeService
      .dosDias(diasDe, diasAte, hoje, controle.signal)
      .then(
        (valor) => {
          if (!controle.signal.aborted) {
            setDias({ chave: chaveDias, valor });
          }
        },
        () => {
          if (!controle.signal.aborted) {
            setDias({ chave: chaveDias, valor: null });
          }
        },
      );
    return () => {
      controle.abort();
    };
  }, [diasDe, diasAte, hoje, versao, chaveDias]);

  const periodoAtual = periodo?.chave === chavePeriodo ? periodo : null;
  const diasAtuais = dias?.chave === chaveDias ? dias.valor : null;
  const mapaDosDias = useMemo(
    () =>
      diasAtuais === null
        ? SEM_DIAS
        : new Map(diasAtuais.map((dia) => [dia.data, dia] as const)),
    [diasAtuais],
  );

  const valor = useMemo<ValorProdutividade>(
    () => ({
      periodo: periodoAtual?.valor ?? null,
      carregando: periodoAtual === null,
      falhou: periodoAtual !== null && periodoAtual.valor === null,
      dias: mapaDosDias,
      hoje,
      versao,
    }),
    [periodoAtual, mapaDosDias, hoje, versao],
  );

  return (
    <ContextoProdutividade.Provider value={valor}>
      {children}
    </ContextoProdutividade.Provider>
  );
}
