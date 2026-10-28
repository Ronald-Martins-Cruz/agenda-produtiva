import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as EventoPonteiro,
} from "react";

import type { Ocorrencia } from "@/entities/ocorrencia";

import type { LojaFantasma } from "./_LojaFantasma";
import { acompanharPressao, type AoSoltar } from "./_pressao";
import { ehToque, usePressionarSemArrastar } from "./_usePressionarSemArrastar";

export type ControleArraste = {
  /**
   * O `pointerdown` numa tarefa (`acompanharPressao`). Com o mouse, o arraste
   * só começa depois de o ponteiro andar `LIMIAR_ARRASTE_PX`; antes disso,
   * soltar é um clique. Com o dedo, começa no toque longo
   * (`TOQUE_LONGO_MS` parado). `aoComecar` roda quando ele começa (o popover
   * do bloco agrupado se fecha).
   */
  pressionar: (
    ocorrencia: Ocorrencia,
    evento: EventoPonteiro<HTMLElement>,
    aoComecar?: () => void,
  ) => void;
  /**
   * O `pointerdown` numa tarefa que não se arrasta (a manhã da que atravessa
   * a meia-noite): não começa arraste, mas engole o clique se o ponteiro
   * andar o limiar antes de soltar (`usePressionarSemArrastar`).
   */
  pressionarSemArrastar: (evento: EventoPonteiro<HTMLElement>) => void;
  /** A chave da ocorrência sendo arrastada (o original fica esmaecido), ou `null`. */
  arrastada: string | null;
};

/**
 * Engole o `click` que o navegador manda depois de um arraste (no ancestral
 * comum de onde o ponteiro desceu e subiu: a tarefa, que abriria os
 * detalhes, ou a coluna, que abriria a criação). Por um `ref`, nunca por
 * `setTimeout`: com o relógio parado, o timer não andaria e o próximo clique
 * de verdade seria engolido. O próximo `pointerdown` desarma, para o caso de
 * o `click` não vir; o clique do teclado (`detail` 0) passa.
 */
function useEngolirClique(): { current: boolean } {
  const engolir = useRef(false);
  useEffect(() => {
    const aoClicar = (evento: MouseEvent): void => {
      if (engolir.current && evento.detail > 0) {
        engolir.current = false;
        evento.stopPropagation();
        evento.preventDefault();
      }
    };
    const aoPressionar = (): void => {
      engolir.current = false;
    };
    window.addEventListener("click", aoClicar, true);
    window.addEventListener("pointerdown", aoPressionar, true);
    return () => {
      window.removeEventListener("click", aoClicar, true);
      window.removeEventListener("pointerdown", aoPressionar, true);
    };
  }, []);
  return engolir;
}

/**
 * O arraste por Pointer Events, sem biblioteca (handoff 01, seção A): cada
 * `pointerdown` numa tarefa é acompanhado por `acompanharPressao`, com o
 * mouse ou com o dedo (o toque longo, fase 44). Com `bloqueado` (um movimento
 * ainda esperando), um novo arraste não começa.
 */
export function useArraste(
  loja: LojaFantasma,
  aoSoltar: AoSoltar,
  bloqueado: boolean,
): ControleArraste {
  const [arrastada, setArrastada] = useState<string | null>(null);
  const engolirClique = useEngolirClique();
  const dedoPressionando = useRef(false);

  const pressionar = useCallback<ControleArraste["pressionar"]>(
    (ocorrencia, evento, aoComecar) => {
      // Com uma pressão de dedo viva, o segundo dedo não começa outra.
      if (evento.button !== 0 || bloqueado || (ehToque(evento) && dedoPressionando.current)) {
        return;
      }
      acompanharPressao(
        { loja, aoSoltar, marcar: setArrastada, engolirClique, dedoPressionando },
        ocorrencia,
        evento,
        aoComecar,
      );
    },
    [loja, aoSoltar, bloqueado, engolirClique],
  );
  const pressionarSemArrastar = usePressionarSemArrastar(engolirClique);

  return { pressionar, pressionarSemArrastar, arrastada };
}
