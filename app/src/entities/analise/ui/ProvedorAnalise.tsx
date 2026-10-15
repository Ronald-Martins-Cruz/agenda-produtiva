import { useEffect, useMemo, useState, type ReactNode } from "react";

import type { DataCivil } from "@/shared/lib/data-civil";

import { analiseService } from "../api";
import type { Analise } from "../model";
import { ContextoAnalise } from "./_contextoAnalise";
import type { ValorAnalise } from "./ValorAnalise";

type PropsProvedorAnalise = {
  de: DataCivil;
  ate: DataCivil;
  /** O "hoje" do navegador (`useHoje`). */
  hoje: DataCivil;
  /**
   * Muda quando as tarefas mudam (na Agenda, a `versao` do `useOcorrencias`);
   * refaz a carga. A tela de Análise não altera tarefas e não o passa.
   */
  versao?: number;
  children: ReactNode;
};

/** O resultado de uma carga, com a chave dos parâmetros que a pediram. */
type Carga = { chave: string; valor: Analise | null };

/**
 * Carrega `GET /analise` do período, sempre com o `hoje` do navegador, e o
 * refaz quando o período, o `hoje` ou a `versao` mudam. Uma carga nova cancela
 * a anterior; nada do que chega fora de hora entra no estado. Depois de
 * trocar de período, nada do anterior aparece (como a produtividade). A
 * falha não vira promessa rejeitada: fica `falhou`, sem Análise.
 */
export function ProvedorAnalise({
  de,
  ate,
  hoje,
  versao = 0,
  children,
}: PropsProvedorAnalise) {
  const [carga, setCarga] = useState<Carga | null>(null);
  const chave = `${de}/${ate}/${hoje}`;

  useEffect(() => {
    const controle = new AbortController();
    void analiseService.doPeriodo(de, ate, hoje, controle.signal).then(
      (valor) => {
        if (!controle.signal.aborted) {
          setCarga({ chave, valor });
        }
      },
      () => {
        if (!controle.signal.aborted) {
          setCarga({ chave, valor: null });
        }
      },
    );
    return () => {
      controle.abort();
    };
  }, [de, ate, hoje, versao, chave]);

  const atual = carga?.chave === chave ? carga : null;
  const valor = useMemo<ValorAnalise>(
    () => ({
      analise: atual?.valor ?? null,
      carregando: atual === null,
      falhou: atual !== null && atual.valor === null,
      de,
      ate,
      hoje,
      versao,
    }),
    [atual, de, ate, hoje, versao],
  );

  return (
    <ContextoAnalise.Provider value={valor}>{children}</ContextoAnalise.Provider>
  );
}
