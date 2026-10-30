import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Confere que nada rola na horizontal dentro do painel principal (o
 * `main`): nem ele nem nenhum contêiner com rolagem dentro dele tem conteúdo
 * mais largo que a própria caixa. É o complemento do `semRolagemHorizontal`
 * (`celular.ts`), que mede só o documento: a Análise e Categorias rolam
 * dentro de um contêiner do painel (`overflow-auto`), e uma tabela ou um
 * campo largo demais rolaria ali sem o documento passar da janela. A
 * mensagem diz quem rola e quanto. Chame depois que a tela carregou.
 *
 * `exceto` é o contêiner que rola para o lado de propósito (o quadro do
 * Backlog, fase 51): ele fica de fora, e o que está dentro dele, não.
 */
export async function semRolagemHorizontalNoPainel(
  page: Page,
  exceto?: Locator,
): Promise<void> {
  const ignorado = exceto === undefined ? null : await exceto.elementHandle();
  const rolam = await page.getByRole("main").evaluate(async (main, fora) => {
    await document.fonts.ready;
    return [main, ...Array.from(main.querySelectorAll("*"))]
      .filter((elemento) => {
        const { overflowX } = getComputedStyle(elemento);
        return (
          elemento !== fora &&
          (overflowX === "auto" || overflowX === "scroll") &&
          elemento.scrollWidth > elemento.clientWidth
        );
      })
      .map(
        (elemento) =>
          `${elemento.tagName.toLowerCase()}.${elemento.getAttribute("class") ?? ""}: ${String(elemento.scrollWidth)} px numa caixa de ${String(elemento.clientWidth)} px`,
      );
  }, ignorado);
  expect(rolam, "o painel rola na horizontal").toEqual([]);
}
