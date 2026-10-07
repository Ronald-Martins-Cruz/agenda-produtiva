import { useMemo } from "react";

import { PopoverAnchor } from "@/shared/shadcn/popover";

type PropsAncoraFixa = {
  /** O retângulo, na tela, onde o popover se ancora. */
  retangulo: DOMRect;
};

/**
 * Âncora de popover num retângulo fixo da tela (um `virtualRef` do Radix),
 * em vez de num elemento: o popover não pula se o elemento clicado sumir ou
 * mudar enquanto ele está aberto (a grade recarrega, o "+N mais" fecha).
 * Vai dentro do `Popover`, no lugar do `PopoverTrigger`.
 */
export function AncoraFixa({ retangulo }: PropsAncoraFixa) {
  const medida = useMemo(
    () => ({ current: { getBoundingClientRect: () => retangulo } }),
    [retangulo],
  );
  return <PopoverAnchor virtualRef={medida} />;
}
