import { expect, type Locator, type Page } from "@playwright/test";

export type NomeEscopo = "Esta tarefa" | "Esta e as seguintes" | "Todas as tarefas";

/**
 * O diálogo de escopo de uma tarefa repetida (modal), como o do Google: o
 * título diz a ação ("Excluir tarefa recorrente"), as opções são `radio`
 * ("Esta tarefa", "Esta e as seguintes", "Todas as tarefas"; a primeira
 * oferecida já vem marcada) e os botões são "Cancelar" e "OK".
 */
export class DialogoEscopo {
  readonly dialogo: Locator;
  readonly opcoes: Locator;
  readonly ok: Locator;
  readonly cancelar: Locator;

  constructor(page: Page, titulo: string) {
    this.dialogo = page.getByRole("dialog", { name: titulo, exact: true });
    this.opcoes = this.dialogo.getByRole("radio");
    this.ok = this.dialogo.getByRole("button", { name: "OK", exact: true });
    this.cancelar = this.dialogo.getByRole("button", {
      name: "Cancelar",
      exact: true,
    });
  }

  opcao(nome: NomeEscopo): Locator {
    return this.dialogo.getByRole("radio", { name: nome, exact: true });
  }

  /**
   * Marca o escopo, confirma e espera o diálogo sumir. Enquanto ele está na
   * tela (inclusive na animação de saída), o resto da página fica
   * `aria-hidden`, e uma busca por papel lá fora não acha nada: um
   * `toHaveCount(0)` passaria sem a tarefa ter saído.
   */
  async escolher(nome: NomeEscopo): Promise<void> {
    await this.opcao(nome).click();
    await this.ok.click();
    await expect(this.dialogo).toHaveCount(0);
  }
}
