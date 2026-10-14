import { createContext } from "react";

/**
 * Os elementos da casca onde a tela aberta desenha o que é dela: os controles
 * do cabeçalho (`NoCabecalho`) e o que vai na gaveta, abaixo das telas
 * (`NaGaveta`). `null` até a casca montar.
 */
export type EspacosDaCasca = {
  cabecalho: HTMLElement | null;
  gaveta: HTMLElement | null;
};

export const ContextoEspacos = createContext<EspacosDaCasca>({
  cabecalho: null,
  gaveta: null,
});
