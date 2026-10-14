import { expect, type Locator, type Page } from "@playwright/test";

import { Casca } from "./Casca";

/** As dez cores da paleta, pelo nome que o seletor mostra (o nome acessível de cada amostra). */
export const NOMES_DAS_CORES = [
  "Vermelho",
  "Laranja",
  "Amarelo",
  "Verde",
  "Turquesa",
  "Azul",
  "Anil",
  "Roxo",
  "Rosa",
  "Cinza",
] as const;

export type NomeCor = (typeof NOMES_DAS_CORES)[number];

/** A cor como a API a guarda, que dá o nome do token CSS (`--categoria-verde`). */
export type CorDaPaleta =
  | "vermelho"
  | "laranja"
  | "amarelo"
  | "verde"
  | "turquesa"
  | "azul"
  | "anil"
  | "roxo"
  | "rosa"
  | "cinza";

export const CORES_DA_PALETA: readonly CorDaPaleta[] = [
  "vermelho",
  "laranja",
  "amarelo",
  "verde",
  "turquesa",
  "azul",
  "anil",
  "roxo",
  "rosa",
  "cinza",
];

export type AcaoDaLinha =
  | "Renomear"
  | "Trocar a cor"
  | "Mover"
  | "Arquivar"
  | "Desarquivar"
  | "Excluir";

/**
 * O diálogo de uma ação da tela Categorias (só há um aberto por vez): o
 * título diz a ação ("Nova categoria", `Renomear "Trabalho"`, `Excluir
 * "Carreira"?`); os campos são "Nome" (texto), as cores (`radio`, uma por
 * cor da paleta, com o nome dela) e "Para" (a categoria de destino do
 * mover); os botões são "Cancelar" e "Salvar" (ou "Excluir"). A recusa da
 * API e o nome longo aparecem num `alert` junto do campo.
 */
export class DialogoCategoria {
  readonly dialogo: Locator;
  readonly titulo: Locator;
  readonly nome: Locator;
  readonly cores: Locator;
  readonly para: Locator;
  readonly salvar: Locator;
  readonly excluir: Locator;
  readonly cancelar: Locator;
  readonly erro: Locator;

  constructor(page: Page) {
    this.dialogo = page.getByRole("dialog");
    this.titulo = this.dialogo.getByRole("heading");
    this.nome = this.dialogo.getByRole("textbox", { name: "Nome", exact: true });
    this.cores = this.dialogo.getByRole("radio");
    this.para = this.dialogo.getByRole("combobox", { name: "Para", exact: true });
    this.salvar = this.dialogo.getByRole("button", { name: "Salvar", exact: true });
    this.excluir = this.dialogo.getByRole("button", { name: "Excluir", exact: true });
    this.cancelar = this.dialogo.getByRole("button", {
      name: "Cancelar",
      exact: true,
    });
    this.erro = this.dialogo.getByRole("alert");
  }

  cor(nome: NomeCor): Locator {
    return this.dialogo.getByRole("radio", { name: nome, exact: true });
  }

  /** Os nomes das amostras de cor, na ordem da tela. */
  async nomesDasCores(): Promise<string[]> {
    return this.cores.evaluateAll((amostras) =>
      amostras.map((amostra) => amostra.getAttribute("aria-label") ?? ""),
    );
  }

  /** Os nomes das categorias oferecidas no "Para", na ordem da tela. */
  async destinos(): Promise<string[]> {
    return this.para
      .getByRole("option")
      .evaluateAll((opcoes) => opcoes.map((opcao) => opcao.textContent));
  }

  /**
   * Espera o diálogo sumir. Enquanto ele está na tela (inclusive na animação
   * de saída), o resto da página fica `aria-hidden`, e uma busca por papel lá
   * fora não acha nada.
   */
  async esperarFechar(): Promise<void> {
    await expect(this.dialogo).toHaveCount(0);
  }

  /** Clica em Salvar e espera o diálogo fechar. */
  async salvarEFechar(): Promise<void> {
    await this.salvar.click();
    await this.esperarFechar();
  }
}

/**
 * A tela Categorias (`/categorias`): a árvore das ativas (`list` "Categorias
 * ativas") e, abaixo, a seção recolhida das arquivadas (o botão
 * "Arquivadas (N)" mostra e esconde a `list` "Categorias arquivadas"). Cada
 * linha é um `listitem` com o nome da categoria (a subcategoria arquivada
 * sozinha, com o caminho: "Saúde › Sono"); as subcategorias ficam numa lista
 * dentro da linha da categoria. Em cada linha, o botão "Ações de <nome>"
 * abre o menu das ações que valem para ela; em cada categoria ativa, o botão
 * "Nova subcategoria".
 */
export class PaginaCategorias {
  readonly casca: Casca;
  readonly ativas: Locator;
  readonly arquivadas: Locator;
  readonly botaoArquivadas: Locator;
  readonly novaCategoria: Locator;
  readonly dialogo: DialogoCategoria;

  constructor(readonly page: Page) {
    this.casca = new Casca(page);
    this.ativas = page.getByRole("list", { name: "Categorias ativas", exact: true });
    this.arquivadas = page.getByRole("list", {
      name: "Categorias arquivadas",
      exact: true,
    });
    this.botaoArquivadas = page.getByRole("button", { name: /^Arquivadas \(\d+\)$/ });
    this.novaCategoria = page.getByRole("button", {
      name: "Nova categoria",
      exact: true,
    });
    this.dialogo = new DialogoCategoria(page);
  }

  /** A linha de uma categoria ou subcategoria (nas ativas, se a seção não for dada). */
  linha(nome: string, secao: Locator = this.ativas): Locator {
    return secao.getByRole("listitem", { name: nome, exact: true });
  }

  /** O botão "Nova subcategoria" de uma categoria ativa. */
  novaSubcategoria(categoria: string): Locator {
    return this.linha(categoria).getByRole("button", {
      name: "Nova subcategoria",
      exact: true,
    });
  }

  /** O botão que abre o menu de ações de uma linha. */
  botaoAcoes(nome: string, secao: Locator = this.ativas): Locator {
    return secao.getByRole("button", { name: `Ações de ${nome}`, exact: true });
  }

  /** O item do menu de ações aberto. */
  itemDoMenu(acao: AcaoDaLinha): Locator {
    return this.page
      .getByRole("menu")
      .getByRole("menuitem", { name: acao, exact: true });
  }

  /** Abre o menu de ações de uma linha e escolhe a ação. */
  async acao(
    nome: string,
    acao: AcaoDaLinha,
    secao: Locator = this.ativas,
  ): Promise<void> {
    await this.botaoAcoes(nome, secao).click();
    await this.itemDoMenu(acao).click();
    await expect(this.page.getByRole("menu")).toHaveCount(0);
  }

  /**
   * As linhas de uma seção, na ordem da tela, com a subcategoria depois do
   * nome da categoria dela ("Saúde › Sono"). Uma seção recolhida dá `[]`.
   */
  async arvore(secao: Locator = this.ativas): Promise<string[]> {
    if ((await secao.count()) === 0) {
      return [];
    }
    return secao.getByRole("listitem").evaluateAll((itens) =>
      itens.map((item) => {
        const nome = item.getAttribute("aria-label") ?? "";
        const pai = item.parentElement?.closest("li");
        return pai ? `${pai.getAttribute("aria-label") ?? ""} › ${nome}` : nome;
      }),
    );
  }

  /** A cor computada da amostra de cor de uma categoria. */
  async corDaAmostra(linha: Locator): Promise<string> {
    return linha
      .getByTestId("amostra-cor")
      .first()
      .evaluate((amostra) => getComputedStyle(amostra).backgroundColor);
  }

  /**
   * As cores computadas de um token da paleta no tema em vigor: `fundo`
   * (`--categoria-<cor>`) e `texto` (`--categoria-<cor>-foreground`), lidas
   * por uma sonda, no mesmo formato `rgb(...)` da amostra.
   */
  async lerToken(cor: CorDaPaleta): Promise<{ fundo: string; texto: string }> {
    return this.page.evaluate((nome) => {
      const sonda = document.createElement("div");
      sonda.style.backgroundColor = `var(--categoria-${nome})`;
      sonda.style.color = `var(--categoria-${nome}-foreground)`;
      document.body.appendChild(sonda);
      const estilo = getComputedStyle(sonda);
      const lido = { fundo: estilo.backgroundColor, texto: estilo.color };
      sonda.remove();
      return lido;
    }, cor);
  }
}
