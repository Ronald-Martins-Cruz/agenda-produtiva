import { cn } from "@/shared/lib/tailwind";

import type { LadoDaQueda } from "../model";

/**
 * Onde a linha fica: no vão antes ou depois do cartão (posta fora dele, no
 * meio dos 8 px entre dois cartões), ou no próprio lugar, na lista vazia.
 */
type LugarDaLinha = LadoDaQueda | "aqui";

const POSICAO: Record<LugarDaLinha, string> = {
  antes: "-top-[5px]",
  depois: "-bottom-[5px]",
  aqui: "top-0",
};

/**
 * A linha que marca, durante o arraste, onde o cartão vai entrar. Fica por
 * cima do vão entre os cartões, sem ocupar lugar: os cartões não andam
 * enquanto ela anda, e a lacuna sob o ponteiro não muda por causa dela.
 */
export function PontoDeQueda({ lugar }: { lugar: LugarDaLinha }) {
  return (
    <span
      aria-hidden
      data-testid="ponto-de-queda"
      className={cn(
        "pointer-events-none absolute inset-x-0 h-0.5 rounded-full bg-primary",
        POSICAO[lugar],
      )}
    />
  );
}
