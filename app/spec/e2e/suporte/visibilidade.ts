import type { Page } from "@playwright/test";

/**
 * Simula a aba saindo de vista ou voltando a ela: fixa
 * `document.visibilityState` (e `document.hidden`) no estado pedido e dispara
 * `visibilitychange`, como o navegador faz quando a máquina dorme ou a aba
 * fica escondida. O Playwright não tem um comando para isso, e o Chromium dos
 * specs deixa a página sempre visível.
 */
export async function mudarVisibilidade(
  page: Page,
  estado: "hidden" | "visible",
): Promise<void> {
  await page.evaluate((estadoNovo) => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => estadoNovo,
    });
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => estadoNovo === "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, estado);
}
