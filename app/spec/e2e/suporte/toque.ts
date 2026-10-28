import type { CDPSession, Page } from "@playwright/test";

import { resolver, type PontoDeArraste } from "./arrastar";
import { Dedo } from "./dedo";

/**
 * O `TOQUE_LONGO_MS` do app (design §9): segurar o dedo parado este tempo
 * numa tarefa começa o arraste.
 */
export const TOQUE_LONGO_MS = 500;

type OpcoesSegurar = {
  /**
   * Roda com o dedo ainda pousado, já no destino: para conferir o fantasma ou
   * andar o relógio (a rolagem automática) antes de levantar.
   */
  antesDeSoltar?: () => Promise<void>;
};

/** Pousa o dedo em (x, y) e anda o relógio da página `TOQUE_LONGO_MS`, com o dedo parado. */
async function segurarEm(page: Page, x: number, y: number): Promise<Dedo> {
  const dedo = await Dedo.pousar(page, x, y);
  await page.clock.runFor(TOQUE_LONGO_MS);
  return dedo;
}

/**
 * O toque longo (fase 44): pousa o dedo no ponto (conferido como no
 * `arrastar`: dentro da janela e sobre o próprio elemento) e anda o relógio
 * da página `TOQUE_LONGO_MS` sem mexer o dedo. Numa tarefa que se arrasta, o
 * arraste começa. Devolve o dedo, ainda pousado (`andar`, `levantar`).
 * Precisa do relógio parado (`fixarRelogio`): o temporizador do app é o da
 * página.
 */
export async function tocarESegurar(page: Page, ponto: PontoDeArraste): Promise<Dedo> {
  const { x, y } = await resolver(page, ponto);
  return segurarEm(page, x, y);
}

/**
 * O arraste do dedo, pelo CDP (o `Dedo`): segura a origem (`tocarESegurar`),
 * anda até o destino em passos de dedo e levanta. Os dois pontos são medidos
 * antes de o dedo pousar, como no `arrastar` do mouse.
 */
export async function segurarEArrastar(
  page: Page,
  origem: PontoDeArraste,
  destino: PontoDeArraste,
  opcoes: OpcoesSegurar = {},
): Promise<void> {
  const de = await resolver(page, origem);
  const para = await resolver(page, destino);
  const dedo = await segurarEm(page, de.x, de.y);
  await dedo.andar(para.x - de.x, para.y - de.y);
  if (opcoes.antesDeSoltar !== undefined) {
    await opcoes.antesDeSoltar();
  }
  await dedo.levantar();
}

/** O tamanho de cada passo dos dois dedos, em px, como o do `Dedo`. */
const PASSO_PX = 4;

/** Um dedo encostado: o id do toque no CDP e onde ele está, em px da janela. */
type PontoDoToque = { id: number; x: number; y: number };

/** Qual dos dois dedos: o que segura a tarefa ou o que pousa depois. */
export type QualDedo = "primeiro" | "segundo";

/**
 * Os ids de toque no CDP. O `touchEnd` levanta os dedos em ordem crescente de
 * id, e não na ordem da lista (medido na fase 44: com a lista `[1, 0]`, o id 0
 * levantou antes): o segundo dedo tem o id menor, para levantar antes.
 */
const ID_NO_CDP: Record<QualDedo, number> = { primeiro: 1, segundo: 0 };

/**
 * Dois dedos na tela ao mesmo tempo, pelo CDP (o `Dedo` é um só): o primeiro
 * segura uma tarefa pelo toque longo, e o segundo pousa e anda enquanto o
 * primeiro continua encostado. O `Input.dispatchTouchEvent` recebe, a cada
 * evento, todos os dedos encostados, e não levanta um dedo só: o que sai da
 * lista de um `touchMove` continua encostado, e o `touchEnd` levanta todos, em
 * ordem crescente de id (`ID_NO_CDP`). Por isso, em `levantar`, o segundo
 * levanta antes do primeiro.
 */
export class DoisDedos {
  private constructor(
    private readonly cdp: CDPSession,
    private encostados: PontoDoToque[],
  ) {}

  /** Pousa o primeiro dedo no ponto e anda o relógio `TOQUE_LONGO_MS`, com ele parado. */
  static async segurar(page: Page, ponto: PontoDeArraste): Promise<DoisDedos> {
    const { x, y } = await resolver(page, ponto);
    const cdp = await page.context().newCDPSession(page);
    const dedos = new DoisDedos(cdp, [{ id: ID_NO_CDP.primeiro, x, y }]);
    await dedos.enviar("touchStart");
    await page.clock.runFor(TOQUE_LONGO_MS);
    return dedos;
  }

  /** Pousa o segundo dedo em (x, y), com o primeiro ainda encostado. */
  async pousarOSegundo(x: number, y: number): Promise<void> {
    this.encostados = [...this.encostados, { id: ID_NO_CDP.segundo, x, y }];
    await this.enviar("touchStart");
  }

  /** Anda um dos dedos `dx` e `dy` px, em passos de `PASSO_PX`; o outro fica parado. */
  async andar(qual: QualDedo, dx: number, dy: number): Promise<void> {
    const dedo = this.encostados.find((ponto) => ponto.id === ID_NO_CDP[qual]);
    if (dedo === undefined) {
      throw new Error(`o ${qual} dedo não está encostado`);
    }
    const passos = Math.max(1, Math.ceil(Math.hypot(dx, dy) / PASSO_PX));
    const inicio = { x: dedo.x, y: dedo.y };
    for (let passo = 1; passo <= passos; passo++) {
      dedo.x = inicio.x + (dx * passo) / passos;
      dedo.y = inicio.y + (dy * passo) / passos;
      await this.enviar("touchMove");
    }
  }

  /** Levanta os dois dedos: o segundo primeiro (o id menor), e logo depois o primeiro. */
  async levantar(): Promise<void> {
    await this.cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await this.cdp.detach();
  }

  private async enviar(tipo: "touchStart" | "touchMove"): Promise<void> {
    await this.cdp.send("Input.dispatchTouchEvent", {
      type: tipo,
      touchPoints: this.encostados.map((ponto) => ({ ...ponto })),
    });
  }
}
