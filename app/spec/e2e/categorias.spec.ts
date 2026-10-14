import { expect, test } from "@playwright/test";

import { contraste, luminancia } from "./suporte/cor";
import { restaurarMassa } from "./suporte/massa";
import {
  CORES_DA_PALETA,
  NOMES_DAS_CORES,
  PaginaCategorias,
  type CorDaPaleta,
} from "./suporte/PaginaCategorias";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A massa dá ao usuário ativo a lista inicial (api/sql/teste/007-categorias.sql):
// Saúde (verde), FAR (rosa) e Carreira (azul), com as subcategorias. A API
// devolve a árvore em ordem de pt-BR, nos dois níveis. Os cenários alteram
// as categorias: cada um começa da massa, e o arquivo a devolve no fim.
const LISTA_INICIAL = [
  "Carreira",
  "Carreira › Concursos",
  "Carreira › Faculdade",
  "Carreira › Trabalho",
  "FAR",
  "FAR › Aparência",
  "FAR › Habilidades sociais",
  "Saúde",
  "Saúde › Alimentação",
  "Saúde › Atividade física",
  "Saúde › Sono",
  "Saúde › Tratamento da dor",
];

/** 40 caracteres: o máximo do nome (`NOME_CATEGORIA_MAXIMO`). */
const NOME_COM_40 = "Leituras e estudos para o fim de semana!";

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

async function abrir(page: Parameters<typeof entrar>[0]): Promise<PaginaCategorias> {
  await entrar(page, "/categorias");
  const pagina = new PaginaCategorias(page);
  await expect(pagina.casca.cabecalho.titulo).toHaveText("Categorias");
  await expect(pagina.ativas).toBeVisible();
  return pagina;
}

/** Confere que a amostra da categoria tem a cor do token da paleta, no tema em vigor. */
async function esperarCor(
  pagina: PaginaCategorias,
  categoria: string,
  cor: CorDaPaleta,
): Promise<void> {
  const { fundo } = await pagina.lerToken(cor);
  expect(fundo).not.toBe("rgba(0, 0, 0, 0)");
  await expect
    .poll(() => pagina.corDaAmostra(pagina.linha(categoria)))
    .toBe(fundo);
}

test.describe("a árvore", () => {
  test("mostra a lista inicial em árvore, na ordem da API, com a cor de cada categoria e sem arquivadas", async ({
    page,
  }) => {
    const pagina = await abrir(page);

    await expect.poll(() => pagina.arvore()).toEqual(LISTA_INICIAL);
    await esperarCor(pagina, "Saúde", "verde");
    await esperarCor(pagina, "FAR", "rosa");
    await esperarCor(pagina, "Carreira", "azul");
    await expect(pagina.botaoArquivadas).toHaveCount(0);
  });

  test("cada linha oferece as ações que valem para ela", async ({ page }) => {
    const pagina = await abrir(page);

    await pagina.botaoAcoes("Saúde").click();
    const menu = page.getByRole("menu");
    await expect(menu.getByRole("menuitem")).toHaveText([
      "Renomear",
      "Trocar a cor",
      "Arquivar",
      "Excluir",
    ]);
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);

    await pagina.botaoAcoes("Sono").click();
    await expect(menu.getByRole("menuitem")).toHaveText([
      "Renomear",
      "Mover",
      "Arquivar",
      "Excluir",
    ]);
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);

    await expect(pagina.novaSubcategoria("Saúde")).toBeVisible();
    await expect(pagina.novaSubcategoria("Sono")).toHaveCount(0);
  });
});

test.describe("criar", () => {
  test("cria uma categoria com a primeira cor livre já escolhida, outra com a cor escolhida, e uma subcategoria", async ({
    page,
  }) => {
    const pagina = await abrir(page);
    const { dialogo } = pagina;

    await pagina.novaCategoria.click();
    await expect(dialogo.titulo).toHaveText("Nova categoria");
    expect(await dialogo.nomesDasCores()).toEqual([...NOMES_DAS_CORES]);
    // Verde, rosa e azul estão em uso: a primeira livre é a vermelha.
    await expect(dialogo.cor("Vermelho")).toBeChecked();
    await dialogo.nome.fill("Lazer");
    await dialogo.salvarEFechar();

    await expect
      .poll(() => pagina.arvore())
      .toEqual([...LISTA_INICIAL.slice(0, 7), "Lazer", ...LISTA_INICIAL.slice(7)]);
    await esperarCor(pagina, "Lazer", "vermelho");

    await pagina.novaCategoria.click();
    await expect(dialogo.cor("Laranja")).toBeChecked();
    await dialogo.nome.fill("Finanças");
    await dialogo.cor("Turquesa").click();
    await expect(dialogo.cor("Turquesa")).toBeChecked();
    await dialogo.salvarEFechar();
    await esperarCor(pagina, "Finanças", "turquesa");

    await pagina.novaSubcategoria("Lazer").click();
    await expect(dialogo.titulo).toHaveText("Nova subcategoria em Lazer");
    await expect(dialogo.cores).toHaveCount(0);
    await dialogo.nome.fill("Cinema");
    await dialogo.salvarEFechar();

    await expect
      .poll(() => pagina.arvore())
      .toEqual([
        ...LISTA_INICIAL.slice(0, 7),
        "Finanças",
        "Lazer",
        "Lazer › Cinema",
        ...LISTA_INICIAL.slice(7),
      ]);
  });

  test("nome vazio, só com espaços ou com mais de 40 caracteres não salva", async ({
    page,
  }) => {
    const pagina = await abrir(page);
    const { dialogo } = pagina;
    expect(NOME_COM_40).toHaveLength(40);

    await pagina.novaCategoria.click();
    await expect(dialogo.salvar).toBeDisabled();
    await dialogo.nome.fill("   ");
    await expect(dialogo.salvar).toBeDisabled();

    await dialogo.nome.fill(`${NOME_COM_40}x`);
    await expect(dialogo.salvar).toBeDisabled();
    await expect(dialogo.erro).toHaveText("O nome tem no máximo 40 caracteres.");

    await dialogo.nome.fill(NOME_COM_40);
    await expect(dialogo.erro).toHaveCount(0);
    await dialogo.salvarEFechar();
    await expect(pagina.linha(NOME_COM_40)).toBeVisible();
  });

  test("nome repetido é recusado com a mensagem da API, junto do campo", async ({
    page,
  }) => {
    const pagina = await abrir(page);
    const { dialogo } = pagina;

    await pagina.novaCategoria.click();
    await dialogo.nome.fill("saúde");
    await dialogo.salvar.click();
    await expect(dialogo.erro).toHaveText('Já existe uma categoria chamada "Saúde".');
    await expect(dialogo.nome).toHaveValue("saúde");
    await dialogo.cancelar.click();
    await dialogo.esperarFechar();

    await pagina.acao("Sono", "Renomear");
    await dialogo.nome.fill("alimentação");
    await dialogo.salvar.click();
    await expect(dialogo.erro).toHaveText(
      '"Saúde" já tem uma subcategoria chamada "Alimentação".',
    );
    await dialogo.cancelar.click();
    await dialogo.esperarFechar();

    await expect.poll(() => pagina.arvore()).toEqual(LISTA_INICIAL);
  });
});

test.describe("editar", () => {
  test("renomeia uma subcategoria e uma categoria, e a árvore segue a ordem da API", async ({
    page,
  }) => {
    const pagina = await abrir(page);
    const { dialogo } = pagina;

    await pagina.acao("Trabalho", "Renomear");
    await expect(dialogo.titulo).toHaveText('Renomear "Trabalho"');
    await expect(dialogo.nome).toHaveValue("Trabalho");
    await dialogo.nome.fill("Emprego");
    await dialogo.salvarEFechar();

    await pagina.acao("FAR", "Renomear");
    await dialogo.nome.fill("Relacionamentos");
    await dialogo.salvarEFechar();

    await expect
      .poll(() => pagina.arvore())
      .toEqual([
        "Carreira",
        "Carreira › Concursos",
        "Carreira › Emprego",
        "Carreira › Faculdade",
        "Relacionamentos",
        "Relacionamentos › Aparência",
        "Relacionamentos › Habilidades sociais",
        ...LISTA_INICIAL.slice(7),
      ]);
  });

  test("troca a cor de uma categoria", async ({ page }) => {
    const pagina = await abrir(page);
    const { dialogo } = pagina;

    await pagina.acao("Saúde", "Trocar a cor");
    await expect(dialogo.titulo).toHaveText('Cor de "Saúde"');
    await expect(dialogo.cor("Verde")).toBeChecked();
    await dialogo.cor("Roxo").click();
    await dialogo.salvarEFechar();

    await esperarCor(pagina, "Saúde", "roxo");
    await pagina.acao("Saúde", "Trocar a cor");
    await expect(dialogo.cor("Roxo")).toBeChecked();
  });

  test("move uma subcategoria para outra categoria ativa", async ({ page }) => {
    const pagina = await abrir(page);
    const { dialogo } = pagina;

    await pagina.acao("FAR", "Arquivar");
    await expect(pagina.linha("FAR")).toHaveCount(0);

    await pagina.acao("Concursos", "Mover");
    await expect(dialogo.titulo).toHaveText('Mover "Concursos"');
    // Nem a categoria de agora (Carreira) nem a arquivada (FAR).
    expect(await dialogo.destinos()).toEqual(["Saúde"]);
    await dialogo.para.selectOption("Saúde");
    await dialogo.salvarEFechar();

    await expect
      .poll(() => pagina.arvore())
      .toEqual([
        "Carreira",
        "Carreira › Faculdade",
        "Carreira › Trabalho",
        "Saúde",
        "Saúde › Alimentação",
        "Saúde › Atividade física",
        "Saúde › Concursos",
        "Saúde › Sono",
        "Saúde › Tratamento da dor",
      ]);
  });
});

test.describe("arquivar", () => {
  test("arquivar uma categoria leva as subcategorias para as arquivadas, recolhidas, e desarquivar as devolve", async ({
    page,
  }) => {
    const pagina = await abrir(page);

    await pagina.acao("FAR", "Arquivar");
    await expect
      .poll(() => pagina.arvore())
      .toEqual([...LISTA_INICIAL.slice(0, 4), ...LISTA_INICIAL.slice(7)]);
    await expect(pagina.botaoArquivadas).toHaveText("Arquivadas (3)");
    await expect(pagina.botaoArquivadas).toHaveAttribute("aria-expanded", "false");
    await expect(pagina.arquivadas).toBeHidden();

    await pagina.botaoArquivadas.click();
    await expect(pagina.botaoArquivadas).toHaveAttribute("aria-expanded", "true");
    await expect
      .poll(() => pagina.arvore(pagina.arquivadas))
      .toEqual(["FAR", "FAR › Aparência", "FAR › Habilidades sociais"]);
    await expect
      .poll(() => pagina.corDaAmostra(pagina.linha("FAR", pagina.arquivadas)))
      .toBe((await pagina.lerToken("rosa")).fundo);

    await pagina.acao("FAR", "Desarquivar", pagina.arquivadas);
    await expect.poll(() => pagina.arvore()).toEqual(LISTA_INICIAL);
    await expect(pagina.botaoArquivadas).toHaveCount(0);
  });

  test("a subcategoria arquivada sozinha aparece nas arquivadas com o caminho, e desarquivá-la sob uma categoria arquivada é recusado na linha", async ({
    page,
  }) => {
    const pagina = await abrir(page);

    await pagina.acao("Sono", "Arquivar");
    await expect(pagina.botaoArquivadas).toHaveText("Arquivadas (1)");
    await pagina.botaoArquivadas.click();
    await expect.poll(() => pagina.arvore(pagina.arquivadas)).toEqual(["Saúde › Sono"]);

    await pagina.acao("Saúde", "Arquivar");
    await expect(pagina.botaoArquivadas).toHaveText("Arquivadas (5)");
    await expect
      .poll(() => pagina.arvore(pagina.arquivadas))
      .toEqual([
        "Saúde",
        "Saúde › Alimentação",
        "Saúde › Atividade física",
        "Saúde › Sono",
        "Saúde › Tratamento da dor",
      ]);

    await pagina.acao("Alimentação", "Desarquivar", pagina.arquivadas);
    await expect(
      pagina.linha("Alimentação", pagina.arquivadas).getByRole("alert"),
    ).toHaveText('A categoria "Saúde" está arquivada.');
    await expect(pagina.linha("Alimentação")).toHaveCount(0);
  });
});

test.describe("excluir", () => {
  test("excluir pede confirmação, que diz quantas subcategorias saem junto, e cancelar não exclui", async ({
    page,
  }) => {
    const pagina = await abrir(page);
    const { dialogo } = pagina;

    await pagina.acao("Carreira", "Excluir");
    await expect(dialogo.titulo).toHaveText('Excluir "Carreira"?');
    await expect(dialogo.dialogo).toContainText("3 subcategorias saem junto.");
    await dialogo.cancelar.click();
    await dialogo.esperarFechar();
    await expect.poll(() => pagina.arvore()).toEqual(LISTA_INICIAL);

    await pagina.acao("Carreira", "Excluir");
    await dialogo.excluir.click();
    await dialogo.esperarFechar();
    await expect.poll(() => pagina.arvore()).toEqual(LISTA_INICIAL.slice(4));

    await pagina.acao("Sono", "Excluir");
    await expect(dialogo.titulo).toHaveText('Excluir "Sono"?');
    await expect(dialogo.dialogo).not.toContainText("saem junto");
    await expect(dialogo.dialogo).not.toContainText("sai junto");
    await dialogo.excluir.click();
    await dialogo.esperarFechar();
    await expect(pagina.linha("Sono")).toHaveCount(0);
  });

  test("excluir uma categoria com tarefa é recusado com a mensagem da API", async ({
    page,
  }) => {
    // A massa ainda não põe tarefa em categoria (fase 22): a recusa da API
    // vem pela rota, com o corpo e a mensagem que ela dá (handoff 20).
    await page.route("**/categorias/*", (rota) =>
      rota.request().method() === "DELETE"
        ? rota.fulfill({
            status: 409,
            json: {
              codigo: "RegraNegocioException",
              errors: ['"Sono" tem tarefas e não pode ser excluída.'],
            },
          })
        : rota.continue(),
    );
    const pagina = await abrir(page);
    const { dialogo } = pagina;

    await pagina.acao("Sono", "Excluir");
    await dialogo.excluir.click();
    await expect(dialogo.erro).toHaveText('"Sono" tem tarefas e não pode ser excluída.');
    await dialogo.cancelar.click();
    await dialogo.esperarFechar();
    await expect(pagina.linha("Sono")).toBeVisible();
  });
});

const TEMAS = [
  { tema: "dark", outro: "light" },
  { tema: "light", outro: "dark" },
] as const;

for (const { tema, outro } of TEMAS) {
  test.describe(`a paleta com o sistema em ${tema}`, () => {
    test.use({ colorScheme: tema });

    test("a cor da categoria é o token da paleta nesse tema, diferente do outro, e o texto do bloco tem contraste de 4,5:1 em toda cor", async ({
      page,
    }) => {
      const pagina = await abrir(page);

      const doTema = await pagina.lerToken("verde");
      await esperarCor(pagina, "Saúde", "verde");

      await page.emulateMedia({ colorScheme: outro });
      const doOutro = await pagina.lerToken("verde");
      await esperarCor(pagina, "Saúde", "verde");
      expect(doOutro.fundo).not.toBe(doTema.fundo);

      // O escuro é o escuro: no tema escuro, o fundo da cor é mais claro
      // que no claro (tons pastel sobre o fundo escuro, como no Google).
      const escuro = tema === "dark" ? doTema : doOutro;
      const claro = tema === "dark" ? doOutro : doTema;
      expect(luminancia(escuro.fundo)).toBeGreaterThan(luminancia(claro.fundo));

      for (const esquema of [outro, tema] as const) {
        await page.emulateMedia({ colorScheme: esquema });
        for (const cor of CORES_DA_PALETA) {
          const { fundo, texto } = await pagina.lerToken(cor);
          expect(fundo, `${cor} em ${esquema}`).not.toBe("rgba(0, 0, 0, 0)");
          expect(
            contraste(texto, fundo),
            `contraste de ${cor} em ${esquema}`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    });
  });
}
