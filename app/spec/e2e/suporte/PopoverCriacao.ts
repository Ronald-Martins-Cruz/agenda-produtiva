import type { Locator, Page } from "@playwright/test";

/**
 * O popover rápido de criação (`dialog` "Nova tarefa"), aberto por um clique
 * num horário vazio (Dia e Semana), na faixa "dia inteiro" ou num dia (Mês): os campos
 * "Título", "Data" (`AAAA-MM-DD`, campo de data), "Hora" (`HH:mm`, campo de
 * hora; some com "Dia inteiro"), a caixa "Dia inteiro", "Peso" (1 a 10) e
 * "Descrição", e o botão "Salvar".
 */
export class PopoverCriacao {
  readonly dialogo: Locator;
  readonly titulo: Locator;
  readonly data: Locator;
  readonly hora: Locator;
  readonly diaInteiro: Locator;
  readonly peso: Locator;
  readonly descricao: Locator;
  readonly salvar: Locator;
  readonly erro: Locator;

  constructor(page: Page) {
    this.dialogo = page.getByRole("dialog", { name: "Nova tarefa", exact: true });
    this.titulo = this.dialogo.getByRole("textbox", { name: "Título", exact: true });
    this.data = this.dialogo.getByLabel("Data", { exact: true });
    this.hora = this.dialogo.getByLabel("Hora", { exact: true });
    this.diaInteiro = this.dialogo.getByRole("checkbox", {
      name: "Dia inteiro",
      exact: true,
    });
    this.peso = this.dialogo.getByRole("combobox", { name: "Peso", exact: true });
    this.descricao = this.dialogo.getByRole("textbox", {
      name: "Descrição",
      exact: true,
    });
    this.salvar = this.dialogo.getByRole("button", { name: "Salvar", exact: true });
    this.erro = this.dialogo.getByRole("alert");
  }

  /** Preenche o título e salva. */
  async criar(titulo: string): Promise<void> {
    await this.titulo.fill(titulo);
    await this.salvar.click();
  }
}
