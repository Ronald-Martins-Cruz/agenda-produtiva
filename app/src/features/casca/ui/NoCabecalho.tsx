import { useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { ContextoEspacos } from "./_contextoEspacos";

/**
 * Desenha `children` no cabeçalho da casca, entre o nome "Agenda" e o menu do
 * usuário: são os controles da tela aberta. O espaço é uma linha `flex` que
 * ocupa a largura livre (um `<div className="flex-1" />` empurra o resto para
 * a direita). No DOM, o conteúdo fica no cabeçalho; na árvore do React, fica
 * onde a tela o declarou, e por isso os provedores dela valem.
 */
export function NoCabecalho({ children }: { children: ReactNode }) {
  const { cabecalho } = useContext(ContextoEspacos);
  return cabecalho === null ? null : createPortal(children, cabecalho);
}
