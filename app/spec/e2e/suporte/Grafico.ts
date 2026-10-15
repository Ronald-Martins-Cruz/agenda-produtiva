import { expect, type Locator } from "@playwright/test";

/** O papel de uma fatia ou de um segmento: `button` quando o clique abre o detalhe. */
export type PapelDaMarca = "img" | "button";

/** A cor de preenchimento e a do contorno (o vão) de uma marca, computadas. */
export type CoresDaMarca = { preenchimento: string; contorno: string };

/**
 * Um gráfico da tela (uma pizza ou as barras), achado pela `figure` com a
 * legenda dele ("Planejado · 4–10 out."), que tem o detalhe no `title`:
 * - as marcas: cada fatia da pizza e cada segmento das barras tem nome
 *   acessível ("Saúde: 9 pontos, 8%"; "Carreira, dom 4: 20 pontos") e o
 *   papel `img`, ou `button` quando o clique abre o detalhe;
 * - a legenda, fora do desenho, em texto (uma `list` com um item por
 *   categoria ou subcategoria);
 * - nas barras, os rótulos das colunas e as marcas do eixo vertical, em
 *   texto no próprio desenho;
 * - o texto do gráfico vazio;
 * - o tooltip, que aparece ao passar o mouse numa marca, com o mesmo texto
 *   do nome dela.
 */
export class Grafico {
  readonly legenda: Locator;

  constructor(readonly figura: Locator) {
    this.legenda = figura.getByRole("list");
  }

  /** As marcas (fatias ou segmentos), na ordem do desenho. */
  get marcas(): Locator {
    return this.figura.getByRole("img").or(this.figura.getByRole("button"));
  }

  /** Uma marca pelo nome acessível exato. */
  marca(nome: string): Locator {
    return this.figura
      .getByRole("img", { name: nome, exact: true })
      .or(this.figura.getByRole("button", { name: nome, exact: true }));
  }

  /**
   * Confere as marcas, na ordem do desenho, e o papel de todas: `button`
   * quando o clique abre o detalhe, `img` quando não.
   */
  async esperarMarcas(
    papel: PapelDaMarca,
    nomes: readonly string[],
  ): Promise<void> {
    await expect
      .poll(async () =>
        Promise.all(
          (await this.marcas.all()).map(async (marca) => ({
            nome: await marca.getAttribute("aria-label"),
            papel: await marca.getAttribute("role"),
          })),
        ),
      )
      .toEqual(nomes.map((nome) => ({ nome, papel })));
  }

  /** O preenchimento e o contorno computados de uma marca. */
  async cores(marca: Locator): Promise<CoresDaMarca> {
    return marca.evaluate((elemento) => {
      const estilo = getComputedStyle(elemento);
      return { preenchimento: estilo.fill, contorno: estilo.stroke };
    });
  }

  /** Os itens da legenda, de cima para baixo. */
  itensDaLegenda(): Locator {
    return this.legenda.getByRole("listitem");
  }

  /** Nas barras: os rótulos das colunas que casam com `padrao`, da esquerda para a direita. */
  rotulosDasColunas(padrao: RegExp): Locator {
    return this.figura.getByText(padrao);
  }

  /** Um texto exato dentro do gráfico (o vazio, o tooltip, uma marca do eixo). */
  texto(texto: string): Locator {
    return this.figura.getByText(texto, { exact: true });
  }
}
