import { useSyncExternalStore } from "react";

import { LARGURA_LAYOUT_LARGO_PX } from "@/shared/config/constantes";

/**
 * A mesma largura do variante `largo:` do CSS (`--breakpoint-largo`, no
 * `index.css`): de `LARGURA_LAYOUT_LARGO_PX` em diante, o layout largo.
 */
const CONSULTA_DO_LARGO = `(min-width: ${String(LARGURA_LAYOUT_LARGO_PX)}px)`;

function assinarLargura(ouvinte: () => void): () => void {
  const consulta = window.matchMedia(CONSULTA_DO_LARGO);
  consulta.addEventListener("change", ouvinte);
  return () => {
    consulta.removeEventListener("change", ouvinte);
  };
}

function lerCompacto(): boolean {
  return !window.matchMedia(CONSULTA_DO_LARGO).matches;
}

/**
 * Se a janela está no layout compacto (abaixo de `LARGURA_LAYOUT_LARGO_PX`,
 * o celular ou uma janela estreita no PC), para o que é comportamento: a
 * gaveta como folha, o título curto. Muda sozinho ao redimensionar ou girar
 * o aparelho. A arrumação que é só CSS usa os variantes `largo:` e
 * `max-largo:`, que olham a mesma largura.
 */
export function useLayoutCompacto(): boolean {
  return useSyncExternalStore(assinarLargura, lerCompacto);
}
