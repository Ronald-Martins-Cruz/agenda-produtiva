import { useState } from "react";

import type { AgendaAberta } from "./_destinosDaGaveta";

/**
 * A agenda aberta agora (`atual`), ou a última que esteve aberta enquanto a
 * casca está montada: é o estado de navegação da aba, em memória, que os
 * links Agenda e Análise da gaveta usam nas outras telas. Recarregar a página
 * o esquece.
 */
export function useUltimaAgenda(
  atual: AgendaAberta | null,
): AgendaAberta | null {
  const [ultima, setUltima] = useState<AgendaAberta | null>(null);
  // Guardar o que veio do render anterior: o React desenha de novo na hora,
  // antes de mostrar, sem passar por um efeito.
  if (
    atual !== null &&
    (atual.visao !== ultima?.visao || atual.data !== ultima.data)
  ) {
    setUltima(atual);
  }
  return atual ?? ultima;
}
