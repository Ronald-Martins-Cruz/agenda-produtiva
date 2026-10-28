import type { Locator, Page } from "@playwright/test";

/** Um elemento (o centro dele) ou um ponto relativo ao canto superior esquerdo dele. */
export type PontoDeArraste =
  | Locator
  | { locator: Locator; posicao: { x: number; y: number } };

type OpcoesArraste = {
  /** Movimentos intermediários entre a origem e o destino (padrão 10). */
  passos?: number;
  /**
   * Roda com o botão ainda pressionado, já no destino: para conferir o
   * fantasma, apertar Esc ou disparar um `pointercancel` antes de soltar.
   */
  antesDeSoltar?: () => Promise<void>;
};

/**
 * O ponto da janela onde o mouse vai, conferido: tem de estar dentro da
 * janela e cair no próprio elemento (nada por cima dele). Sem isso, a pega
 * cairia em outro bloco e arrastaria a tarefa errada em silêncio. O dedo do
 * `toque.ts` (fase 44) confere os pontos dele aqui também.
 */
export async function resolver(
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
      `arrastar: ponto (${String(x)}, ${String(y)}) fora da janela; role a grade antes. ${locator.toString()}`,
    );
  }
  const acerta = await locator.evaluate(
    (el, p) => el.contains(document.elementFromPoint(p.x, p.y)),
    { x, y },
  );
  if (!acerta) {
    throw new Error(
      `arrastar: o ponto (${String(x)}, ${String(y)}) cai em outro elemento que cobre ${locator.toString()}`,
    );
  }
  return { x, y };
}

/**
 * Arrasta com o mouse real do Playwright (helper do handoff 01, seção A):
 * desce na origem, anda até o destino em `passos` movimentos (cruzando o
 * limiar de arraste no caminho) e solta. Os dois pontos são medidos antes de
 * o mouse descer.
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
  if (opcoes.antesDeSoltar !== undefined) {
    await opcoes.antesDeSoltar();
  }
  await page.mouse.up();
}

/**
 * Pressiona o elemento, anda `dx` px na horizontal e solta: abaixo de
 * `LIMIAR_ARRASTE_PX` é um clique; acima, um arraste.
 */
export async function pressionarEAndar(
  page: Page,
  elemento: Locator,
  dx: number,
): Promise<void> {
  const de = await resolver(page, { locator: elemento, posicao: { x: 20, y: 4 } });
  await page.mouse.move(de.x, de.y);
  await page.mouse.down();
  await page.mouse.move(de.x + dx, de.y, { steps: 2 });
  await page.mouse.up();
}
