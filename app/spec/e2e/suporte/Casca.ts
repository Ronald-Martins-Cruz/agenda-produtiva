import { expect, type Locator, type Page } from "@playwright/test";

import { AreaPrincipal } from "./AreaPrincipal";
import { Cabecalho } from "./Cabecalho";
import { Gaveta } from "./Gaveta";

/**
 * A casca comum da Agenda, da Análise e de Categorias: cabeçalho, gaveta de
 * navegação e área principal. `raiz` é o elemento que leva o fundo da casca
 * (o token `--superficie`).
 */
export class Casca {
  readonly raiz: Locator;
  readonly cabecalho: Cabecalho;
  readonly gaveta: Gaveta;
  readonly areaPrincipal: AreaPrincipal;

  constructor(readonly page: Page) {
    this.raiz = page.getByTestId("casca");
    this.cabecalho = new Cabecalho(page);
    this.gaveta = new Gaveta(page);
    this.areaPrincipal = new AreaPrincipal(page);
  }

  /** Navega pela URL (com sessão já aberta) e espera a casca. */
  async abrir(caminho: string): Promise<void> {
    await this.page.goto(caminho);
    await this.esperar();
  }

  async esperar(): Promise<void> {
    await expect(this.cabecalho.titulo).toBeVisible();
  }

  /**
   * A cor computada do fundo da casca e a do token `--superficie` no tema em
   * vigor (lida por uma sonda com `background-color: var(--superficie)`
   * dentro da casca, para as duas saírem no mesmo formato `rgb(...)`), mais
   * o que o sistema diz do tema.
   */
  async lerFundo(): Promise<{
    fundo: string;
    token: string;
    sistemaEscuro: boolean;
  }> {
    return this.raiz.evaluate((raiz) => {
      const sonda = document.createElement("div");
      sonda.style.backgroundColor = "var(--superficie)";
      raiz.appendChild(sonda);
      const token = getComputedStyle(sonda).backgroundColor;
      sonda.remove();
      return {
        fundo: getComputedStyle(raiz).backgroundColor,
        token,
        sistemaEscuro: matchMedia("(prefers-color-scheme: dark)").matches,
      };
    });
  }

  /**
   * A caixa do painel principal (o `main`), também com a folha da gaveta
   * aberta por cima: ela esconde o resto da página da árvore de
   * acessibilidade, e por isso o `main` é achado com `includeHidden`.
   */
  async caixaDoPainel(): Promise<{
    x: number;
    y: number;
    width: number;
    height: number;
  }> {
    const caixa = await this.page
      .getByRole("main", { includeHidden: true })
      .boundingBox();
    if (caixa === null) {
      throw new Error("o painel principal não está na tela");
    }
    return caixa;
  }

  /** Confere o caminho da URL (sem origem nem query). */
  async esperarCaminho(caminho: string): Promise<void> {
    await expect(this.page).toHaveURL((url) => url.pathname === caminho);
  }
}
