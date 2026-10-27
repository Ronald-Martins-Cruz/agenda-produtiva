import { expect, test } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

import { PaginaLogin } from "./suporte/PaginaLogin";
import { lerPortas } from "./suporte/portas";
import { fixarRelogio } from "./suporte/relogio";
import { USUARIO_ATIVO } from "./suporte/sessao";

// O acesso pelo celular (design §7): o app chama a API no host da página, e
// o Vite só aceita os hosts de HOSTS_PERMITIDOS (o playwright.config.ts passa
// ".ts.net", como o README sugere). O caminho de sempre (localhost) é a
// suíte inteira que prova.

const portas = lerPortas();
const raizDoApp = new URL("../../", import.meta.url);

/** O que falta e onde, na tela e no console, quando o app sobe sem a porta. */
const AVISO_SEM_PORTA = /VITE_API_PORTA.*app\/\.env\.development/;

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

test("aberto por outro host, o app chama a API nesse mesmo host", async ({
  page,
}) => {
  // 127.0.0.1 faz o papel do <maquina>.<tailnet>.ts.net: a resposta falha
  // (a ORIGIN do .env.test só tem localhost), mas o que se afirma é o endereço.
  await page.goto(`http://127.0.0.1:${portas.app}/login`);
  const login = new PaginaLogin(page);
  await expect(login.botaoEntrar).toBeVisible();

  const pedido = page.waitForRequest(
    (requisicao) =>
      requisicao.method() === "POST" &&
      new URL(requisicao.url()).pathname === "/login",
  );
  await login.entrar(USUARIO_ATIVO.email, USUARIO_ATIVO.senha);

  expect((await pedido).url()).toBe(`http://127.0.0.1:${portas.api}/login`);
});

test("o Vite atende um host da tailnet e recusa um host de fora", async ({
  request,
}) => {
  const daTailnet = await request.get("/", {
    headers: { Host: "agenda.ts.net" },
  });
  expect(daTailnet.status()).toBe(200);

  const deFora = await request.get("/", {
    headers: { Host: "outra.exemplo.com" },
  });
  expect(deFora.status()).toBe(403);
});

test("sem VITE_API_PORTA, o login diz o que falta e onde, e o console também", async ({
  page,
}) => {
  // Um segundo Vite, sem arquivo .env nenhum (envDir: false), numa porta
  // livre e com o cache de dependências só dele, para não mexer no Vite da
  // suíte. A primeira vez otimiza as dependências do zero.
  test.setTimeout(120_000);
  const semPorta = await createServer({
    configFile: fileURLToPath(new URL("vite.config.ts", raizDoApp)),
    root: fileURLToPath(raizDoApp),
    envDir: false,
    cacheDir: fileURLToPath(new URL("node_modules/.vite-sem-porta", raizDoApp)),
    logLevel: "silent",
    server: { host: "127.0.0.1", port: 0, strictPort: true, watch: null },
  });
  try {
    await semPorta.listen();
    const endereco = semPorta.resolvedUrls?.local[0];
    if (endereco === undefined) {
      throw new Error("O Vite sem a porta não disse onde escuta");
    }
    const errosDoConsole: string[] = [];
    page.on("console", (mensagem) => {
      if (mensagem.type() === "error") {
        errosDoConsole.push(mensagem.text());
      }
    });

    await page.goto(new URL("login", endereco).href);

    await expect(page.getByText(AVISO_SEM_PORTA)).toBeVisible({
      timeout: 90_000,
    });
    expect(errosDoConsole.join("\n")).toMatch(AVISO_SEM_PORTA);
  } finally {
    await semPorta.close();
  }
});
