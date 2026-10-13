import { CADENCIA_RELOGIO_MS } from "@/shared/config/constantes";
import { agora, type Agora } from "@/shared/lib/data-civil";

/**
 * O relógio da tela: um valor só de "agora" (a data e o minuto), relido do
 * relógio do navegador a cada `CADENCIA_RELOGIO_MS` e na hora em que a página
 * volta a ficar visível (o navegador atrasa os timers de uma aba escondida, e
 * a máquina pode voltar da suspensão num dia novo). Quem assina vê o mesmo
 * valor e muda no mesmo instante: um timer e um ouvinte para a tela inteira,
 * ligados enquanto houver alguém assinando.
 */

let atual: Agora | null = null;
const ouvintes = new Set<() => void>();
let intervalo: ReturnType<typeof setInterval> | undefined;

function mesmoMinuto(a: Agora, b: Agora): boolean {
  return a.data === b.data && a.minutos === b.minutos;
}

/** Relê o relógio e, se o minuto mudou, guarda o valor novo e avisa quem assina. */
function reler(): void {
  const novo = agora();
  if (atual !== null && mesmoMinuto(novo, atual)) {
    return;
  }
  atual = novo;
  for (const ouvinte of ouvintes) {
    ouvinte();
  }
}

function aoMudarVisibilidade(): void {
  if (document.visibilityState === "visible") {
    reler();
  }
}

/** Assina o relógio (o `subscribe` do `useSyncExternalStore`). */
export function assinarRelogio(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte);
  if (ouvintes.size === 1) {
    intervalo = setInterval(reler, CADENCIA_RELOGIO_MS);
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    reler();
  }
  return () => {
    ouvintes.delete(ouvinte);
    if (ouvintes.size === 0) {
      clearInterval(intervalo);
      intervalo = undefined;
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
    }
  };
}

/**
 * O "agora" do relógio (o `getSnapshot`). Sem ninguém assinando, ninguém o
 * relê, então a leitura vai ao relógio: quem monta depois de um tempo fora
 * da agenda já começa no minuto certo.
 */
export function lerRelogio(): Agora {
  if (atual === null || ouvintes.size === 0) {
    const novo = agora();
    if (atual === null || !mesmoMinuto(novo, atual)) {
      atual = novo;
    }
  }
  return atual;
}
