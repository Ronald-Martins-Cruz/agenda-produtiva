import { useEffect, type RefObject } from "react";

/**
 * Chama `aoClicarFora` quando o ponteiro aperta fora de `ref` (o mouse ou o
 * dedo, em qualquer lugar da página), enquanto o componente estiver montado.
 * O aperto que montou o componente já passou quando o efeito começa a ouvir.
 */
export function useCliqueFora(
  ref: RefObject<HTMLElement | null>,
  aoClicarFora: () => void,
): void {
  useEffect(() => {
    const aoApertar = (evento: PointerEvent): void => {
      const alvo = evento.target;
      if (alvo instanceof Node && ref.current?.contains(alvo) === true) {
        return;
      }
      aoClicarFora();
    };
    document.addEventListener("pointerdown", aoApertar);
    return () => {
      document.removeEventListener("pointerdown", aoApertar);
    };
  }, [ref, aoClicarFora]);
}
