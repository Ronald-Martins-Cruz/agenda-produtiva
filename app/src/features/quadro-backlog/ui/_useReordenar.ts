import { useCallback, useLayoutEffect, useRef, useState } from "react";

import {
  backlogService,
  useBacklog,
  type ColunaBacklog,
  type ItemReordenacao,
} from "@/entities/backlog";

import { rearranjoDaSolta, type LugarNoQuadro } from "../model";

type EstadoReordenar = {
  /** As listas a desenhar: as da API ou, enquanto o reordenar espera, as já rearranjadas. */
  colunas: readonly ColunaBacklog[];
  /** Um reordenar espera a API (outro arraste não começa). */
  esperando: boolean;
  /** O último reordenar falhou (o aviso fica até o próximo ir à API). */
  falhou: boolean;
  soltar: (itemId: number, lugar: LugarNoQuadro) => void;
};

/**
 * O que acontece depois de soltar um cartão (fase 50). No mesmo lugar, nada,
 * nem a rede. Senão, o cartão vai na hora para o lugar novo, e os números do
 * topo das duas listas mudam pelo peso dele, enquanto o `POST
 * /backlog/reordenar` vai com todos os cartões das listas que mudaram. Se a
 * API aceita, o ponto único `recarregar()` alinha o quadro com ela, e as
 * listas rearranjadas só saem depois de a carga nova chegar (não pisca). Se
 * falha, o quadro volta ao que a API tinha, recarrega e mostra o aviso. Sem
 * desfazer: arrasta-se de volta.
 *
 * A soltura rearranja as listas do momento em que o mouse sobe, e não as de
 * quando ele desceu: uma carga que chega no meio do arraste (o `recarregar()`
 * de criar, ou de uma falha) já está na tela, e a lacuna sai dela. O `ref` é
 * atualizado no mesmo commit que põe as listas novas na tela.
 */
export function useReordenar(): EstadoReordenar {
  const { colunas, recarregar } = useBacklog();
  const [rearranjadas, setRearranjadas] = useState<readonly ColunaBacklog[] | null>(null);
  const [falhou, setFalhou] = useState(false);
  const atuais = useRef(colunas);
  useLayoutEffect(() => {
    atuais.current = colunas;
  }, [colunas]);

  const enviar = useCallback(
    async (pedido: readonly ItemReordenacao[]) => {
      try {
        await backlogService.reordenar(pedido);
      } catch {
        setRearranjadas(null);
        setFalhou(true);
        void recarregar();
        return;
      }
      await recarregar();
      setRearranjadas(null);
    },
    [recarregar],
  );

  const soltar = useCallback(
    (itemId: number, lugar: LugarNoQuadro) => {
      const rearranjo = rearranjoDaSolta(atuais.current, itemId, lugar);
      if (rearranjo === null) {
        return;
      }
      setRearranjadas(rearranjo.colunas);
      setFalhou(false);
      void enviar(rearranjo.pedido);
    },
    [enviar],
  );

  return {
    colunas: rearranjadas ?? colunas,
    esperando: rearranjadas !== null,
    falhou,
    soltar,
  };
}
