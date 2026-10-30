import {
  useCallback,
  useMemo,
  useState,
  type PointerEvent as EventoPonteiro,
  type RefObject,
} from "react";

import type { ItemBacklog } from "@/entities/backlog";

import type { LugarNoQuadro } from "../model";
import { LojaDoFantasma } from "./_LojaDoFantasma";
import { acompanharPressao } from "./_pressaoDoCartao";
import { useEngolirClique } from "./_useEngolirClique";

/** O que as listas recebem do arraste. */
export type EncaixeDoCartao = {
  /** O `pointerdown` de um cartão do quadro. */
  aoPressionar: (item: ItemBacklog, evento: EventoPonteiro<HTMLElement>) => void;
  /** O item sendo arrastado (o original esmaece), ou `null`. */
  arrastado: number | null;
  /** Onde a linha do ponto de inserção está, ou `null`. */
  lugar: LugarNoQuadro | null;
};

type Arraste = { encaixe: EncaixeDoCartao; loja: LojaDoFantasma };

/**
 * O arraste dos cartões com o mouse (fase 50), por Pointer Events, sem
 * biblioteca: o botão principal do mouse num cartão do quadro é acompanhado
 * por `acompanharPressao`, e soltar numa lista chama `aoSoltar` com o lugar.
 * Só o mouse (`pointerType` "mouse"): o toque é da fase 51, e quem separa o
 * computador do celular é o ponteiro, e não a largura. O `pointerdown` não é
 * cancelado (`preventDefault`): o clique sem passar do limiar chega ao
 * cartão. Com `bloqueado` (um reordenar ainda esperando a API), um novo
 * arraste não começa.
 */
export function useArrasteCartao(
  quadro: RefObject<HTMLElement | null>,
  aoSoltar: (itemId: number, lugar: LugarNoQuadro) => void,
  bloqueado: boolean,
): Arraste {
  const [loja] = useState(() => new LojaDoFantasma());
  const [arrastado, setArrastado] = useState<number | null>(null);
  const [lugar, setLugar] = useState<LugarNoQuadro | null>(null);
  const engolirClique = useEngolirClique();

  const aoPressionar = useCallback<EncaixeDoCartao["aoPressionar"]>(
    (item, evento) => {
      const elemento = quadro.current;
      if (
        evento.pointerType !== "mouse" ||
        evento.button !== 0 ||
        bloqueado ||
        elemento === null
      ) {
        return;
      }
      acompanharPressao(
        {
          quadro: elemento,
          loja,
          marcar: setArrastado,
          mirar: setLugar,
          aoSoltar,
          engolirClique,
        },
        item,
        evento,
      );
    },
    [quadro, loja, aoSoltar, bloqueado, engolirClique],
  );

  const encaixe = useMemo<EncaixeDoCartao>(
    () => ({ aoPressionar, arrastado, lugar }),
    [aoPressionar, arrastado, lugar],
  );
  return { encaixe, loja };
}
