import { useCallback, type PointerEvent as EventoPonteiro } from "react";

import { LIMIAR_ARRASTE_PX } from "@/shared/config/constantes";

/**
 * O dedo (`pointerType` "touch"; fases 41 e 44): o ponto único da pergunta
 * dentro desta feature (a grade pergunta direto na linha da janela do grupo,
 * porque uma feature não importa a outra). Numa tarefa que se arrasta, o arraste do dedo começa no toque longo
 * (`acompanharPressao`); nas que não se arrastam, o toque não arma a vigia.
 * Nos dois casos o dedo que anda antes rola a grade (o navegador rola e manda
 * `pointercancel`), e o toque simples segue para o `click`, que abre os
 * detalhes, como o clique.
 */
export function ehToque(evento: EventoPonteiro<HTMLElement>): boolean {
  return evento.pointerType === "touch";
}

/**
 * O `pointerdown` numa tarefa que não se arrasta (a manhã da que atravessa a
 * meia-noite, design §5.8). Nada anda e nenhum fantasma aparece, mas, se o
 * ponteiro passar de `LIMIAR_ARRASTE_PX` antes de soltar, o `click` que o
 * navegador manda depois é engolido (`engolir`), como no fim de um arraste:
 * soltar num vazio da coluna não abre a criação, e soltar de volta na tarefa
 * não abre os detalhes. Sem andar o limiar, o clique passa e abre os
 * detalhes. Perder o `pointerup` (`pointercancel`, a janela sem foco) só
 * desliga a vigia. O toque não arma a vigia (`ehToque`).
 */
function vigiarSemArrastar(
  evento: EventoPonteiro<HTMLElement>,
  engolir: { current: boolean },
): void {
  if (evento.button !== 0 || ehToque(evento)) {
    return;
  }
  const x0 = evento.clientX;
  const y0 = evento.clientY;
  let andou = false;
  const ouvintes = new AbortController();
  const { signal } = ouvintes;
  const parar = (): void => {
    ouvintes.abort();
  };
  window.addEventListener(
    "pointermove",
    (ev) => {
      if (Math.hypot(ev.clientX - x0, ev.clientY - y0) >= LIMIAR_ARRASTE_PX) {
        andou = true;
      }
    },
    { signal },
  );
  window.addEventListener(
    "pointerup",
    () => {
      parar();
      if (andou) {
        engolir.current = true;
      }
    },
    { signal },
  );
  window.addEventListener("pointercancel", parar, { signal });
  window.addEventListener("blur", parar, { signal });
}

/**
 * O `pointerdown` das tarefas que não se arrastam (`vigiarSemArrastar`), com
 * o mesmo `engolir` do arraste: o próximo `pointerdown` o desarma.
 */
export function usePressionarSemArrastar(engolir: {
  current: boolean;
}): (evento: EventoPonteiro<HTMLElement>) => void {
  return useCallback(
    (evento: EventoPonteiro<HTMLElement>) => {
      vigiarSemArrastar(evento, engolir);
    },
    [engolir],
  );
}
