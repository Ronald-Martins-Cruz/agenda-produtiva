import type { Locator, Page } from "@playwright/test";

import { Grafico } from "./Grafico";

export type NomeTela = "Agenda" | "Backlog" | "Análise" | "Categorias" | "Metas";

/**
 * A gaveta de navegação (landmark `navigation` "Gaveta de navegação"), que o
 * ≡ do cabeçalho recolhe e mostra. No topo, um link por tela, com o da tela
 * atual marcado (`aria-current="page"`); na Agenda, abaixo deles, o painel
 * Produtividade (page object `Produtividade`) e a pizza do planejado do
 * período exibido ("Planejado · 4–10 out.", page object `Grafico`).
 *
 * No layout compacto (abaixo de 1024 px), a gaveta é uma folha pela esquerda
 * (`dialog` "Agenda", com o fundo escurecido), fechada por padrão, e o
 * `navigation` vai dentro dela, com o mesmo nome e os mesmos links. Fechada,
 * ela sai do DOM. Aberta, esconde o resto da página da árvore de
 * acessibilidade.
 */
export class Gaveta {
  readonly regiao: Locator;
  /** Os links marcados como a tela atual (sempre um). */
  readonly linkAtual: Locator;
  /** Na Agenda: a pizza do planejado do período exibido, por categoria, em pontos. */
  readonly planejado: Grafico;
  /** No compacto: a folha em que a gaveta abre. */
  readonly folha: Locator;

  constructor(readonly page: Page) {
    this.regiao = page.getByRole("navigation", { name: "Gaveta de navegação" });
    this.folha = page.getByRole("dialog", { name: "Agenda", exact: true });
    this.linkAtual = this.regiao.locator('a[aria-current="page"]');
    this.planejado = new Grafico(
      this.regiao.getByRole("figure", { name: /^Planejado · / }),
    );
  }

  /** O link de uma tela, pelo nome ("Agenda", "Backlog", "Análise", "Categorias", "Metas"). */
  link(nome: NomeTela): Locator {
    return this.regiao.getByRole("link", { name: nome, exact: true });
  }

  /** Os nomes dos links das telas, na ordem da gaveta. */
  async nomesDosLinks(): Promise<string[]> {
    const nomes = await this.regiao.getByRole("link").allTextContents();
    return nomes.map((nome) => nome.trim());
  }

  /**
   * No compacto, com a folha aberta: toca no fundo escurecido, à direita
   * dela, na altura do meio da tela. Com o relógio parado, o Radix só ouve o
   * toque fora depois de `await page.clock.runFor(1)` (ver `relogio.ts`).
   */
  async tocarNoFundo(): Promise<void> {
    const folha = await this.folha.boundingBox();
    const janela = this.page.viewportSize();
    if (folha === null || janela === null) {
      throw new Error("a folha da gaveta não está aberta");
    }
    const direitaDaFolha = folha.x + folha.width;
    await this.page.touchscreen.tap(
      (direitaDaFolha + janela.width) / 2,
      janela.height / 2,
    );
  }
}
