import type { Locator, Page } from "@playwright/test";

/** A tela `/login`: e-mail, senha, "Entrar" e o erro em texto. */
export class PaginaLogin {
  readonly email: Locator;
  readonly senha: Locator;
  readonly botaoEntrar: Locator;
  readonly erro: Locator;

  constructor(readonly page: Page) {
    this.email = page.getByLabel("E-mail");
    this.senha = page.getByLabel("Senha");
    this.botaoEntrar = page.getByRole("button", { name: "Entrar" });
    this.erro = page.getByRole("alert");
  }

  async abrir(): Promise<void> {
    await this.page.goto("/login");
  }

  async entrar(email: string, senha: string): Promise<void> {
    await this.email.fill(email);
    await this.senha.fill(senha);
    await this.botaoEntrar.click();
  }
}
