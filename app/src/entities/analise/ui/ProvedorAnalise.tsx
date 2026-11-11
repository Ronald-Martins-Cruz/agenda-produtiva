import { useEffect, useMemo, useState, type ReactNode } from "react";

import { useAgora } from "@/shared/hooks";
import type { DataCivil } from "@/shared/lib/data-civil";
import { horaDosMinutos } from "@/shared/lib/hora";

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
 * Carrega `GET /analise` do período, sempre com o agora do navegador (o
 * `hoje` e a hora do relógio da tela), e o refaz quando o período, o `hoje`
 * ou a `versao` mudam, e a cada minuto, quando uma tarefa pode ter terminado
 * (o número antigo fica até o novo chegar). Uma carga nova cancela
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
  const hora = horaDosMinutos(useAgora().minutos);

  useEffect(() => {
    const controle = new AbortController();
    void analiseService.doPeriodo(de, ate, hoje, hora, controle.signal).then(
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
  }, [de, ate, hoje, hora, versao, chave]);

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
