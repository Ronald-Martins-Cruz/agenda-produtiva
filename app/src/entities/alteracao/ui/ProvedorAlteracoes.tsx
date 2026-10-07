import { useCallback, useMemo, useState, type ReactNode } from "react";

import type { AcaoAlteracao, AlteracaoRegistrada } from "../model";
import { ContextoAlteracoes } from "./_contextoAlteracoes";
import type { ValorAlteracoes } from "./ValorAlteracoes";

type PropsProvedorAlteracoes = { children: ReactNode };

/**
 * Guarda a última alteração (o `alteracaoId` e a ação) num ponto só, para o
 * desfazer da fase 15. Fica acima do roteador, então sobrevive à navegação
 * (ir à página de edição e voltar). Só guarda: não chama a API.
 */
export function ProvedorAlteracoes({ children }: PropsProvedorAlteracoes) {
  const [ultima, setUltima] = useState<AlteracaoRegistrada | null>(null);

  const registrar = useCallback((id: number, acao: AcaoAlteracao): void => {
    setUltima({ id, acao });
  }, []);

  const valor = useMemo<ValorAlteracoes>(
    () => ({ ultima, registrar }),
    [ultima, registrar],
  );

  return (
    <ContextoAlteracoes.Provider value={valor}>
      {children}
    </ContextoAlteracoes.Provider>
  );
}
