import type { Locator, Page } from "@playwright/test";

/** Um elemento (centro) ou um ponto relativo ao canto superior esquerdo dele. */
export type PontoDeArraste =
  | Locator
  | { locator: Locator; posicao: { x: number; y: number } };

type OpcoesArraste = {
  /** Movimentos intermediarios entre origem e destino (padrao 10). */
  passos?: number;
};

async function resolver(
  page: Page,
  ponto: PontoDeArraste,
): Promise<{ x: number; y: number }> {
  const locator = "posicao" in ponto ? ponto.locator : ponto;
  await locator.waitFor({ state: "visible" });
  const caixa = await locator.boundingBox();
  if (caixa === null) {
    throw new Error(`arrastar: sem caixa para ${locator.toString()}`);
  }
  const relativo =
    "posicao" in ponto
      ? ponto.posicao
      : { x: caixa.width / 2, y: caixa.height / 2 };
  const x = caixa.x + relativo.x;
  const y = caixa.y + relativo.y;
  const janela = page.viewportSize();
  if (janela && (x < 0 || y < 0 || x >= janela.width || y >= janela.height)) {
    throw new Error(
      `arrastar: ponto (${x}, ${y}) fora da janela; role a grade antes. ${locator.toString()}`,
    );
  }
  const acerta = await locator.evaluate(
    (el, p) => el.contains(document.elementFromPoint(p.x, p.y)),
    { x, y },
  );
  if (!acerta) {
    throw new Error(
      `arrastar: o ponto (${x}, ${y}) cai em outro elemento que cobre ${locator.toString()}`,
    );
  }
  return { x, y };
}

/**
 * Arrasta com o mouse real do Playwright: desce na origem, anda ate o destino
 * em `passos` movimentos (cruzando o limiar de arraste no caminho) e solta.
 * Os dois pontos sao medidos antes do mouse descer.
 */
export async function arrastar(
  page: Page,
  origem: PontoDeArraste,
  destino: PontoDeArraste,
  opcoes: OpcoesArraste = {},
): Promise<void> {
  const de = await resolver(page, origem);
  const para = await resolver(page, destino);
  await page.mouse.move(de.x, de.y);
  await page.mouse.down();
  await page.mouse.move(para.x, para.y, { steps: opcoes.passos ?? 10 });
  await page.mouse.up();
}
