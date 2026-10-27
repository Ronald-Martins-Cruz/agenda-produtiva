import { expect, type Locator, type Page } from "@playwright/test";

import type { NomeVisao } from "./Cabecalho";

/**
 * O diálogo "Preferências", aberto pelo menu do avatar
 * (`Cabecalho.abrirPreferencias()`): o campo "Abrir a agenda em", com Dia e
 * Semana, e Cancelar e Salvar. A recusa ao salvar é um `alert`.
 */
export class DialogoPreferencias {
  readonly dialogo: Locator;
  readonly titulo: Locator;
  readonly visaoInicial: Locator;
  /** Todas as opções do "Abrir a agenda em", na ordem. */
  readonly opcoes: Locator;
  readonly salvar: Locator;
  readonly cancelar: Locator;
  readonly erro: Locator;

  constructor(readonly page: Page) {
    this.dialogo = page.getByRole("dialog", { name: "Preferências" });
    this.titulo = this.dialogo.getByRole("heading", { name: "Preferências" });
    this.visaoInicial = this.dialogo.getByRole("radiogroup", {
      name: "Abrir a agenda em",
    });
    this.opcoes = this.visaoInicial.getByRole("radio");
    this.salvar = this.dialogo.getByRole("button", { name: "Salvar" });
    this.cancelar = this.dialogo.getByRole("button", { name: "Cancelar" });
    this.erro = this.dialogo.getByRole("alert");
  }

  /** Uma opção do "Abrir a agenda em". */
  opcao(nome: NomeVisao): Locator {
    return this.visaoInicial.getByRole("radio", { name: nome, exact: true });
  }

  async escolher(nome: NomeVisao): Promise<void> {
    await this.opcao(nome).click();
    await expect(this.opcao(nome)).toBeChecked();
  }

  async esperarFechar(): Promise<void> {
    await expect(this.dialogo).toHaveCount(0);
  }

  /** Escolhe a visão, salva e espera o diálogo fechar. */
  async salvarVisao(nome: NomeVisao): Promise<void> {
    await this.escolher(nome);
    await this.salvar.click();
    await this.esperarFechar();
  }
}
