import { expect, type Locator, type Page } from "@playwright/test";

import { DialogoPreferencias } from "./DialogoPreferencias";

export type NomeVisao = "Dia" | "Semana";

/**
 * O cabeçalho da casca (landmark `banner`). Os botões ‹ › mudam de nome com
 * a visão ("Semana anterior", "Próximo dia"...) e, na Análise, com o período
 * ("Mês anterior", "Próximo ano"); aqui eles são achados por qualquer um
 * desses nomes.
 */
export class Cabecalho {
  readonly banner: Locator;
  readonly menuPrincipal: Locator;
  readonly hoje: Locator;
  readonly anterior: Locator;
  readonly proximo: Locator;
  readonly titulo: Locator;
  readonly seletorVisao: Locator;
  /** As opções do seletor de visão, com ele aberto. */
  readonly opcoesVisao: Locator;
  readonly avatar: Locator;

  constructor(readonly page: Page) {
    this.banner = page.getByRole("banner");
    this.menuPrincipal = this.banner.getByRole("button", {
      name: "Menu principal",
    });
    this.hoje = this.banner.getByRole("button", { name: "Hoje", exact: true });
    this.anterior = this.banner.getByRole("button", {
      name: /^(Dia|Semana|Mês|Ano) anterior$/,
    });
    this.proximo = this.banner.getByRole("button", {
      name: /^Próxim[oa] (dia|semana|mês|ano)$/,
    });
    this.titulo = this.banner.getByRole("heading", { level: 1 });
    this.seletorVisao = this.banner.getByRole("button", { name: /^Visão:/ });
    this.opcoesVisao = page.getByRole("menu").getByRole("menuitemradio");
    this.avatar = this.banner.getByRole("button", { name: /^Conta:/ });
  }

  /** Abre o seletor de visão, escolhe e confere que o menu fechou. */
  async escolherVisao(nome: NomeVisao): Promise<void> {
    await this.seletorVisao.click();
    await this.page.getByRole("menuitemradio", { name: nome }).click();
    await expect(this.page.getByRole("menu")).toHaveCount(0);
  }

  /** "Preferências" no menu do avatar; devolve o diálogo, já aberto. */
  async abrirPreferencias(): Promise<DialogoPreferencias> {
    await this.avatar.click();
    await this.page.getByRole("menuitem", { name: "Preferências" }).click();
    const dialogo = new DialogoPreferencias(this.page);
    await expect(dialogo.dialogo).toBeVisible();
    return dialogo;
  }

  /** "Sair" no menu do avatar. */
  async sair(): Promise<void> {
    await this.avatar.click();
    await this.page.getByRole("menuitem", { name: "Sair" }).click();
  }
}
