import type { CDPSession, Page } from "@playwright/test";

/**
 * O tamanho de cada passo do dedo, em px: pequeno, como um dedo de verdade,
 * para o app ver o ponteiro andar (`pointermove` de `touch`) antes de o
 * navegador decidir rolar e mandar o `pointercancel` (a folga do toque do
 * Chromium é de uns 15 px).
 */
const PASSO_PX = 4;

/**
 * Um dedo na tela do celular (fase 41), pelo CDP do Chromium
 * (`Input.dispatchTouchEvent`): pousa num ponto, anda e levanta. O app recebe
 * `pointerdown`, `pointermove` e `pointerup` de `touch`; passada a folga do
 * toque, o navegador rola o que estiver sob o dedo e manda `pointercancel`.
 *
 * O `Input.synthesizeScrollGesture` com `gestureSourceType: "touch"` não rola
 * nada no Chromium do Playwright (medido na fase 41: só `pointerdown` e
 * `pointerup`, nenhuma rolagem, nem começando num lugar vazio da grade); por
 * isso o dedo é este.
 */
export class Dedo {
  private constructor(
    private readonly cdp: CDPSession,
    private x: number,
    private y: number,
  ) {}

  /** Pousa o dedo em (x, y), em px da janela. */
  static async pousar(page: Page, x: number, y: number): Promise<Dedo> {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    return new Dedo(cdp, x, y);
  }

  /** Anda `dx` e `dy` px (para baixo, `dy` positivo), em passos de `PASSO_PX`. */
  async andar(dx: number, dy: number): Promise<void> {
    const passos = Math.max(1, Math.ceil(Math.hypot(dx, dy) / PASSO_PX));
    const inicio = { x: this.x, y: this.y };
    for (let passo = 1; passo <= passos; passo++) {
      this.x = inicio.x + (dx * passo) / passos;
      this.y = inicio.y + (dy * passo) / passos;
      await this.cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: this.x, y: this.y }],
      });
    }
  }

  /** Levanta o dedo. */
  async levantar(): Promise<void> {
    await this.cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await this.cdp.detach();
  }
}
