import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as EventoPonteiro,
} from "react";

import type { Ocorrencia } from "@/entities/ocorrencia";
import type { InicioTarefa } from "@/entities/tarefa";
import { LIMIAR_ARRASTE_PX } from "@/shared/config/constantes";

import { alturaNaColuna, destinoDoArraste } from "../model";
import { alvoSob, type AlvoNaTela } from "./_alvoSob";
import type { Fantasma, LojaFantasma } from "./_LojaFantasma";
import { ehToque, usePressionarSemArrastar } from "./_usePressionarSemArrastar";

/** A tarefa pressionada: onde o ponteiro desceu e em que ponto dela. */
type Pega = {
  ocorrencia: Ocorrencia;
  x0: number;
  y0: number;
  /** A distância do ponteiro à borda esquerda e ao topo da tarefa. */
  pegaX: number;
  pegaY: number;
  largura: number;
  altura: number;
};

/** O bit do botão principal em `PointerEvent.buttons`. */
const BOTAO_PRINCIPAL = 1;

export type AoSoltar = (ocorrencia: Ocorrencia, destino: InicioTarefa) => void;

export type ControleArraste = {
  /**
   * O `pointerdown` numa tarefa. O arraste só começa depois de o ponteiro
   * andar `LIMIAR_ARRASTE_PX`; antes disso, soltar é um clique. `aoComecar`
   * roda quando ele começa (o popover do bloco agrupado se fecha). O toque
   * (`pointerType` "touch") não começa nada (`ehToque`).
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

function pegaDe(ocorrencia: Ocorrencia, evento: EventoPonteiro<HTMLElement>): Pega {
  const caixa = evento.currentTarget.getBoundingClientRect();
  return {
    ocorrencia,
    x0: evento.clientX,
    y0: evento.clientY,
    pegaX: evento.clientX - caixa.left,
    pegaY: evento.clientY - caixa.top,
    largura: caixa.width,
    altura: caixa.height,
  };
}

/** Para onde a tarefa iria solta sobre `sob` com o ponteiro na altura `y`. */
function destinoEm(pega: Pega, sob: AlvoNaTela, y: number): InicioTarefa {
  return destinoDoArraste(pega.ocorrencia, sob.alvo, {
    ponteiroY: y,
    pega: pega.pegaY,
    topoDoAlvo: sob.caixa.top,
    alturaDoAlvo: sob.caixa.height,
  });
}

/** Para onde a tarefa iria solta com o ponteiro em (x, y), ou `null` fora de um alvo. */
function destinoSob(pega: Pega, x: number, y: number): InicioTarefa | null {
  const sob = alvoSob(x, y);
  return sob === null ? null : destinoEm(pega, sob, y);
}

/**
 * A altura do bloco que anda: sobre uma coluna de horários, a da duração
 * (vinda da faixa, `DURACAO_PADRAO_MINUTOS`, o que a API grava); fora
 * dela, a da tarefa pega.
 */
function alturaSob(pega: Pega, sob: AlvoNaTela | null): number {
  return sob?.alvo.tipo === "grade"
    ? alturaNaColuna(pega.ocorrencia, sob.caixa.height)
    : pega.altura;
}

/**
 * O bloco que anda com o ponteiro em (x, y): preso pelo ponto da pega, com o
 * destino e a altura do que está sob ele.
 */
function fantasmaEm(pega: Pega, x: number, y: number): Fantasma {
  const sob = alvoSob(x, y);
  return {
    ocorrencia: pega.ocorrencia,
    destino: sob === null ? pega.ocorrencia : destinoEm(pega, sob, y),
    esquerda: x - pega.pegaX,
    topo: y - pega.pegaY,
    largura: pega.largura,
    altura: alturaSob(pega, sob),
  };
}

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
 * O arraste por Pointer Events, sem biblioteca (handoff 01, seção A). Depois
 * do `pointerdown`, escuta a janela: `pointermove` passa do limiar e move o
 * fantasma (`loja`); `pointerup` mede o alvo sob o ponteiro e chama
 * `aoSoltar` com o destino; Esc e `pointercancel` cancelam sem soltar; uma
 * rolagem refaz a hora mostrada no fantasma. Se o `pointerup` se perder
 * (Alt+Tab, uma notificação do sistema), o fantasma não fica preso: a janela
 * perder o foco (`blur`) ou o ponteiro andar sem o botão principal apertado
 * também cancelam, como o Esc. Com `bloqueado` (um movimento
 * ainda esperando), um novo arraste não começa.
 */
export function useArraste(
  loja: LojaFantasma,
  aoSoltar: AoSoltar,
  bloqueado: boolean,
): ControleArraste {
  const [arrastada, setArrastada] = useState<string | null>(null);
  const engolirClique = useEngolirClique();

  const pressionar = useCallback<ControleArraste["pressionar"]>(
    (ocorrencia, evento, aoComecar) => {
      if (evento.button !== 0 || ehToque(evento) || bloqueado) {
        return;
      }
      const pega = pegaDe(ocorrencia, evento);
      let ativo = false;
      let ponteiro = { x: pega.x0, y: pega.y0 };
      // Desliga todos os ouvintes da janela de uma vez.
      const ouvintes = new AbortController();

      const desenhar = (): void => {
        loja.definir(fantasmaEm(pega, ponteiro.x, ponteiro.y));
      };
      const mover = (ev: PointerEvent): void => {
        if ((ev.buttons & BOTAO_PRINCIPAL) === 0) {
          encerrar();
          return;
        }
        ponteiro = { x: ev.clientX, y: ev.clientY };
        if (!ativo) {
          if (Math.hypot(ponteiro.x - pega.x0, ponteiro.y - pega.y0) < LIMIAR_ARRASTE_PX) {
            return;
          }
          ativo = true;
          aoComecar?.();
          setArrastada(ocorrencia.chave);
        }
        desenhar();
      };
      const rolar = (): void => {
        if (ativo) {
          desenhar();
        }
      };
      const encerrar = (): void => {
        ouvintes.abort();
        loja.definir(null);
        setArrastada(null);
        if (ativo) {
          engolirClique.current = true;
        }
      };
      function soltar(ev: PointerEvent): void {
        encerrar();
        const destino = ativo ? destinoSob(pega, ev.clientX, ev.clientY) : null;
        if (destino !== null) {
          aoSoltar(ocorrencia, destino);
        }
      }
      function teclar(ev: KeyboardEvent): void {
        if (ativo && ev.key === "Escape") {
          encerrar();
        }
      }
      const { signal } = ouvintes;
      window.addEventListener("pointermove", mover, { signal });
      window.addEventListener("pointerup", soltar, { signal });
      window.addEventListener("pointercancel", encerrar, { signal });
      window.addEventListener("keydown", teclar, { signal });
      window.addEventListener("scroll", rolar, { capture: true, signal });
      window.addEventListener("blur", encerrar, { signal });
    },
    [loja, aoSoltar, bloqueado, engolirClique],
  );
  const pressionarSemArrastar = usePressionarSemArrastar(engolirClique);

  return { pressionar, pressionarSemArrastar, arrastada };
}
