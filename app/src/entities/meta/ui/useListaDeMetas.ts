import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { useHoje } from "@/shared/hooks";

import { cadastroDeMetasService } from "../api";
import type { MetaComProgresso } from "../model";

/** O que `useListaDeMetas` devolve. */
export type ListaDeMetas = {
  /** As metas da última carga que deu certo, em ordem de criação; vazia antes da primeira. */
  metas: readonly MetaComProgresso[];
  /** A primeira carga ainda não chegou. */
  carregando: boolean;
  /** A última carga falhou (as metas de antes, se havia, continuam). */
  falhou: boolean;
  /**
   * Busca a lista de novo. Chame depois de toda ação nas metas. Estável;
   * cancela a carga anterior, resolve quando esta termina (ou outra mais nova
   * a substitui) e nunca rejeita: a falha vai para `falhou`.
   */
  recarregar: () => Promise<void>;
};

type Carga = { metas: readonly MetaComProgresso[]; falhou: boolean };

const NENHUMA: readonly MetaComProgresso[] = [];

/**
 * As metas do usuário com o progresso (`GET /metas?hoje`), carregadas ao
 * montar, de novo a cada `recarregar` e quando o dia vira (o progresso e a
 * situação dependem do hoje do navegador). É da tela que as mostra: abrir a
 * tela busca a lista de novo.
 */
export function useListaDeMetas(): ListaDeMetas {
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

    return cadastroDeMetasService.listar(hojeDaCarga.current, controle.signal).then(
      (metas) => {
        if (!controle.signal.aborted) {
          setCarga({ metas, falhou: false });
        }
      },
      () => {
        if (!controle.signal.aborted) {
          setCarga((anterior) => ({ metas: anterior?.metas ?? NENHUMA, falhou: true }));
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

  return {
    metas: carga?.metas ?? NENHUMA,
    carregando: carga === null,
    falhou: carga?.falhou ?? false,
    recarregar,
  };
}
