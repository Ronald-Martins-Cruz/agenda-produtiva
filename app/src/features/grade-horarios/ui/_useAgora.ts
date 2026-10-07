import { useEffect, useState } from "react";

import { agora, type Agora } from "@/shared/lib/data-civil";

/** A linha da hora atual anda de minuto em minuto. */
const UM_MINUTO_MS = 60_000;

/**
 * A data e o minuto de agora, relidos do relógio do navegador a cada minuto
 * por um `setInterval` (nada de `requestAnimationFrame` contínuo, que congela
 * com o relógio parado dos specs).
 */
export function useAgora(): Agora {
  const [valor, setValor] = useState(agora);
  useEffect(() => {
    const intervalo = setInterval(() => {
      setValor(agora());
    }, UM_MINUTO_MS);
    return () => {
      clearInterval(intervalo);
    };
  }, []);
  return valor;
}
