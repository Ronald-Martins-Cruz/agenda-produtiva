import type { Locator, Page } from "@playwright/test";

import type { CorDaPaleta } from "./PaginaCategorias";

/** O fundo e o texto de um elemento, como cores computadas. */
export type Cores = { fundo: string; texto: string };

/**
 * Os canais (0 a 255) de uma cor computada: `rgb(r, g, b)`, `rgba(r, g, b,
 * a)` ou `color(srgb r g b)` (de 0 a 1), que é como o navegador computa um
 * `color-mix(in srgb, ...)`.
 */
function canais(corComputada: string): [number, number, number] {
  const rgb = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(
    corComputada,
  );
  if (rgb !== null) {
    return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  }
  const srgb = /color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/.exec(
    corComputada,
  );
  if (srgb !== null) {
    return [
      Number(srgb[1]) * 255,
      Number(srgb[2]) * 255,
      Number(srgb[3]) * 255,
    ];
  }
  throw new Error(`luminancia: cor fora do formato rgb(): ${corComputada}`);
}

/**
 * Luminância relativa (WCAG, de 0 = preto a 1 = branco) de uma cor
 * computada no formato `rgb(r, g, b)`, `rgba(r, g, b, a)` ou
 * `color(srgb r g b)`.
 */
export function luminancia(corComputada: string): number {
  const [r, g, b] = canais(corComputada).map((canal) => {
    const c = canal / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

/**
 * Contraste (WCAG, de 1 a 21) entre duas cores computadas no formato
 * `rgb(r, g, b)`. Não depende do tema: um texto esmaecido tem contraste menor
 * com o fundo no claro e no escuro.
 */
export function contraste(corA: string, corB: string): number {
  const [clara, escura] = [luminancia(corA), luminancia(corB)].sort(
    (a, b) => b - a,
  );
  return ((clara ?? 0) + 0.05) / ((escura ?? 0) + 0.05);
}

/**
 * A cor computada de um valor CSS de cor (`var(--background)`) no tema em
 * vigor, lida por uma sonda com esse fundo: sai no mesmo formato que
 * `coresDe` lê nos elementos.
 */
export async function lerCor(page: Page, valor: string): Promise<string> {
  return page.evaluate((fundo) => {
    const sonda = document.createElement("div");
    sonda.style.backgroundColor = fundo;
    document.body.appendChild(sonda);
    const lida = getComputedStyle(sonda).backgroundColor;
    sonda.remove();
    return lida;
  }, valor);
}

/**
 * Os dois tokens de uma cor da paleta (`--categoria-<cor>` e o
 * `-foreground`), computados no tema em vigor.
 */
export async function lerTokenDaCategoria(
  page: Page,
  cor: CorDaPaleta,
): Promise<Cores> {
  const [fundo, texto] = await Promise.all([
    lerCor(page, `var(--categoria-${cor})`),
    lerCor(page, `var(--categoria-${cor}-foreground)`),
  ]);
  return { fundo, texto };
}

/** O fundo (`background-color`) e o texto (`color`) computados de um elemento. */
export async function coresDe(elemento: Locator): Promise<Cores> {
  return elemento.evaluate((el) => {
    const estilo = getComputedStyle(el);
    return { fundo: estilo.backgroundColor, texto: estilo.color };
  });
}

/** A borda de um elemento: a cor computada e a largura, em px. */
export type Borda = { cor: string; largura: number };

/**
 * A borda computada de um elemento, quando os quatro lados têm a mesma cor e
 * a mesma largura; `null` quando diferem. Sem borda (`border-style: none`), a
 * largura é 0.
 */
export async function bordaDe(elemento: Locator): Promise<Borda | null> {
  return elemento.evaluate((el) => {
    const estilo = getComputedStyle(el);
    const lados = ["top", "right", "bottom", "left"].map((lado) => ({
      cor: estilo.getPropertyValue(`border-${lado}-color`),
      largura: Number.parseFloat(estilo.getPropertyValue(`border-${lado}-width`)),
    }));
    const [primeiro] = lados;
    if (primeiro === undefined) {
      return null;
    }
    const iguais = lados.every(
      (lado) => lado.cor === primeiro.cor && lado.largura === primeiro.largura,
    );
    return iguais ? primeiro : null;
  });
}

/**
 * O fundo que aparece atrás de um elemento: o dele, se ele tem um; senão, o
 * do ancestral mais próximo que tem (a grade, a célula, o popover). Um fundo
 * com alfa 0 (`rgba(0, 0, 0, 0)`) é vazio. Saia de cima do elemento com o
 * mouse antes, para o fundo do hover não entrar na conta.
 */
export async function fundoVisivel(elemento: Locator): Promise<string> {
  return elemento.evaluate((el) => {
    const vazio = /^rgba\(.*,\s*0\)$/;
    for (let no: Element | null = el; no !== null; no = no.parentElement) {
      const fundo = getComputedStyle(no).backgroundColor;
      if (!vazio.test(fundo) && fundo !== "transparent") {
        return fundo;
      }
    }
    return getComputedStyle(document.documentElement).backgroundColor;
  });
}
