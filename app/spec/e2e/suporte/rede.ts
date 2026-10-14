import type { Page, Request } from "@playwright/test";

export type RespostaSegura = {
  /** Resolve quando o primeiro pedido preso chega à rota (já saiu do navegador). */
  pedido: Promise<Request>;
  /** Solta os pedidos presos: eles seguem para a API e a resposta chega à tela. */
  liberar: () => void;
};

/**
 * Segura os pedidos `metodo` cujo endereço casa com `padrao` (glob do
 * `page.route`) até `liberar()`, para o spec agir na tela com a operação
 * ainda pendente. Os pedidos de outro método passam direto, e os que chegam
 * depois de `liberar()` também.
 */
export async function segurarResposta(
  page: Page,
  padrao: string,
  metodo: string,
): Promise<RespostaSegura> {
  let liberar: () => void = () => undefined;
  const liberado = new Promise<void>((resolver) => {
    liberar = resolver;
  });
  let avisar: (requisicao: Request) => void = () => undefined;
  const pedido = new Promise<Request>((resolver) => {
    avisar = resolver;
  });
  await page.route(padrao, async (rota) => {
    if (rota.request().method() === metodo) {
      avisar(rota.request());
      await liberado;
    }
    await rota.continue();
  });
  return { pedido, liberar };
}

/**
 * O próximo `PATCH /tarefas/:id` que sair do navegador, para conferir o
 * corpo (`postDataJSON()`): a página de edição manda só o que mudou.
 */
export function proximoPatch(page: Page): Promise<Request> {
  return page.waitForRequest(
    (pedido) =>
      pedido.method() === "PATCH" && /\/tarefas\/\d+$/.test(pedido.url()),
  );
}

/**
 * O próximo `POST /tarefas` que sair do navegador, para conferir o corpo
 * (`postDataJSON()`): o término vai junto com a hora. Crie a promessa antes
 * do clique.
 */
export function proximoPost(page: Page): Promise<Request> {
  return page.waitForRequest(
    (pedido) => pedido.method() === "POST" && /\/tarefas$/.test(pedido.url()),
  );
}
