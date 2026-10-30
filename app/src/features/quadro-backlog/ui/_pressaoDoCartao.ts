import type { PointerEvent as EventoPonteiro } from "react";

import type { ItemBacklog } from "@/entities/backlog";
import { LIMIAR_ARRASTE_PX, TOQUE_LONGO_MS } from "@/shared/config/constantes";

import type { LugarNoQuadro } from "../model";
import { alvoNoQuadro, mesmoLugar } from "./_alvoNoQuadro";
import type { LojaDoFantasma } from "./_LojaDoFantasma";
import { RolagemDoQuadro } from "./_rolagemDoQuadro";

/** O bit do botão principal em `PointerEvent.buttons` (o dedo encostado também o tem). */
const BOTAO_PRINCIPAL = 1;

/**
 * Enquanto um cartão anda, o cursor é o de arrastar em toda a página,
 * também sobre os botões e os campos (que têm cursor próprio).
 */
const CLASSES_DA_PAGINA_NO_ARRASTE = ["cursor-grabbing", "**:cursor-grabbing"];

/** O `touchmove` do dedo que arrasta: o navegador não rola a página com ele. */
function impedirRolagem(evento: TouchEvent): void {
  evento.preventDefault();
}

/** O cartão pressionado: onde o ponteiro desceu, em que ponto do cartão e a largura dele. */
type Pega = { x0: number; y0: number; x: number; y: number; largura: number };

function pegaDe(evento: EventoPonteiro<HTMLElement>): Pega {
  const caixa = evento.currentTarget.getBoundingClientRect();
  return {
    x0: evento.clientX,
    y0: evento.clientY,
    x: evento.clientX - caixa.left,
    y: evento.clientY - caixa.top,
    largura: caixa.width,
  };
}

/** O que a pressão faz com cada evento da janela. */
type OuvintesDaJanela = {
  mover: (evento: PointerEvent) => void;
  soltar: (evento: PointerEvent) => void;
  cancelar: () => void;
  teclar: (evento: KeyboardEvent) => void;
};

/**
 * Com o dedo (`soDele`), só os eventos do ponteiro `pointerId` chegam a
 * `tratar`: o segundo dedo não move, solta nem cancela a pressão do
 * primeiro. Com o mouse, que é um só, todos chegam (o molde é o de
 * `mover-tarefa`, fase 44).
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

/**
 * Escuta a janela até o `signal` abortar: o ponteiro andar, subir ou ser
 * cancelado, uma tecla e a janela perder o foco (que cancela). Com o dedo
 * (`toque`), os eventos de ponteiro são só os do `pointerId` dele.
 */
function escutarAJanela(
  signal: AbortSignal,
  ouvintes: OuvintesDaJanela,
  toque: boolean,
  pointerId: number,
): void {
  const filtrar = (tratar: (evento: PointerEvent) => void): ((evento: PointerEvent) => void) =>
    soDoPonteiro(toque, pointerId, tratar);
  window.addEventListener("pointermove", filtrar(ouvintes.mover), { signal });
  window.addEventListener("pointerup", filtrar(ouvintes.soltar), { signal });
  window.addEventListener("pointercancel", filtrar(ouvintes.cancelar), { signal });
  window.addEventListener("keydown", ouvintes.teclar, { signal });
  window.addEventListener("blur", ouvintes.cancelar, { signal });
}

/** O que uma pressão usa do quadro: onde medir, o fantasma, a tela e a soltura. */
export type ContextoDaPressao = {
  /** O `section` do quadro, onde ficam as listas. */
  quadro: HTMLElement;
  loja: LojaDoFantasma;
  /** O cartão arrastado (o original esmaece), ou `null`. */
  marcar: (itemId: number | null) => void;
  /** Onde a linha do ponto de inserção está, ou `null` (fora de uma lista). */
  mirar: (lugar: LugarNoQuadro | null) => void;
  aoSoltar: (itemId: number, lugar: LugarNoQuadro) => void;
  engolirClique: { current: boolean };
  /**
   * Se há uma pressão de dedo viva (armada ou arrastando): um dedo de cada
   * vez, e o segundo dedo num cartão não começa outra.
   */
  dedoPressionando: { current: boolean };
};

/** A tela sem arraste: sem fantasma, sem cartão esmaecido e sem a linha do ponto de inserção. */
function limparATela(contexto: ContextoDaPressao): void {
  contexto.loja.definir(null);
  contexto.marcar(null);
  contexto.mirar(null);
}

/**
 * Uma pressão num cartão do quadro, do `pointerdown` ao fim (o molde é o
 * `acompanharPressao` de `mover-tarefa`). Escuta a janela até soltar ou
 * cancelar. O começo do arraste depende do ponteiro:
 * - **o mouse** começa quando anda `LIMIAR_ARRASTE_PX`; antes disso, soltar é
 *   um clique, que chega ao cartão;
 * - **o dedo** (fase 51) começa quando fica parado `TOQUE_LONGO_MS` (um
 *   temporizador do relógio da página). Se ele andar o limiar antes, ou vier
 *   `pointercancel` (o navegador começou a rolar) ou `pointerup`, nada
 *   acontece: o toque simples segue para o `click`, e o dedo que anda rola a
 *   lista ou o quadro. Começado, um `touchmove` não passivo impede a página
 *   de rolar com o dedo até o fim.
 *
 * Começado, o fantasma segue o ponteiro, preso pelo ponto da pega, a linha
 * marca onde o cartão entraria, e uma rolagem refaz a linha. Perto da borda
 * esquerda ou direita do quadro, ele rola sozinho para o lado, e perto da de
 * cima ou de baixo da lista sob o ponteiro, ela rola (`RolagemDoQuadro`, com
 * o mouse e com o dedo). A roda vertical comum rola a lista sob o ponteiro
 * (se ela transborda), e não o quadro, que só anda com Shift+roda, com a roda
 * (ou o trackpad) na horizontal ou pela borda; o app não trata `wheel`.
 * `pointerup` mede o lugar sob o ponteiro e chama `aoSoltar`; fora de uma
 * lista, nada. Esc, `pointercancel`, a janela perder o foco (`blur`) e o
 * ponteiro andar sem o botão principal (o `pointerup` perdido) cancelam. O
 * fim de um arraste começado arma o `engolirClique`, também no dedo: segurar
 * sem andar e soltar não abre os detalhes.
 *
 * Com o dedo, a pressão é de um dedo só: os eventos de outro dedo (outro
 * `pointerId`) não a movem, soltam nem cancelam, e, enquanto ela está viva,
 * outro dedo num cartão não começa outra pressão (`dedoPressionando`).
 */
export function acompanharPressao(
  contexto: ContextoDaPressao,
  item: ItemBacklog,
  evento: EventoPonteiro<HTMLElement>,
): void {
  const toque = evento.pointerType === "touch";
  // Um dedo de cada vez (a guarda de entrada é do `useArrasteCartao`).
  contexto.dedoPressionando.current ||= toque;
  const pega = pegaDe(evento);
  let ativo = false;
  let ponteiro = { x: pega.x0, y: pega.y0 };
  let lugar: LugarNoQuadro | null = null;
  // Desliga todos os ouvintes da janela de uma vez.
  const ouvintes = new AbortController();
  const { signal } = ouvintes;
  const rolagem = new RolagemDoQuadro(contexto.quadro, { x: pega.x0, y: pega.y0 });

  const mirar = (): void => {
    const novo = alvoNoQuadro(contexto.quadro, ponteiro.x, ponteiro.y);
    if (!mesmoLugar(novo, lugar)) {
      lugar = novo;
      contexto.mirar(novo);
    }
  };
  const seguir = (): void => {
    const { x, y, largura } = pega;
    contexto.loja.definir({ item, esquerda: ponteiro.x - x, topo: ponteiro.y - y, largura });
    mirar();
    rolagem.seguir(ponteiro.x, ponteiro.y);
  };
  const comecar = (): void => {
    ativo = true;
    contexto.marcar(item.id);
    document.body.classList.add(...CLASSES_DA_PAGINA_NO_ARRASTE);
    rolagem.comecar();
    if (toque) {
      // Posto agora, depois do pouso, ainda vale para este dedo (fase 44).
      window.addEventListener("touchmove", impedirRolagem, { passive: false, signal });
    }
    window.addEventListener("scroll", mirar, { capture: true, signal });
    seguir();
  };
  const temporizador = toque ? window.setTimeout(comecar, TOQUE_LONGO_MS) : undefined;
  const encerrar = (): void => {
    window.clearTimeout(temporizador);
    ouvintes.abort();
    rolagem.parar();
    contexto.dedoPressionando.current &&= !toque;
    document.body.classList.remove(...CLASSES_DA_PAGINA_NO_ARRASTE);
    limparATela(contexto);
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
      // O mouse começa; o dedo que anda antes do toque longo rola a lista ou o
      // quadro, e desarma.
      (toque ? encerrar : comecar)();
    }
  };
  const soltar = (ev: PointerEvent): void => {
    const final = ativo ? alvoNoQuadro(contexto.quadro, ev.clientX, ev.clientY) : null;
    encerrar();
    if (final !== null) {
      contexto.aoSoltar(item.id, final);
    }
  };
  const teclar = (ev: KeyboardEvent): void => {
    if (ativo && ev.key === "Escape") {
      encerrar();
    }
  };
  escutarAJanela(signal, { mover, soltar, cancelar: encerrar, teclar }, toque, evento.pointerId);
}
