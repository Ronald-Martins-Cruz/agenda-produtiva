import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useHoje } from "@/shared/hooks";

import { backlogService } from "../api";
import type { ColunaBacklog } from "../model";
import { ContextoBacklog } from "./_contextoBacklog";
import type { ValorBacklog } from "./ValorBacklog";

/** O resultado de uma carga. */
type Carga = { colunas: readonly ColunaBacklog[]; falhou: boolean };

const NENHUMA: readonly ColunaBacklog[] = [];

/**
 * Carrega o quadro (`GET /backlog`, com os concluídos e os descartados) ao
 * montar, e de novo a cada `recarregar`. Vai na rota do Backlog, em volta do
 * que ela desenha: abrir a tela busca o quadro de novo. Uma carga nova
 * cancela a anterior; num `recarregar`, as listas antigas ficam até as novas
 * chegarem e, se a carga falha, também ficam, com `falhou`.
 *
 * Cada carga leva o `hoje` do navegador (fase 49), com que a API dá a marca
 * da agenda de cada item; quando o dia vira, o quadro carrega de novo.
 */
export function ProvedorBacklog({ children }: { children: ReactNode }) {
  const [carga, setCarga] = useState<Carga | null>(null);
  const pedido = useRef<AbortController | null>(null);
  const hoje = useHoje();
  const hojeDaCarga = useRef(hoje);

  // Antes dos efeitos comuns: a carga da virada do dia já lê o hoje novo.
  useLayoutEffect(() => {
    hojeDaCarga.current = hoje;
  }, [hoje]);

  const recarregar = useCallback((): Promise<void> => {
    pedido.current?.abort();
    const controle = new AbortController();
    pedido.current = controle;

    return backlogService.listar(hojeDaCarga.current, controle.signal).then(
      (colunas) => {
        if (!controle.signal.aborted) {
          setCarga({ colunas, falhou: false });
        }
      },
      () => {
        if (!controle.signal.aborted) {
          setCarga((anterior) => ({
            colunas: anterior?.colunas ?? NENHUMA,
            falhou: true,
          }));
        }
      },
    );
  }, []);

  useEffect(() => {
    void recarregar();
    const pedidos = pedido;
    return () => {
      pedidos.current?.abort();
    };
  }, [recarregar, hoje]);

  const valor = useMemo<ValorBacklog>(
    () => ({
      colunas: carga?.colunas ?? NENHUMA,
      carregando: carga === null,
      falhou: carga?.falhou ?? false,
      recarregar,
    }),
    [carga, recarregar],
  );

  return (
    <ContextoBacklog.Provider value={valor}>{children}</ContextoBacklog.Provider>
  );
}
