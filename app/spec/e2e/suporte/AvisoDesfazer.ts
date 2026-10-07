import type { Locator, Page } from "@playwright/test";

/**
 * O aviso do canto inferior esquerdo (`alert`): o texto da ação ("Tarefa
 * excluída"), "Desfazer" e "Fechar" (o "×"). O aviso de falha do mover e o
 * "Não foi possível desfazer" ocupam o mesmo lugar, e só um aparece de cada
 * vez; os dois só têm o "Fechar".
 */
export class AvisoDesfazer {
  readonly aviso: Locator;
  readonly desfazer: Locator;
  readonly fechar: Locator;

  constructor(private readonly page: Page) {
    // Só o alerta do canto tem o "Fechar": os `<p role="alert">` dos
    // formulários e da calculadora ficam de fora.
    this.aviso = page.getByRole("alert").filter({
      has: page.getByRole("button", { name: "Fechar", exact: true }),
    });
    this.fechar = this.aviso.getByRole("button", { name: "Fechar", exact: true });
    this.desfazer = this.aviso.getByRole("button", {
      name: "Desfazer",
      exact: true,
    });
  }

  /** Com o relógio parado, o aviso só sai depois de `ms` de relógio andado. */
  async passar(ms: number): Promise<void> {
    await this.page.clock.runFor(ms);
  }
}
