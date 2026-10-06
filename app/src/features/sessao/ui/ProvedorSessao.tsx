import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import { requisicaoService } from "@/shared/api";

import { sessaoService } from "../api";
import {
  contextoSessao,
  type EstadoSessao,
  type ResultadoEntrar,
  type ValorSessao,
} from "./_contextoSessao";

const SEM_SESSAO: EstadoSessao = { tipo: "anonimo", saiu: false };

/**
 * Dono único da sessão no app: pergunta `GET /sessao` na entrada, abre e
 * fecha a sessão, e derruba-a quando qualquer requisição em uso responde 401
 * de sessão inválida (o `ExigeSessao` então leva ao login guardando a rota).
 */
export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoSessao>({ tipo: "carregando" });

  useEffect(() => {
    const controle = new AbortController();
    sessaoService.consultar(controle.signal).then(
      (usuario) => {
        setEstado(usuario ? { tipo: "autenticado", usuario } : SEM_SESSAO);
      },
      () => {
        if (!controle.signal.aborted) {
          setEstado(SEM_SESSAO);
        }
      },
    );
    return () => {
      controle.abort();
    };
  }, []);

  useEffect(
    () =>
      requisicaoService.aoPerderSessao(() => {
        setEstado(SEM_SESSAO);
      }),
    [],
  );

  const entrar = useCallback(
    async (email: string, senha: string): Promise<ResultadoEntrar> => {
      try {
        const usuario = await sessaoService.entrar(email, senha);
        if (usuario === null) {
          return "recusado";
        }
        setEstado({ tipo: "autenticado", usuario });
        return "entrou";
      } catch {
        return "falhou";
      }
    },
    [],
  );

  const sair = useCallback(async (): Promise<void> => {
    try {
      await sessaoService.sair();
    } finally {
      setEstado({ tipo: "anonimo", saiu: true });
    }
  }, []);

  const valor = useMemo<ValorSessao>(
    () => ({ estado, entrar, sair }),
    [estado, entrar, sair],
  );

  return (
    <contextoSessao.Provider value={valor}>{children}</contextoSessao.Provider>
  );
}
