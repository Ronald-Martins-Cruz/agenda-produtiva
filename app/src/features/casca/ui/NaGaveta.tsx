import { useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { ContextoEspacos } from "./_contextoEspacos";

/**
 * Desenha `children` na gaveta de navegação, abaixo dos links das telas (na
 * Agenda, o painel Produtividade). No largo, com a gaveta recolhida, o
 * conteúdo fica oculto, mas montado; no compacto, a folha fechada sai do
 * DOM, e o conteúdo só monta quando ela abre. Como o `NoCabecalho`, os
 * provedores de quem o usa valem.
 */
export function NaGaveta({ children }: { children: ReactNode }) {
  const { gaveta } = useContext(ContextoEspacos);
  return gaveta === null ? null : createPortal(children, gaveta);
}
