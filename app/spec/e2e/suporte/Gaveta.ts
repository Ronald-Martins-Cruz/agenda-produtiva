import type { Locator, Page } from "@playwright/test";

import { Grafico } from "./Grafico";

export type NomeTela = "Agenda" | "Análise" | "Categorias";

/**
 * A gaveta de navegação (landmark `navigation` "Gaveta de navegação"), que o
 * ≡ do cabeçalho recolhe e mostra. No topo, um link por tela, com o da tela
 * atual marcado (`aria-current="page"`); na Agenda, abaixo deles, o painel
 * Produtividade (page object `Produtividade`) e a pizza do planejado do
 * período exibido ("Planejado · 4–10 out.", page object `Grafico`).
 */
export class Gaveta {
  readonly regiao: Locator;
  /** Os links marcados como a tela atual (sempre um). */
  readonly linkAtual: Locator;
  /** Na Agenda: a pizza do planejado do período exibido, por categoria, em pontos. */
  readonly planejado: Grafico;

  constructor(page: Page) {
    this.regiao = page.getByRole("navigation", { name: "Gaveta de navegação" });
    this.linkAtual = this.regiao.locator('a[aria-current="page"]');
    this.planejado = new Grafico(
      this.regiao.getByRole("figure", { name: /^Planejado · / }),
    );
  }

  /** O link de uma tela, pelo nome ("Agenda", "Análise", "Categorias"). */
  link(nome: NomeTela): Locator {
    return this.regiao.getByRole("link", { name: nome, exact: true });
  }
}
