import type { MouseEvent } from "react";

/**
 * O clique caiu num lugar livre do elemento que o escuta: nele mesmo ou num
 * filho que não é botão (uma tarefa, o "+N mais"). O que vem de um portal (um
 * popover aberto a partir do elemento) também não conta: o evento do React
 * sobe pela árvore de componentes, mas o alvo não está dentro do elemento.
 */
export function cliqueNoEspacoLivre(evento: MouseEvent<HTMLElement>): boolean {
  const alvo = evento.target;
  return (
    alvo instanceof Element &&
    evento.currentTarget.contains(alvo) &&
    alvo.closest("button") === null
  );
}
