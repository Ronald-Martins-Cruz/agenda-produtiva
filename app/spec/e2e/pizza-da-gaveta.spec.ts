import { expect, test, type Page } from "@playwright/test";

import { lerCor, lerTokenDaCategoria } from "./suporte/cor";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A pizza do planejado na gaveta da Agenda (escopo v2 §4), sobre a massa da
// Análise (api/sql/teste/050-analise.sql), com "hoje" = terça, 06/10/2026.
// A parte é o valor da fatia sobre o planejado do período, arredondada:
//   semana de 04 a 10/10: Carreira 100 (88%), FAR 5 (4%), Saúde 9 (8%), de 114;
//   terça, 06/10: Carreira 30 (91%), Saúde 3 (9%), de 33;
//   novembro (a semana de 01 a 07/11): nada.
// O cenário da criação altera tarefas: a massa é restaurada antes de cada
// cenário e no fim do arquivo.
const USUARIO_ANALISE = {
  email: "usuario.analise@example.com",
  senha: "senha-correta",
} as const;

const SEX_09 = "sexta-feira, 9 de outubro de 2026";

const PLANEJADO_DA_SEMANA = [
  "Carreira: 100 pontos, 88%",
  "FAR: 5 pontos, 4%",
  "Saúde: 9 pontos, 8%",
] as const;

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

/** Entra como o usuário da Análise numa agenda. */
async function entrarNaAgenda(page: Page, caminho: string) {
  return entrar(page, caminho, USUARIO_ANALISE);
}

test.describe("a pizza do planejado na gaveta", () => {
  test("na Semana, no painel Produtividade, abaixo dos pontos, a pizza do planejado por categoria, em pontos, com a legenda e o rótulo do período", async ({
    page,
  }) => {
    const casca = await entrarNaAgenda(page, "/semana/2026/10/6");
    const pizza = casca.gaveta.planejado;

    // Na gaveta, as fatias não abrem detalhe: são só imagens.
    await pizza.esperarMarcas("img", PLANEJADO_DA_SEMANA);
    await expect(pizza.texto("Planejado · 4–10 out.")).toHaveAttribute(
      "title",
      "Todas as tarefas da semana, inclusive as futuras.",
    );
    await expect(pizza.itensDaLegenda()).toHaveText([
      "Carreira100",
      "FAR5",
      "Saúde9",
    ]);

    // A cor é a da categoria, e o vão entre as fatias é o fundo da gaveta.
    expect(await pizza.cores(pizza.marca("Saúde: 9 pontos, 8%"))).toEqual({
      preenchimento: (await lerTokenDaCategoria(page, "verde")).fundo,
      contorno: await lerCor(page, "var(--superficie)"),
    });

    // Dentro do painel Produtividade (recolhe com ele, escopo v3.2 §4.3),
    // abaixo do percentual, da barra e dos pontos.
    const produtividade = new Produtividade(page);
    await expect(
      produtividade.painel.getByRole("figure", { name: /^Planejado · / }),
    ).toBeVisible();
    const pontos = await produtividade.pontosDoPainel.boundingBox();
    const caixa = await pizza.figura.boundingBox();
    expect(caixa?.y).toBeGreaterThan((pontos?.y ?? 0) + (pontos?.height ?? 0) - 1);
  });

  test("a pizza acompanha a troca de visão e de data, e sem tarefas no período diz isso em texto", async ({
    page,
  }) => {
    const casca = await entrarNaAgenda(page, "/semana/2026/10/6");
    const { cabecalho, gaveta } = casca;
    await gaveta.planejado.esperarMarcas("img", PLANEJADO_DA_SEMANA);

    for (let semana = 0; semana < 4; semana += 1) {
      await cabecalho.proximo.click();
    }
    await casca.esperarCaminho("/semana/2026/11/3");
    await expect(gaveta.planejado.texto("Nenhuma tarefa neste período.")).toBeVisible();
    await expect(gaveta.planejado.marcas).toHaveCount(0);

    await cabecalho.hoje.click();
    await cabecalho.escolherVisao("Dia");
    await expect(gaveta.planejado.texto("Planejado · 6 out.")).toHaveAttribute(
      "title",
      "Todas as tarefas do dia, inclusive as futuras.",
    );
    await gaveta.planejado.esperarMarcas("img", [
      "Carreira: 30 pontos, 91%",
      "Saúde: 3 pontos, 9%",
    ]);
  });

  test("criar uma tarefa atualiza a pizza, como o painel", async ({ page }) => {
    const casca = await entrarNaAgenda(page, "/semana/2026/10/6");
    const pizza = casca.gaveta.planejado;
    await pizza.esperarMarcas("img", PLANEJADO_DA_SEMANA);

    await new GradeHorarios(page).clicarNaFaixa(SEX_09);
    await new PopoverCriacao(page).criar("Consulta no dentista");

    // A tarefa vai para a categoria padrão dos testes (Saúde › Alimentação):
    // Saúde ganha os 5 pontos do peso padrão, 14 de 119.
    await pizza.esperarMarcas("img", [
      "Carreira: 100 pontos, 84%",
      "FAR: 5 pontos, 4%",
      "Saúde: 14 pontos, 12%",
    ]);
    // A de sexta ainda não terminou: o painel continua em 47 de 57.
    await expect(new Produtividade(page).pontosDoPainel).toHaveText(
      "47 de 57 pontos",
    );
  });
});
