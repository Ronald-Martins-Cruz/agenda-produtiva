import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";

import type {
  AcaoAlteracao,
  AlteracaoRegistrada,
  AvisoDoCanto,
} from "../model";
import { ContextoAlteracoes } from "./_contextoAlteracoes";
import type { ValorAlteracoes } from "./ValorAlteracoes";

type PropsProvedorAlteracoes = { children: ReactNode };

const ACOES_COM_DESFAZER: readonly AcaoAlteracao[] = [
  "concluir",
  "desmarcar",
  "mover",
  "excluir",
];

/**
 * Guarda a última alteração (o `alteracaoId` e a ação) num ponto só, e o
 * aviso do canto inferior esquerdo que a acompanha (desfazer ou falha, um de
 * cada vez). Fica acima do roteador, então sobrevive à navegação. Só guarda:
 * não chama a API.
 */
export function ProvedorAlteracoes({ children }: PropsProvedorAlteracoes) {
  const [ultima, setUltima] = useState<AlteracaoRegistrada | null>(null);
  const [aviso, setAviso] = useState<AvisoDoCanto | null>(null);
  const proximaChave = useRef(0);

  const registrar = useCallback((id: number, acao: AcaoAlteracao): void => {
    const alteracao = { id, acao };
    setUltima(alteracao);
    proximaChave.current += 1;
    setAviso(
      ACOES_COM_DESFAZER.includes(acao)
        ? { chave: proximaChave.current, tipo: "desfazer", alteracao }
        : null,
    );
  }, []);

  const avisarFalha = useCallback((mensagem: string): void => {
    proximaChave.current += 1;
    setAviso({ chave: proximaChave.current, tipo: "falha", mensagem });
  }, []);

  const avisarFalhaSe = useCallback(
    (anterior: AvisoDoCanto, mensagem: string): void => {
      proximaChave.current += 1;
      const chave = proximaChave.current;
      setAviso((atual) =>
        atual?.chave === anterior.chave
          ? { chave, tipo: "falha", mensagem }
          : atual,
      );
    },
    [],
  );

  const fecharAviso = useCallback((fechado: AvisoDoCanto): void => {
    setAviso((atual) => (atual?.chave === fechado.chave ? null : atual));
  }, []);

  const valor = useMemo<ValorAlteracoes>(
    () => ({
      ultima,
      registrar,
      aviso,
      avisarFalha,
      avisarFalhaSe,
      fecharAviso,
    }),
    [ultima, registrar, aviso, avisarFalha, avisarFalhaSe, fecharAviso],
  );

  return (
    <ContextoAlteracoes.Provider value={valor}>
      {children}
    </ContextoAlteracoes.Provider>
  );
}
