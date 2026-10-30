import type { PointerEvent as EventoPonteiro } from "react";

import type { ItemBacklog } from "@/entities/backlog";
import { LIMIAR_ARRASTE_PX } from "@/shared/config/constantes";

import type { LugarNoQuadro } from "../model";
import { alvoNoQuadro, mesmoLugar } from "./_alvoNoQuadro";
import type { LojaDoFantasma } from "./_LojaDoFantasma";

/** O bit do botão principal em `PointerEvent.buttons`. */
const BOTAO_PRINCIPAL = 1;

/**
 * Enquanto um cartão anda, o cursor é o de arrastar em toda a página,
 * também sobre os botões e os campos (que têm cursor próprio).
 */
const CLASSES_DA_PAGINA_NO_ARRASTE = ["cursor-grabbing", "**:cursor-grabbing"];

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
};

/**
 * Uma pressão do mouse num cartão do quadro, do `pointerdown` ao fim (o molde
 * é o `acompanharPressao` de `mover-tarefa`). Escuta a janela até soltar ou
 * cancelar. O arraste só começa quando o ponteiro anda `LIMIAR_ARRASTE_PX`:
 * antes disso, soltar é um clique, que chega ao cartão. Começado, o fantasma
 * segue o ponteiro, preso pelo ponto da pega, a linha marca onde o cartão
 * entraria, e uma rolagem refaz a linha. A roda vertical comum rola a lista
 * sob o ponteiro (se ela transborda), e não o quadro, que só anda com
 * Shift+roda ou com a roda (ou o trackpad) na horizontal; o app não trata
 * `wheel`.
 * `pointerup` mede o lugar sob o ponteiro e chama `aoSoltar`; fora de uma
 * lista, nada. Esc, `pointercancel`, a janela perder o foco (`blur`) e o
 * ponteiro andar sem o botão principal (o `pointerup` perdido) cancelam. O
 * fim de um arraste começado arma o `engolirClique`.
 */
export function acompanharPressao(
  contexto: ContextoDaPressao,
  item: ItemBacklog,
  evento: EventoPonteiro<HTMLElement>,
): void {
  const caixa = evento.currentTarget.getBoundingClientRect();
  const x0 = evento.clientX;
  const y0 = evento.clientY;
  const pega = { x: x0 - caixa.left, y: y0 - caixa.top };
  let ativo = false;
  let ponteiro = { x: x0, y: y0 };
  let lugar: LugarNoQuadro | null = null;
  // Desliga todos os ouvintes da janela de uma vez.
  const ouvintes = new AbortController();
  const { signal } = ouvintes;

  const mirar = (): void => {
    const novo = alvoNoQuadro(contexto.quadro, ponteiro.x, ponteiro.y);
    if (!mesmoLugar(novo, lugar)) {
      lugar = novo;
      contexto.mirar(novo);
    }
  };
  const seguir = (): void => {
    contexto.loja.definir({
      item,
      esquerda: ponteiro.x - pega.x,
      topo: ponteiro.y - pega.y,
      largura: caixa.width,
    });
    mirar();
  };
  const comecar = (): void => {
    ativo = true;
    contexto.marcar(item.id);
    document.body.classList.add(...CLASSES_DA_PAGINA_NO_ARRASTE);
    window.addEventListener("scroll", mirar, { capture: true, signal });
    seguir();
  };
  const encerrar = (): void => {
    ouvintes.abort();
    document.body.classList.remove(...CLASSES_DA_PAGINA_NO_ARRASTE);
    contexto.loja.definir(null);
    contexto.marcar(null);
    contexto.mirar(null);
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
    } else if (Math.hypot(ponteiro.x - x0, ponteiro.y - y0) >= LIMIAR_ARRASTE_PX) {
      comecar();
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
  window.addEventListener("pointermove", mover, { signal });
  window.addEventListener("pointerup", soltar, { signal });
  window.addEventListener("pointercancel", encerrar, { signal });
  window.addEventListener("keydown", teclar, { signal });
  window.addEventListener("blur", encerrar, { signal });
}
