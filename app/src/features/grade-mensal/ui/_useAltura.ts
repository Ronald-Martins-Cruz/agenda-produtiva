import { useEffect, useState, type RefObject } from "react";

/**
 * A altura do conteúdo do elemento, em px, medida ao vivo por um
 * `ResizeObserver` (muda com a janela e com o número de semanas). `null`
 * antes da primeira medida.
 */
export function useAltura(
  referencia: RefObject<HTMLElement | null>,
): number | null {
  const [altura, setAltura] = useState<number | null>(null);

  useEffect(() => {
    const elemento = referencia.current;
    if (elemento === null) {
      return undefined;
    }
    const observador = new ResizeObserver(([entrada]) => {
      if (entrada !== undefined) {
        setAltura(entrada.contentRect.height);
      }
    });
    observador.observe(elemento);
    return () => {
      observador.disconnect();
    };
  }, [referencia]);

  return altura;
}
