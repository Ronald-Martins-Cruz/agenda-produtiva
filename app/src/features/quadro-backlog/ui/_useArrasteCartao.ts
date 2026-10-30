import {
  useCallback,
  useMemo,
  useRef,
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
 * O ponteiro que arrasta um cartão: o botão principal do mouse ou o dedo
 * (fase 51). A caneta e os outros botões do mouse, não.
 */
function arrasta(evento: EventoPonteiro<HTMLElement>): boolean {
  return (
    evento.button === 0 &&
    (evento.pointerType === "mouse" || evento.pointerType === "touch")
  );
}

/**
 * O arraste dos cartões (fases 50 e 51), por Pointer Events, sem biblioteca:
 * o botão principal do mouse ou o dedo num cartão do quadro é acompanhado
 * por `acompanharPressao`, e soltar numa lista chama `aoSoltar` com o lugar.
 * O mouse começa a arrastar andando o limiar; o dedo, pelo toque longo. Quem
 * separa os dois é o ponteiro, e não a largura. O `pointerdown` não é
 * cancelado (`preventDefault`): o clique (ou o toque simples) sem arraste
 * chega ao cartão. Com `bloqueado` (um reordenar ainda esperando a API), um
 * novo arraste não começa. Um dedo de cada vez: enquanto um dedo pressiona
 * (armado ou arrastando), outro dedo num cartão não começa nada.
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
  // Um dedo de cada vez: com uma pressão de dedo viva, outro dedo não começa outra.
  const dedoPressionando = useRef(false);

  const aoPressionar = useCallback<EncaixeDoCartao["aoPressionar"]>(
    (item, evento) => {
      const elemento = quadro.current;
      const outroDedo = evento.pointerType === "touch" && dedoPressionando.current;
      if (!arrasta(evento) || outroDedo || bloqueado || elemento === null) {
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
          dedoPressionando,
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
