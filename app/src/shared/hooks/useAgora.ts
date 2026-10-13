import { useSyncExternalStore } from "react";

import type { Agora, DataCivil } from "@/shared/lib/data-civil";

import { assinarRelogio, lerRelogio } from "./_relogio";

function lerHoje(): DataCivil {
  return lerRelogio().data;
}

/**
 * A data e o minuto de agora, do relógio da tela (um só para todos): relidos
 * a cada `CADENCIA_RELOGIO_MS` e na hora em que a página volta a ficar
 * visível. Quem usa desenha de novo a cada minuto.
 */
export function useAgora(): Agora {
  return useSyncExternalStore(assinarRelogio, lerRelogio);
}

/**
 * O "hoje" do navegador, do mesmo relógio do `useAgora`: muda sozinho à
 * meia-noite (ou quando a máquina volta da suspensão num dia novo), no mesmo
 * instante que a linha da hora. Quem usa só desenha de novo quando a data
 * muda.
 */
export function useHoje(): DataCivil {
  return useSyncExternalStore(assinarRelogio, lerHoje);
}
