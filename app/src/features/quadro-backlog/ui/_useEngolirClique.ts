import { useEffect, useRef } from "react";

/**
 * Engole o `click` que o navegador manda ao soltar um arraste (no ancestral
 * comum de onde o ponteiro desceu e subiu: o próprio cartão, se ele foi solto
 * sobre si, e aí abriria os detalhes). Na captura da janela, antes de o React
 * o ver, e por um `ref`, nunca por `setTimeout` (com o relógio parado, o
 * timer não andaria e o próximo clique de verdade seria engolido). O próximo
 * `pointerdown` desarma, para o caso de o `click` não vir; o clique do
 * teclado (`detail` 0) passa. É o `useEngolirClique` de `mover-tarefa`.
 */
export function useEngolirClique(): { current: boolean } {
  const engolir = useRef(false);
  useEffect(() => {
    const aoClicar = (evento: MouseEvent): void => {
      if (engolir.current && evento.detail > 0) {
        engolir.current = false;
        evento.stopPropagation();
        evento.preventDefault();
      }
    };
    const aoPressionar = (): void => {
      engolir.current = false;
    };
    window.addEventListener("click", aoClicar, true);
    window.addEventListener("pointerdown", aoPressionar, true);
    return () => {
      window.removeEventListener("click", aoClicar, true);
      window.removeEventListener("pointerdown", aoPressionar, true);
    };
  }, []);
  return engolir;
}
