import { expect, type Page } from "@playwright/test";

/**
 * Confere que nada rola na horizontal dentro do painel principal (o
 * `main`): nem ele nem nenhum contêiner com rolagem dentro dele tem conteúdo
 * mais largo que a própria caixa. É o complemento do `semRolagemHorizontal`
 * (`celular.ts`), que mede só o documento: a Análise e Categorias rolam
 * dentro de um contêiner do painel (`overflow-auto`), e uma tabela ou um
 * campo largo demais rolaria ali sem o documento passar da janela. A
 * mensagem diz quem rola e quanto. Chame depois que a tela carregou.
 */
export async function semRolagemHorizontalNoPainel(page: Page): Promise<void> {
  const rolam = await page.getByRole("main").evaluate(async (main) => {
    await document.fonts.ready;
    return [main, ...Array.from(main.querySelectorAll("*"))]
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
  expect(rolam, "o painel rola na horizontal").toEqual([]);
}
