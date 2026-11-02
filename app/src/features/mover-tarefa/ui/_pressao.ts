import type { PointerEvent as EventoPonteiro } from "react";

import type { Ocorrencia } from "@/entities/ocorrencia";
import type { InicioTarefa } from "@/entities/tarefa";
import { LIMIAR_ARRASTE_PX, TOQUE_LONGO_MS } from "@/shared/config/constantes";

import { alturaNaColuna, destinoDoArraste } from "../model";
import { alvoSob, type AlvoNaTela } from "./_alvoSob";
import type { Fantasma, LojaFantasma } from "./_LojaFantasma";
import { RolagemAutomatica } from "./_rolagemAutomatica";
import { ehToque } from "./_usePressionarSemArrastar";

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

/** O bit do botão principal em `PointerEvent.buttons` (o dedo encostado também o tem). */
const BOTAO_PRINCIPAL = 1;

export type AoSoltar = (ocorrencia: Ocorrencia, destino: InicioTarefa) => void;

/** O que uma pressão usa do arraste: o fantasma, a soltura, a tarefa esmaecida e o clique engolido. */
export type ContextoDaPressao = {
  loja: LojaFantasma;
  aoSoltar: AoSoltar;
  /** A chave da tarefa arrastada (o original fica esmaecido), ou `null`. */
  marcar: (chave: string | null) => void;
  engolirClique: { current: boolean };
  /**
   * Se há uma pressão de dedo viva (armada ou arrastando): um dedo de cada
   * vez, e o segundo dedo não começa outra.
   */
  dedoPressionando: { current: boolean };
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
 * (vinda da faixa, a que ela guardou, ou `DURACAO_PADRAO_MINUTOS` na sem
 * duração, o que a API grava); fora dela, a da tarefa pega.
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
 * Com o dedo (`soDele`), só os eventos do ponteiro `pointerId` chegam a
 * `tratar`: o segundo dedo não move, solta nem cancela a pressão do
 * primeiro. Com o mouse, que é um só, todos chegam.
 */
function soDoPonteiro(
  soDele: boolean,
  pointerId: number,
  tratar: (evento: PointerEvent) => void,
): (evento: PointerEvent) => void {
  return (evento) => {
    if (!soDele || evento.pointerId === pointerId) {
      tratar(evento);
    }
  };
}

/** O `touchmove` do dedo que arrasta: o navegador não rola a página com ele. */
function impedirRolagem(evento: TouchEvent): void {
  evento.preventDefault();
}

/**
 * Uma pressão numa tarefa que se arrasta, do `pointerdown` ao fim (handoff
 * 01, seção A, e fase 44). Escuta a janela até soltar ou cancelar:
 * - **o mouse** começa o arraste quando o ponteiro anda `LIMIAR_ARRASTE_PX`;
 *   antes disso, soltar é um clique;
 * - **o dedo** (`ehToque`) começa quando fica parado `TOQUE_LONGO_MS` (um
 *   temporizador do relógio da página). Se ele andar o limiar antes, ou vier
 *   `pointercancel` (o navegador começou a rolar) ou `pointerup`, nada
 *   acontece: o toque simples segue para o `click`, e o dedo que anda rola a
 *   grade.
 *
 * Começado, o fantasma aparece sob o ponteiro (`loja`) e `aoComecar` roda;
 * com o dedo, um `touchmove` não passivo impede a página de rolar até o fim.
 * Perto da borda de cima ou de baixo da grade, ela rola sozinha
 * (`RolagemAutomatica`, com o mouse e com o dedo), e cada rolagem refaz o
 * fantasma e a hora mostrada. `pointerup` mede o alvo sob o ponteiro e chama
 * `aoSoltar` com o destino; Esc e `pointercancel` cancelam. Se o `pointerup`
 * se perder (Alt+Tab, uma notificação do sistema), a janela perder o foco
 * (`blur`) ou o ponteiro andar sem o botão principal também cancelam. O fim de
 * um arraste começado arma o `engolirClique`.
 *
 * Com o dedo, a pressão é de um dedo só: os eventos de outro dedo (outro
 * `pointerId`) não a movem, soltam nem cancelam, e, enquanto ela está viva,
 * outro dedo numa tarefa não começa outra pressão.
 */
export function acompanharPressao(
  contexto: ContextoDaPressao,
  ocorrencia: Ocorrencia,
  evento: EventoPonteiro<HTMLElement>,
  aoComecar?: () => void,
): void {
  const toque = ehToque(evento);
  // Um dedo de cada vez (a guarda de entrada é do `useArraste`).
  contexto.dedoPressionando.current ||= toque;
  const pega = pegaDe(ocorrencia, evento);
  let ativo = false;
  let ponteiro = { x: pega.x0, y: pega.y0 };
  // Desliga todos os ouvintes da janela de uma vez.
  const ouvintes = new AbortController();
  const { signal } = ouvintes;
  const rolagem = new RolagemAutomatica();

  const desenhar = (): void => {
    contexto.loja.definir(fantasmaEm(pega, ponteiro.x, ponteiro.y));
  };
  /** O ponteiro andou (ou o arraste começou): o fantasma e a rolagem automática o seguem. */
  const seguir = (): void => {
    desenhar();
    rolagem.seguir(ponteiro.x, ponteiro.y);
  };
  const comecar = (): void => {
    ativo = true;
    aoComecar?.();
    contexto.marcar(ocorrencia.chave);
    if (toque) {
      // Enquanto o fantasma anda, a página não rola com o dedo. Posto agora,
      // depois do pouso, ainda vale para este dedo (item 0 da fase 44).
      window.addEventListener("touchmove", impedirRolagem, { passive: false, signal });
    }
    // Uma rolagem (a roda, a automática) refaz o fantasma e a hora mostrada.
    window.addEventListener("scroll", desenhar, { capture: true, signal });
    seguir();
  };
  const temporizador = toque ? window.setTimeout(comecar, TOQUE_LONGO_MS) : undefined;
  const encerrar = (): void => {
    window.clearTimeout(temporizador);
    ouvintes.abort();
    rolagem.parar();
    contexto.dedoPressionando.current &&= !toque;
    contexto.loja.definir(null);
    contexto.marcar(null);
    if (ativo) {
      contexto.engolirClique.current = true;
    }
  };
  const mover = (ev: PointerEvent): void => {
    if ((ev.buttons & BOTAO_PRINCIPAL) === 0) {
      encerrar();
      return;
    }
    ponteiro = { x: ev.clientX, y: ev.clientY };
    if (ativo) {
      seguir();
    } else if (Math.hypot(ponteiro.x - pega.x0, ponteiro.y - pega.y0) >= LIMIAR_ARRASTE_PX) {
      // O dedo que anda antes do toque longo não arrasta: desarma.
      if (toque) {
        encerrar();
      } else {
        comecar();
      }
    }
  };
  function soltar(ev: PointerEvent): void {
    encerrar();
    const destino = ativo ? destinoSob(pega, ev.clientX, ev.clientY) : null;
    if (destino !== null) {
      contexto.aoSoltar(ocorrencia, destino);
    }
  }
  function teclar(ev: KeyboardEvent): void {
    if (ativo && ev.key === "Escape") {
      encerrar();
    }
  }
  const { pointerId } = evento;
  window.addEventListener("pointermove", soDoPonteiro(toque, pointerId, mover), { signal });
  window.addEventListener("pointerup", soDoPonteiro(toque, pointerId, soltar), { signal });
  window.addEventListener("pointercancel", soDoPonteiro(toque, pointerId, encerrar), { signal });
  window.addEventListener("keydown", teclar, { signal });
  window.addEventListener("blur", encerrar, { signal });
}
