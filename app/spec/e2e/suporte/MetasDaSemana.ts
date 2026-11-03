import { expect, type Locator, type Page } from "@playwright/test";

import { lerPortas } from "./portas";

/**
 * Confere que nada rola na horizontal dentro de `raiz` (na fase 60, a folha
 * da gaveta no compacto): nem ela nem nenhum contêiner com rolagem dentro
 * dela tem conteúdo mais largo que a própria caixa. É o
 * `semRolagemHorizontalNoPainel` (`painel.ts`) para fora do `main`: o `nav`
 * da gaveta é `overflow-y-auto` (e por isso `overflow-x: auto`), e um
 * conteúdo largo demais rolaria nele sem o documento passar da janela. A
 * mensagem diz quem rola e quanto.
 */
export async function semRolagemHorizontalDentro(raiz: Locator): Promise<void> {
  const rolam = await raiz.evaluate(async (elementoRaiz) => {
    await document.fonts.ready;
    return [elementoRaiz, ...Array.from(elementoRaiz.querySelectorAll("*"))]
      .filter((elemento) => {
        const { overflowX } = getComputedStyle(elemento);
        return (
          (overflowX === "auto" || overflowX === "scroll") &&
          elemento.scrollWidth > elemento.clientWidth
        );
      })
      .map(
        (elemento) =>
          `${elemento.tagName.toLowerCase()}.${elemento.getAttribute("class") ?? ""}: ${String(elemento.scrollWidth)} px numa caixa de ${String(elemento.clientWidth)} px`,
      );
  });
  expect(rolam, "rola na horizontal").toEqual([]);
}

/**
 * A seção "Metas da semana" da gaveta da Agenda (fase 60), abaixo do painel
 * Produtividade (page object `Produtividade`): uma região recolhível, com o
 * mesmo cabeçalho (o botão "Metas da semana", com `aria-expanded`, e a seta).
 * Só existe na Agenda; no compacto, fica na folha da gaveta.
 *
 * As metas da semana exibida vêm uma por linha (`listitem`), na ordem da API
 * (as semanais e depois as fixas): o alvo ("FAR › Habilidades sociais", com
 * o quadradinho da cor, ou "Todas as tarefas"), o veredito à direita ("✓",
 * "✗" ou "Sem tarefas"; nada em andamento), a barrinha (`progressbar`, com o
 * quanto do valor o número cobre) e o número ("2 de 3 vezes", "72% de 80%",
 * "6 h 30 de 10 h"; na fixa, com o fim: "76% de 80% · até 31/12"). Sem metas,
 * "Nenhuma meta nesta semana."; com a carga falhando, "Não foi possível
 * carregar as metas.".
 */
export class MetasDaSemana {
  readonly secao: Locator;
  /** O cabeçalho da seção, que a recolhe e a mostra. */
  readonly alternar: Locator;
  /** Uma linha por meta. */
  readonly linhas: Locator;

  constructor(readonly page: Page) {
    this.secao = page
      .getByRole("navigation", { name: "Gaveta de navegação" })
      .getByRole("region", { name: "Metas da semana", exact: true });
    this.alternar = this.secao.getByRole("button", {
      name: "Metas da semana",
      exact: true,
    });
    this.linhas = this.secao.getByRole("listitem");
  }

  /** A linha da meta de um alvo ("FAR › Habilidades sociais", "Todas as tarefas"). */
  linha(alvo: string): Locator {
    return this.linhas.filter({
      has: this.page.getByText(alvo, { exact: true }),
    });
  }

  /** Um texto da linha de um alvo, inteiro ("1 de 3 vezes", "✓", "Sem tarefas"). */
  naLinha(alvo: string, texto: string): Locator {
    return this.linha(alvo).getByText(texto, { exact: true });
  }

  /** A barrinha da linha de um alvo. */
  barra(alvo: string): Locator {
    return this.linha(alvo).getByRole("progressbar");
  }

  /** Um texto da seção, inteiro ("Nenhuma meta nesta semana."). */
  texto(texto: string): Locator {
    return this.secao.getByText(texto, { exact: true });
  }
}

/** Uma categoria como o `GET /categorias` a dá, só com o que os specs usam. */
type CategoriaCrua = { id: number; nome: string; subcategorias?: CategoriaCrua[] };
type Resposta = { ok: boolean; status: number; corpo: unknown };

/** O que pede o `POST /metas`, com o alvo pelo nome (`null`: todas as tarefas). */
export type NovaMeta = {
  alvo: string | null;
  medida: "produtividade" | "vezes" | "horas";
  /** Na unidade gravada: percentual, vezes ou minutos. */
  valor: number;
} & ({ periodo: "semanal" } | { periodo: "fixo"; de: string; ate: string });

/**
 * As metas pela API, de dentro da página, com a sessão de quem entrou (o
 * `fetch` do app): os cenários do painel montam as metas que precisam, sem
 * depender da tela Metas. Chame depois de `entrar`, e recarregue a tela
 * depois. A massa restaurada (`restaurarMassa`) apaga as metas.
 */
export class MetasPelaApi {
  private readonly base = `http://localhost:${String(lerPortas().api)}`;

  constructor(private readonly page: Page) {}

  private async pedir(
    caminho: string,
    metodo = "GET",
    corpo?: unknown,
  ): Promise<unknown> {
    const resposta: Resposta = await this.page.evaluate(
      async ({ url, metodo, corpo }) => {
        const res = await fetch(url, {
          method: metodo,
          credentials: "include",
          headers:
            corpo === undefined ? {} : { "Content-Type": "application/json" },
          body: corpo === undefined ? null : JSON.stringify(corpo),
        });
        const texto = await res.text();
        return {
          ok: res.ok,
          status: res.status,
          corpo: texto === "" ? null : (JSON.parse(texto) as unknown),
        };
      },
      { url: `${this.base}${caminho}`, metodo, corpo },
    );
    if (!resposta.ok) {
      throw new Error(
        `${metodo} ${caminho} respondeu ${String(resposta.status)}: ${JSON.stringify(resposta.corpo)}`,
      );
    }
    return resposta.corpo;
  }

  /** O id da categoria ou subcategoria com o nome, na árvore de quem entrou. */
  async idDaCategoria(nome: string): Promise<number> {
    const arvore = (await this.pedir("/categorias")) as CategoriaCrua[];
    const achada = arvore
      .flatMap((categoria) => [categoria, ...(categoria.subcategorias ?? [])])
      .find((categoria) => categoria.nome === nome);
    if (achada === undefined) {
      throw new Error(`Categoria não encontrada: ${nome}`);
    }
    return achada.id;
  }

  /** Cria a meta com o `hoje` dado (a semanal começa no domingo dele); devolve o id. */
  async criar(meta: NovaMeta, hoje: string): Promise<number> {
    const categoriaId =
      meta.alvo === null ? null : await this.idDaCategoria(meta.alvo);
    const datas =
      meta.periodo === "fixo" ? { de: meta.de, ate: meta.ate } : {};
    const criada = (await this.pedir(`/metas?hoje=${hoje}`, "POST", {
      categoriaId,
      medida: meta.medida,
      periodo: meta.periodo,
      valor: meta.valor,
      ...datas,
    })) as { id: number };
    return criada.id;
  }

  /** Muda o valor da semanal, desde o domingo da semana de `hoje`. */
  async mudarValor(id: number, valor: number, hoje: string): Promise<void> {
    await this.pedir(`/metas/${String(id)}?hoje=${hoje}`, "PATCH", { valor });
  }
}
