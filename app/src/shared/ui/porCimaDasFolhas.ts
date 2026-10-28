import { useLayoutEffect, type CSSProperties, type RefObject } from "react";

/**
 * O que fica por cima das folhas do compacto (o aviso de desfazer, fixo na
 * base da tela) e como as folhas (`PopoverOuFolha`) convivem com ele: a
 * folha aberta reserva na base o espaço que ele ocupa, para nada dela ficar
 * embaixo, e o toque nele não a fecha.
 */

/** A variável CSS, no `<html>`, com o espaço que o aviso ocupa na base da tela. */
const ESPACO_NA_BASE = "--espaco-por-cima-das-folhas";
/** O vão entre o fim do conteúdo da folha e o topo do aviso. */
const RESPIRO_PX = 8;
/** A marca do elemento que fica por cima das folhas. */
const ATRIBUTO = "data-por-cima-das-folhas";

/** O `style` da folha: o espaço livre na base, 0 sem nada por cima dela. */
export const ESTILO_DA_FOLHA: CSSProperties = {
  paddingBottom: `var(${ESPACO_NA_BASE}, 0px)`,
};

/**
 * Marca o elemento (fixo na base da tela) como por cima das folhas e
 * publica, enquanto ele está na tela, o espaço que ele ocupa na base: da
 * borda de baixo da janela ao topo dele, mais um respiro. A altura é a real,
 * medida de novo quando ele ou a janela mudam de tamanho (o texto de uma
 * falha pode quebrar a linha). Ao sair, o espaço volta a 0.
 */
export function usePorCimaDasFolhas(ref: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const elemento = ref.current;
    if (elemento === null) {
      return;
    }
    elemento.setAttribute(ATRIBUTO, "");
    const raiz = document.documentElement;
    const publicar = (): void => {
      const topo = elemento.getBoundingClientRect().top;
      const espaco = Math.max(0, window.innerHeight - topo + RESPIRO_PX);
      raiz.style.setProperty(ESPACO_NA_BASE, `${String(espaco)}px`);
    };
    publicar();
    const observador = new ResizeObserver(publicar);
    observador.observe(elemento);
    window.addEventListener("resize", publicar);
    return () => {
      observador.disconnect();
      window.removeEventListener("resize", publicar);
      raiz.style.removeProperty(ESPACO_NA_BASE);
    };
  }, [ref]);
}

/** O toque ou o foco caiu num elemento que fica por cima das folhas. */
export function porCimaDasFolhas(alvo: EventTarget | null): boolean {
  return alvo instanceof Element && alvo.closest(`[${ATRIBUTO}]`) !== null;
}
