import type { Locator, Page } from "@playwright/test";

import { MiniCalendario } from "./MiniCalendario";

/** A barra lateral (landmark `complementary`): Criar e o minicalendário. */
export class BarraLateral {
  readonly regiao: Locator;
  readonly criar: Locator;
  readonly miniCalendario: MiniCalendario;

  constructor(page: Page) {
    this.regiao = page.getByRole("complementary", { name: "Barra lateral" });
    this.criar = this.regiao.getByRole("button", { name: "Criar" });
    this.miniCalendario = new MiniCalendario(this.regiao);
  }
}
