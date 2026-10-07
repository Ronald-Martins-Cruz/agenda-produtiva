import { expect, test, type Page } from "@playwright/test";

import { Casca } from "./suporte/Casca";
import { DialogoPersonalizar } from "./suporte/DialogoPersonalizar";
import { GradeMensal } from "./suporte/GradeMensal";
import { restaurarMassa } from "./suporte/massa";
import { NAO_SE_REPETE, PaginaEdicao, PERSONALIZAR } from "./suporte/PaginaEdicao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// "Hoje" = terça, 06/10/2026, 10:00. As ocorrências conferidas aqui vêm da
// grade, que vem da API: o app não expande repetição. Cada cenário começa da
// massa, e o arquivo a devolve no fim.
const DIAS_UTEIS = "Todos os dias úteis (segunda a sexta-feira)";

/** Mês de `AAAA-MM` na visão Mês. */
function mes(anoMes: string): string {
  const [ano = "", numero = ""] = anoMes.split("-");
  return `/mes/${ano}/${String(Number(numero))}/1`;
}

/** A data por extenso, como as células do Mês a nomeiam. */
function porExtenso(data: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "full",
    timeZone: "UTC",
  }).format(new Date(`${data}T12:00:00Z`));
}

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

/** Abre a página de criação completa (`/tarefas/nova`), com a sessão já aberta. */
async function abrirNova(page: Page): Promise<PaginaEdicao> {
  await entrar(page, "/semana/2026/10/6");
  await page.goto("/tarefas/nova");
  const edicao = new PaginaEdicao(page);
  await edicao.esperar();
  return edicao;
}

/** Confere, na visão Mês, os dias em que a tarefa aparece e os em que não aparece. */
async function conferirNoMes(
  page: Page,
  titulo: string,
  presentes: readonly string[],
  ausentes: readonly string[],
): Promise<void> {
  const casca = new Casca(page);
  const grade = new GradeMensal(page);
  const meses = new Set([...presentes, ...ausentes].map((data) => data.slice(0, 7)));
  for (const anoMes of meses) {
    await casca.abrir(mes(anoMes));
    for (const data of presentes.filter((dia) => dia.startsWith(anoMes))) {
      await expect(
        grade.tarefa(grade.celula(porExtenso(data)), titulo),
        `${titulo} em ${data}`,
      ).toHaveCount(1);
    }
    for (const data of ausentes.filter((dia) => dia.startsWith(anoMes))) {
      await expect(
        grade.tarefa(grade.celula(porExtenso(data)), titulo),
        `${titulo} fora de ${data}`,
      ).toHaveCount(0);
    }
  }
}

/** Abre os detalhes da tarefa no Mês e confere a repetição em texto. */
async function conferirTexto(
  page: Page,
  titulo: string,
  data: string,
  texto: string,
): Promise<void> {
  const casca = new Casca(page);
  const grade = new GradeMensal(page);
  const detalhes = new PopoverDetalhes(page);
  await casca.abrir(mes(data.slice(0, 7)));
  await grade.tarefa(grade.celula(porExtenso(data)), titulo).click();
  await expect(detalhes.titulo).toHaveText(titulo);
  await expect(detalhes.texto(texto)).toBeVisible();
}

test.describe("os atalhos de repetição", () => {
  test("são os do design §3, calculados da data do formulário, e mudam quando ela muda", async ({
    page,
  }) => {
    const edicao = await abrirNova(page);

    await expect(edicao.data).toHaveValue("2026-10-06");
    await expect(edicao.repeticao).toHaveValue(NAO_SE_REPETE);
    expect(await edicao.opcoesDeRepeticao()).toEqual([
      NAO_SE_REPETE,
      "Diariamente",
      "Semanal: cada terça-feira",
      "Mensal na primeira terça-feira",
      "Anual em 6 de outubro",
      DIAS_UTEIS,
      PERSONALIZAR,
    ]);

    // 27/10 é a quarta terça e também a última: aparece "na última".
    await edicao.data.fill("2026-10-27");
    await expect
      .poll(() => edicao.opcoesDeRepeticao())
      .toEqual([
        NAO_SE_REPETE,
        "Diariamente",
        "Semanal: cada terça-feira",
        "Mensal na quarta terça-feira",
        "Mensal na última terça-feira",
        "Anual em 27 de outubro",
        DIAS_UTEIS,
        PERSONALIZAR,
      ]);

    // 31/10 é o quinto sábado: só "no último", no masculino.
    await edicao.data.fill("2026-10-31");
    await expect
      .poll(() => edicao.opcoesDeRepeticao())
      .toEqual([
        NAO_SE_REPETE,
        "Diariamente",
        "Semanal: cada sábado",
        "Mensal no último sábado",
        "Anual em 31 de outubro",
        DIAS_UTEIS,
        PERSONALIZAR,
      ]);

    await edicao.data.fill("2026-10-03");
    await expect
      .poll(() => edicao.opcoesDeRepeticao())
      .toContain("Mensal no primeiro sábado");
  });

  test("o atalho escolhido acompanha a data", async ({ page }) => {
    const edicao = await abrirNova(page);

    await edicao.escolherRepeticao("Semanal: cada terça-feira");
    await edicao.data.fill("2026-10-08");
    await expect(edicao.repeticao).toHaveValue("Semanal: cada quinta-feira");

    await edicao.escolherRepeticao("Mensal na segunda quinta-feira");
    // 29/10 é a quinta quinta-feira (a última): não há "quinta quinta-feira".
    await edicao.data.fill("2026-10-29");
    await expect(edicao.repeticao).toHaveValue("Mensal na última quinta-feira");
    await edicao.data.fill("2026-10-15");
    await expect(edicao.repeticao).toHaveValue("Mensal na terceira quinta-feira");
  });
});

type Caso = {
  atalho: string;
  titulo: string;
  data: string;
  presentes: readonly string[];
  ausentes: readonly string[];
};

const CASOS: readonly Caso[] = [
  {
    atalho: "Diariamente",
    titulo: "Ler",
    data: "2026-10-06",
    presentes: ["2026-10-06", "2026-10-07", "2026-10-31"],
    ausentes: ["2026-10-05"],
  },
  {
    atalho: "Semanal: cada terça-feira",
    titulo: "Academia",
    data: "2026-10-06",
    presentes: ["2026-10-06", "2026-10-13", "2026-10-20", "2026-10-27"],
    ausentes: ["2026-10-07", "2026-10-14"],
  },
  {
    atalho: "Mensal na primeira terça-feira",
    titulo: "Condomínio",
    data: "2026-10-06",
    presentes: ["2026-10-06", "2026-11-03"],
    ausentes: ["2026-10-13", "2026-11-10"],
  },
  {
    atalho: "Mensal na última sexta-feira",
    titulo: "Fatura",
    data: "2026-10-30",
    presentes: ["2026-10-30", "2026-11-27"],
    ausentes: ["2026-10-23", "2026-11-20"],
  },
  {
    atalho: "Mensal no primeiro sábado",
    titulo: "Feira",
    data: "2026-10-03",
    presentes: ["2026-10-03", "2026-11-07"],
    ausentes: ["2026-10-10", "2026-11-14"],
  },
  {
    atalho: "Anual em 6 de outubro",
    titulo: "Aniversário",
    data: "2026-10-06",
    presentes: ["2026-10-06", "2027-10-06"],
    ausentes: ["2026-11-06", "2027-10-05"],
  },
  {
    atalho: DIAS_UTEIS,
    titulo: "Trabalho",
    data: "2026-10-06",
    presentes: ["2026-10-06", "2026-10-07", "2026-10-09", "2026-10-13"],
    ausentes: ["2026-10-05", "2026-10-10", "2026-10-11"],
  },
];

test.describe("criar uma repetida por cada atalho", () => {
  for (const caso of CASOS) {
    test(`"${caso.atalho}": as ocorrências aparecem nas grades e o texto nos detalhes`, async ({
      page,
    }) => {
      const edicao = await abrirNova(page);
      await edicao.titulo.fill(caso.titulo);
      await edicao.data.fill(caso.data);
      await edicao.escolherRepeticao(caso.atalho);
      await expect(edicao.repeticao).toHaveValue(caso.atalho);
      await edicao.salvar.click();
      await new Casca(page).esperar();

      await conferirNoMes(page, caso.titulo, caso.presentes, caso.ausentes);
      await conferirTexto(page, caso.titulo, caso.data, caso.atalho);
    });
  }
});

test.describe("Personalizar: criar", () => {
  test('"a cada 2 semanas, seg e qua, termina após 5" cria as cinco ocorrências', async ({
    page,
  }) => {
    const edicao = await abrirNova(page);
    const personalizar = new DialogoPersonalizar(page);
    const texto = "A cada 2 semanas: cada segunda-feira e quarta-feira, 5 vezes";
    await edicao.titulo.fill("Inglês");
    await edicao.data.fill("2026-10-05");

    await edicao.escolherRepeticao(PERSONALIZAR);
    await expect(personalizar.dialogo).toBeVisible();
    await expect(personalizar.intervalo).toHaveValue("1");
    await expect(personalizar.unidade).toHaveValue("semanal");
    await expect(personalizar.dia("segunda-feira")).toHaveAttribute("aria-pressed", "true");
    await expect(personalizar.dia("quarta-feira")).toHaveAttribute("aria-pressed", "false");
    await expect(personalizar.nunca).toBeChecked();

    await personalizar.intervalo.fill("2");
    await expect(personalizar.unidade.getByRole("option", { name: "semanas" })).toHaveCount(1);
    await personalizar.dia("quarta-feira").click();
    await expect(personalizar.dia("quarta-feira")).toHaveAttribute("aria-pressed", "true");
    await personalizar.apos.click();
    await personalizar.ocorrencias.fill("5");
    await personalizar.concluirEFechar();

    await expect(edicao.repeticao).toHaveValue(texto);
    expect(await edicao.opcoesDeRepeticao()).toEqual([
      NAO_SE_REPETE,
      "Diariamente",
      "Semanal: cada segunda-feira",
      "Mensal na primeira segunda-feira",
      "Anual em 5 de outubro",
      DIAS_UTEIS,
      texto,
      PERSONALIZAR,
    ]);
    await edicao.salvar.click();
    await new Casca(page).esperar();

    await conferirNoMes(
      page,
      "Inglês",
      ["2026-10-05", "2026-10-07", "2026-10-19", "2026-10-21", "2026-11-02"],
      ["2026-10-12", "2026-10-14", "2026-10-26", "2026-10-28", "2026-11-04", "2026-11-16"],
    );
    await conferirTexto(page, "Inglês", "2026-10-19", texto);
  });

  test('"no dia 6" com término após 1 ocorrência: "Mensal no dia 6, 1 vez"', async ({
    page,
  }) => {
    const edicao = await abrirNova(page);
    const personalizar = new DialogoPersonalizar(page);
    await edicao.titulo.fill("Pagar o aluguel");

    await edicao.escolherRepeticao(PERSONALIZAR);
    await personalizar.escolherUnidade("mês");
    expect(await personalizar.diaDoMes.getByRole("option").allTextContents()).toEqual([
      "Mensal no dia 6",
      "Mensal na primeira terça-feira",
    ]);
    await expect(personalizar.diaDoMes).toHaveValue("diaDoMes");
    await personalizar.apos.click();
    await personalizar.ocorrencias.fill("1");
    await personalizar.concluirEFechar();

    await expect(edicao.repeticao).toHaveValue("Mensal no dia 6, 1 vez");
    await edicao.salvar.click();
    await new Casca(page).esperar();

    await conferirNoMes(page, "Pagar o aluguel", ["2026-10-06"], ["2026-11-06"]);
    await conferirTexto(page, "Pagar o aluguel", "2026-10-06", "Mensal no dia 6, 1 vez");
  });

});

test.describe("Personalizar: a regra escolhida parte da data atual", () => {
  test('"Mensal no dia 6" levada a 08/10 vira "Mensal no dia 8", na tela e na série salva', async ({
    page,
  }) => {
    const edicao = await abrirNova(page);
    const personalizar = new DialogoPersonalizar(page);
    await edicao.titulo.fill("Aluguel");

    await edicao.escolherRepeticao(PERSONALIZAR);
    await personalizar.escolherUnidade("mês");
    await personalizar.concluirEFechar();
    await expect(edicao.repeticao).toHaveValue("Mensal no dia 6");
    await edicao.data.fill("2026-10-08");
    await expect(edicao.repeticao).toHaveValue("Mensal no dia 8");
    await edicao.salvar.click();
    await new Casca(page).esperar();

    await conferirNoMes(page, "Aluguel", ["2026-10-08", "2026-11-08"], ["2026-11-06"]);
    await conferirTexto(page, "Aluguel", "2026-10-08", "Mensal no dia 8");
  });
});

test.describe("Personalizar: o diálogo", () => {
  test("os limites vêm das constantes, e Cancelar mantém a repetição de antes", async ({
    page,
  }) => {
    const edicao = await abrirNova(page);
    const personalizar = new DialogoPersonalizar(page);
    await edicao.escolherRepeticao("Diariamente");

    await edicao.escolherRepeticao(PERSONALIZAR);
    await expect(personalizar.unidade).toHaveValue("diaria");
    await personalizar.intervalo.fill("99");
    await expect(personalizar.concluir).toBeEnabled();
    await personalizar.intervalo.fill("100");
    await expect(personalizar.concluir).toBeDisabled();
    await personalizar.intervalo.fill("0");
    await expect(personalizar.concluir).toBeDisabled();
    await personalizar.intervalo.fill("3");

    await personalizar.apos.click();
    await personalizar.ocorrencias.fill("999");
    await expect(personalizar.concluir).toBeEnabled();
    await personalizar.ocorrencias.fill("1000");
    await expect(personalizar.concluir).toBeDisabled();

    // O término "em" não pode vir antes da data da tarefa (06/10).
    await personalizar.em.click();
    await personalizar.dataDoTermino.fill("2026-10-05");
    await expect(personalizar.concluir).toBeDisabled();
    await personalizar.dataDoTermino.fill("2026-10-30");
    await expect(personalizar.concluir).toBeEnabled();

    // Na semana, sem nenhum dia não dá.
    await personalizar.escolherUnidade("semanas");
    await personalizar.dia("terça-feira").click();
    await expect(personalizar.dia("terça-feira")).toHaveAttribute("aria-pressed", "false");
    await expect(personalizar.concluir).toBeDisabled();

    await personalizar.cancelar.click();
    await expect(personalizar.dialogo).toHaveCount(0);
    await expect(edicao.repeticao).toHaveValue("Diariamente");
  });

  test('"A cada 3 dias, até 30 de outubro de 2026" aparece como o texto dela', async ({
    page,
  }) => {
    const edicao = await abrirNova(page);
    const personalizar = new DialogoPersonalizar(page);

    await edicao.escolherRepeticao(PERSONALIZAR);
    await personalizar.intervalo.fill("3");
    await personalizar.escolherUnidade("dias");
    await personalizar.em.click();
    await personalizar.dataDoTermino.fill("2026-10-30");
    await personalizar.concluirEFechar();

    await expect(edicao.repeticao).toHaveValue("A cada 3 dias, até 30 de outubro de 2026");
  });
});
