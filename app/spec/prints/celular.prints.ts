import { expect, test, type Locator, type Page } from "@playwright/test";

import { CELULAR } from "../e2e/suporte/celular";
import { GradeHorarios } from "../e2e/suporte/GradeHorarios";
import { PaginaAnalise } from "../e2e/suporte/PaginaAnalise";
import { PaginaCategorias } from "../e2e/suporte/PaginaCategorias";
import { fixarRelogio } from "../e2e/suporte/relogio";
import { entrar } from "../e2e/suporte/sessao";

// As telas no celular (v3), no Pixel 7 emulado (412 × 839), com o usuário
// ativo da massa e "hoje" = terça, 06/10/2026, 10:00. No topo do arquivo,
// fora de qualquer `describe`, porque o aparelho troca o navegador.
test.use(CELULAR);

type Tela = {
  nome: string;
  caminho: string;
  /** O que precisa estar na tela antes do print. */
  pronta: (page: Page) => Locator;
};

const TELAS: readonly Tela[] = [
  {
    nome: "dia",
    caminho: "/dia/2026/10/6",
    pronta: (page) => new GradeHorarios(page).colunas.first(),
  },
  {
    nome: "semana",
    caminho: "/semana/2026/10/6",
    pronta: (page) => new GradeHorarios(page).colunas.last(),
  },
  {
    nome: "analise",
    caminho: "/analise/semana/2026/10/6",
    pronta: (page) => new PaginaAnalise(page).tabela,
  },
  {
    nome: "categorias",
    caminho: "/categorias",
    pronta: (page) => new PaginaCategorias(page).ativas,
  },
];

for (const tema of ["dark", "light"] as const) {
  test.describe(`tema ${tema}`, () => {
    test.use({ colorScheme: tema });

    for (const tela of TELAS) {
      test(`celular: ${tela.nome} (${tema})`, async ({ page }) => {
        await fixarRelogio(page);
        await entrar(page, tela.caminho);
        await expect(tela.pronta(page)).toBeVisible();
        await page.screenshot({
          path: `prints/celular-${tela.nome}-${tema}.png`,
          fullPage: true,
        });
      });
    }
  });
}
