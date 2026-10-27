import { expect, test } from "@playwright/test";

import { Casca } from "./suporte/Casca";
import { PaginaLogin } from "./suporte/PaginaLogin";
import { fixarRelogio } from "./suporte/relogio";
import { entrar, USUARIO_ATIVO } from "./suporte/sessao";

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

test("entra com e-mail e senha certos e chega à semana de hoje", async ({
  page,
}) => {
  const login = new PaginaLogin(page);
  await login.abrir();

  await login.entrar(USUARIO_ATIVO.email, USUARIO_ATIVO.senha);

  const casca = new Casca(page);
  await casca.esperarCaminho("/semana/2026/10/6");
  await expect(casca.cabecalho.titulo).toHaveText("outubro de 2026");
  await expect(casca.cabecalho.avatar).toHaveText("U");
});

test("recusa a senha errada com o erro em texto e continua no login", async ({
  page,
}) => {
  const login = new PaginaLogin(page);
  await login.abrir();

  await login.entrar(USUARIO_ATIVO.email, "senha-errada");

  await expect(login.erro).toHaveText("E-mail ou senha incorretos.");
  await expect(page).toHaveURL((url) => url.pathname === "/login");
  await expect(login.botaoEntrar).toBeEnabled();
});

test("rota protegida sem sessão vai ao login e, depois de entrar, volta a ela", async ({
  page,
}) => {
  await page.goto("/dia/2026/12/25");

  const login = new PaginaLogin(page);
  await expect(page).toHaveURL((url) => url.pathname === "/login");
  await login.entrar(USUARIO_ATIVO.email, USUARIO_ATIVO.senha);

  const casca = new Casca(page);
  await casca.esperarCaminho("/dia/2026/12/25");
  await expect(casca.cabecalho.titulo).toHaveText("25 de dezembro de 2026");
});

for (const { caso, volta } of [
  { caso: "outro site", volta: "//exemplo.com" },
  { caso: "o próprio login", volta: "/login?volta=/dia/2026/12/25" },
]) {
  test(`?volta= apontando para ${caso} leva, depois de entrar, à semana de hoje`, async ({
    page,
  }) => {
    await page.goto(`/login?${new URLSearchParams({ volta }).toString()}`);

    await new PaginaLogin(page).entrar(
      USUARIO_ATIVO.email,
      USUARIO_ATIVO.senha,
    );

    const casca = new Casca(page);
    await expect(page).toHaveURL(
      (url) =>
        url.hostname === "localhost" && url.pathname === "/semana/2026/10/6",
    );
    await expect(casca.cabecalho.titulo).toHaveText("outubro de 2026");
  });
}

test("a raiz leva à semana de hoje", async ({ page }) => {
  const casca = await entrar(page, "/");

  await casca.esperarCaminho("/semana/2026/10/6");
});

test("Sair no menu do avatar volta ao login e encerra a sessão", async ({
  page,
}) => {
  const casca = await entrar(page, "/dia/2026/10/6");

  await casca.cabecalho.sair();

  const login = new PaginaLogin(page);
  await expect(page).toHaveURL((url) => url.pathname === "/login");
  await expect(login.botaoEntrar).toBeVisible();

  await page.goto("/semana/2026/10/6");
  await expect(page).toHaveURL((url) => url.pathname === "/login");
  await expect(login.botaoEntrar).toBeVisible();
});
