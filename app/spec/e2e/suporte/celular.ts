import { devices, expect, type Locator, type Page } from "@playwright/test";

/**
 * O celular dos specs do compacto (decisões da v3): o Pixel 7 do Playwright,
 * com a janela de 412 × 839, `isMobile` e toque (`hasTouch`, que libera o
 * `locator.tap()` e o `page.touchscreen`). Abaixo de `LARGURA_LAYOUT_LARGO_PX`
 * (1024), o app fica no layout compacto. O fuso e o idioma continuam os do
 * projeto `chromium`.
 *
 * Um spec do celular começa assim, no topo do arquivo (fora de qualquer
 * `describe`, porque o aparelho troca o navegador de worker):
 *
 * ```ts
 * test.use(CELULAR);
 * test.beforeEach(async ({ page }) => { await fixarRelogio(page); });
 * ```
 *
 * Os specs de hoje continuam a 1440 × 900: são a prova de que o largo não
 * mudou.
 */
export const CELULAR = devices["Pixel 7"];

/**
 * Confere que a página não rola na horizontal: a largura do documento
 * (`scrollWidth`) não passa da janela (`clientWidth`). Chame depois que a
 * tela terminou de carregar (o conteúdo à vista), porque a conferência é uma
 * leitura só; ela espera as fontes, que mudam a largura do texto.
 */
export async function semRolagemHorizontal(page: Page): Promise<void> {
  const { largura, janela } = await page.evaluate(async () => {
    await document.fonts.ready;
    const { scrollWidth, clientWidth } = document.documentElement;
    return { largura: scrollWidth, janela: clientWidth };
  });
  expect(
    largura,
    `a página rola na horizontal: ${String(largura)} px numa janela de ${String(janela)} px`,
  ).toBeLessThanOrEqual(janela);
}

/** A caixa de um elemento na tela; falha se ele não estiver desenhado. */
export async function caixaDe(
  alvo: Locator,
): Promise<{ x: number; y: number; width: number; height: number }> {
  const caixa = await alvo.boundingBox();
  if (caixa === null) {
    throw new Error(`sem caixa na tela: ${alvo.toString()}`);
  }
  return caixa;
}

/**
 * O texto do elemento não cabe na caixa dele e aparece cortado com
 * reticências: ele é mais largo que a caixa (`scrollWidth` maior que
 * `clientWidth`) e a caixa corta com `text-overflow: ellipsis`. O texto
 * continua inteiro no DOM.
 */
export async function cortadoComReticencias(alvo: Locator): Promise<boolean> {
  return alvo.evaluate(
    (elemento) =>
      elemento.scrollWidth > elemento.clientWidth &&
      getComputedStyle(elemento).textOverflow === "ellipsis",
  );
}
