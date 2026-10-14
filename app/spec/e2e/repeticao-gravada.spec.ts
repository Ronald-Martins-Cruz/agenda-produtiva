import { expect, test, type Page } from "@playwright/test";

import { arrastar } from "./suporte/arrastar";
import { Casca } from "./suporte/Casca";
import {
  caminho,
  conferirNaSemana,
  conferirNoMes,
  conferirTexto,
  porExtenso,
} from "./suporte/conferir";
import { DialogoEscopo } from "./suporte/DialogoEscopo";
import { DialogoPersonalizar } from "./suporte/DialogoPersonalizar";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { GradeMensal } from "./suporte/GradeMensal";
import { restaurarMassa } from "./suporte/massa";
import { PaginaEdicao, PERSONALIZAR } from "./suporte/PaginaEdicao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { proximoPatch } from "./suporte/rede";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// Fase 19: a repetição que a página de edição mostra é a que "Esta e as
// seguintes" e "Todas as tarefas" gravam (design §3.1 e §5.7). A prova é o
// que fica depois de salvar: o texto nos detalhes e as ocorrências na grade,
// que vêm da API (o app não expande repetição).
// "Hoje" = terça, 06/10/2026, 10:00. As séries criadas pela página nova têm
// a hora padrão dela (11:00). Água nas plantas (id 21, da massa): seg, qua e
// sex às 08:00, de 12 a 30/10. Cada cenário começa da massa, e o arquivo a
// devolve no fim.
const EDITAR_RECORRENTE = "Editar tarefa recorrente";
const MOVER_RECORRENTE = "Mover tarefa recorrente";
const DIAS_UTEIS = "Todos os dias úteis (segunda a sexta-feira)";
const AGUA = "Água nas plantas";
const TEXTO_AGUA =
  "Semanal: cada segunda-feira, quarta-feira e sexta-feira, até 30 de outubro de 2026";
const TEXTO_AGUA_ANDADO =
  "Semanal: cada terça-feira, quinta-feira e sábado, até 31 de outubro de 2026";

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

/**
 * Cria pela página completa a série `titulo` desde `data`. `repetir` escolhe
 * a repetição (um atalho, ou o "Personalizar…"), que a página tem de mostrar
 * como `texto`.
 */
async function criarSerie(
  page: Page,
  titulo: string,
  data: string,
  texto: string,
  repetir: (edicao: PaginaEdicao) => Promise<void> = (edicao) =>
    edicao.escolherRepeticao(texto),
): Promise<void> {
  await entrar(page, "/semana/2026/10/6");
  await page.goto("/tarefas/nova");
  const edicao = new PaginaEdicao(page);
  await edicao.esperar();
  await edicao.titulo.fill(titulo);
  await edicao.data.fill(data);
  await repetir(edicao);
  await expect(edicao.repeticao).toHaveValue(texto);
  await edicao.escolherCategoriaPadrao();
  await edicao.salvar.click();
  await new Casca(page).esperar();
}

/** Abre o "Personalizar…", ajusta os campos com `ajustar` e conclui. */
async function personalizar(
  edicao: PaginaEdicao,
  ajustar: (dialogo: DialogoPersonalizar) => Promise<void>,
): Promise<void> {
  const dialogo = new DialogoPersonalizar(edicao.page);
  await edicao.escolherRepeticao(PERSONALIZAR);
  await expect(dialogo.dialogo).toBeVisible();
  await ajustar(dialogo);
  await dialogo.concluirEFechar();
}

/** Abre, pelos detalhes, a página de edição da tarefa `titulo` do dia `data`, na Semana. */
async function editarNaSemana(
  page: Page,
  data: string,
  titulo: string,
): Promise<PaginaEdicao> {
  const grade = new GradeHorarios(page);
  await new Casca(page).abrir(caminho("semana", data));
  await grade.tarefa(grade.coluna(porExtenso(data)), titulo).click();
  await new PopoverDetalhes(page).editar.click();
  const edicao = new PaginaEdicao(page);
  await edicao.esperar();
  return edicao;
}

/** Abre, pelos detalhes, a página de edição da tarefa `titulo` do dia `data`, no Mês. */
async function editarNoMes(
  page: Page,
  data: string,
  titulo: string,
): Promise<PaginaEdicao> {
  const grade = new GradeMensal(page);
  await new Casca(page).abrir(caminho("mes", data));
  await grade.tarefa(grade.celula(porExtenso(data)), titulo).click();
  await new PopoverDetalhes(page).editar.click();
  const edicao = new PaginaEdicao(page);
  await edicao.esperar();
  return edicao;
}

type RegraMudada = {
  nome: string;
  /** Escolhe a regra nova na página aberta na de 06/10. */
  escolher: (edicao: PaginaEdicao) => Promise<void>;
  /** O texto da regra, na página e nos detalhes depois de salvar. */
  texto: string;
  /** Os dias, na Semana, em que a série fica ou não. */
  semana: { presentes: string[]; ausentes: string[] };
  /** Os dias, no Mês, em que a série fica ou não (os de outubro ficam na Semana). */
  mes?: { presentes: string[]; ausentes: string[] };
};

const REGRAS_MUDADAS: readonly RegraMudada[] = [
  {
    nome: '"Anual em 6 de outubro"',
    escolher: (edicao) => edicao.escolherRepeticao("Anual em 6 de outubro"),
    texto: "Anual em 6 de outubro",
    semana: {
      presentes: ["2026-10-06"],
      ausentes: ["2026-10-01", "2026-10-02", "2026-10-05", "2026-10-07"],
    },
    mes: { presentes: ["2027-10-06"], ausentes: ["2027-10-01"] },
  },
  {
    nome: '"Mensal na primeira terça-feira"',
    escolher: (edicao) => edicao.escolherRepeticao("Mensal na primeira terça-feira"),
    texto: "Mensal na primeira terça-feira",
    semana: { presentes: ["2026-10-06"], ausentes: ["2026-10-01", "2026-10-07"] },
    mes: { presentes: ["2026-11-03"], ausentes: ["2026-11-05"] },
  },
  {
    nome: 'o Personalizar "Mensal no dia 6"',
    escolher: (edicao) =>
      personalizar(edicao, (dialogo) => dialogo.escolherUnidade("mês")),
    texto: "Mensal no dia 6",
    semana: { presentes: ["2026-10-06"], ausentes: ["2026-10-01", "2026-10-07"] },
    mes: { presentes: ["2026-11-06"], ausentes: ["2026-11-01"] },
  },
  {
    nome: 'o Personalizar "A cada 2 dias"',
    escolher: (edicao) =>
      personalizar(edicao, (dialogo) => dialogo.intervalo.fill("2")),
    texto: "A cada 2 dias",
    // A contagem parte da ocorrência editada: 06/10 continua na grade.
    semana: {
      presentes: ["2026-10-02", "2026-10-04", "2026-10-06", "2026-10-08"],
      ausentes: ["2026-10-01", "2026-10-03", "2026-10-05", "2026-10-07"],
    },
  },
];

test.describe('a regra mudada com "Todas" numa ocorrência que não é a primeira', () => {
  for (const caso of REGRAS_MUDADAS) {
    test(`${caso.nome} na de 06/10 de uma diária desde 01/10 grava a regra mostrada`, async ({
      page,
    }) => {
      await criarSerie(page, "Leitura", "2026-10-01", "Diariamente");
      const edicao = await editarNaSemana(page, "2026-10-06", "Leitura");
      await expect(edicao.repeticao).toHaveValue("Diariamente");
      await caso.escolher(edicao);
      await expect(edicao.repeticao).toHaveValue(caso.texto);
      const escopo = new DialogoEscopo(page, EDITAR_RECORRENTE);
      await edicao.salvar.click();
      await expect(escopo.opcoes).toHaveCount(2);
      await escopo.escolher("Todas as tarefas");
      await new Casca(page).esperarCaminho("/semana/2026/10/6");

      await conferirTexto(page, "Leitura", "2026-10-06", caso.texto);
      await conferirNaSemana(page, "Leitura", caso.semana.presentes, caso.semana.ausentes);
      if (caso.mes !== undefined) {
        await conferirNoMes(page, "Leitura", caso.mes.presentes, caso.mes.ausentes);
      }
    });
  }
});

/**
 * Cria "Fatura", mensal no dia 6, 3 vezes, desde 06/10 (06/10, 06/11 e
 * 06/12), abre a de 06/11 e a leva a 08/11: a regra anda com a data.
 */
async function levarFaturaDe06Para08(page: Page): Promise<PaginaEdicao> {
  await criarSerie(page, "Fatura", "2026-10-06", "Mensal no dia 6, 3 vezes", (edicao) =>
    personalizar(edicao, async (dialogo) => {
      await dialogo.escolherUnidade("mês");
      await dialogo.apos.click();
      await dialogo.ocorrencias.fill("3");
    }),
  );
  const edicao = await editarNoMes(page, "2026-11-06", "Fatura");
  await expect(edicao.repeticao).toHaveValue("Mensal no dia 6, 3 vezes");
  await edicao.data.fill("2026-11-08");
  await expect(edicao.repeticao).toHaveValue("Mensal no dia 8, 3 vezes");
  return edicao;
}

test.describe('a regra própria "Mensal no dia 6, 3 vezes" anda com a data', () => {
  test('"Mensal no dia 6, 3 vezes" levada de 06/11 a 08/11 mostra "dia 8", e "Todas" grava isso', async ({
    page,
  }) => {
    const edicao = await levarFaturaDe06Para08(page);
    const escopo = new DialogoEscopo(page, EDITAR_RECORRENTE);
    const patch = proximoPatch(page);
    await edicao.salvar.click();
    await expect(escopo.opcoes).toHaveCount(3);
    await escopo.escolher("Todas as tarefas");

    // A regra própria não vai: a API a anda sozinha a partir da ocorrência.
    expect((await patch).postDataJSON()).toEqual({
      data: "2026-11-08",
      escopo: "todas",
      dataOriginal: "2026-11-06",
    });
    await new Casca(page).esperarCaminho("/mes/2026/11/8");
    await conferirTexto(page, "Fatura", "2026-11-08", "Mensal no dia 8, 3 vezes");
    await conferirNoMes(
      page,
      "Fatura",
      ["2026-10-08", "2026-11-08", "2026-12-08"],
      ["2026-10-06", "2026-11-06", "2026-12-06", "2027-01-08"],
    );
  });

  test('com "Esta tarefa", só a ocorrência anda, e a série continua "dia 6"', async ({
    page,
  }) => {
    const edicao = await levarFaturaDe06Para08(page);
    const patch = proximoPatch(page);
    await edicao.salvar.click();
    await new DialogoEscopo(page, EDITAR_RECORRENTE).escolher("Esta tarefa");

    expect((await patch).postDataJSON()).toEqual({
      data: "2026-11-08",
      escopo: "esta",
      dataOriginal: "2026-11-06",
    });
    await new Casca(page).esperarCaminho("/mes/2026/11/8");
    await conferirNoMes(
      page,
      "Fatura",
      ["2026-10-06", "2026-11-08", "2026-12-06"],
      ["2026-10-08", "2026-11-06", "2026-12-08"],
    );
    await conferirTexto(page, "Fatura", "2026-12-06", "Mensal no dia 6, 3 vezes");
  });

});

test.describe("a regra própria semanal anda com a data", () => {
  test('a semanal de seg, qua e sex com a data +1 mostra ter, qui e sáb, e "Esta e as seguintes" grava isso', async ({
    page,
  }) => {
    await entrar(page, "/semana/2026/10/14");
    const edicao = await editarNaSemana(page, "2026-10-14", AGUA);
    await expect(edicao.repeticao).toHaveValue(TEXTO_AGUA);
    await edicao.data.fill("2026-10-15");
    await expect(edicao.repeticao).toHaveValue(TEXTO_AGUA_ANDADO);
    const escopo = new DialogoEscopo(page, EDITAR_RECORRENTE);
    const patch = proximoPatch(page);
    await edicao.salvar.click();
    await expect(escopo.opcoes).toHaveCount(3);
    await escopo.escolher("Esta e as seguintes");

    expect((await patch).postDataJSON()).toEqual({
      data: "2026-10-15",
      escopo: "seguintes",
      dataOriginal: "2026-10-14",
    });
    await new Casca(page).esperarCaminho("/semana/2026/10/15");
    await conferirTexto(page, AGUA, "2026-10-15", TEXTO_AGUA_ANDADO);
    await conferirNaSemana(
      page,
      AGUA,
      ["2026-10-12", "2026-10-15", "2026-10-17", "2026-10-20", "2026-10-22", "2026-10-31"],
      ["2026-10-14", "2026-10-16", "2026-10-19", "2026-10-21", "2026-10-30"],
    );
  });

  test("ir e voltar na data devolve o texto de antes, e Salvar não manda nada", async ({
    page,
  }) => {
    const casca = await entrar(page, "/semana/2026/10/14");
    let patches = 0;
    page.on("request", (pedido) => {
      if (pedido.method() === "PATCH") {
        patches += 1;
      }
    });
    const edicao = await editarNaSemana(page, "2026-10-14", AGUA);
    await edicao.data.fill("2026-10-15");
    await expect(edicao.repeticao).toHaveValue(TEXTO_AGUA_ANDADO);
    await edicao.data.fill("2026-10-14");
    await expect(edicao.repeticao).toHaveValue(TEXTO_AGUA);
    await edicao.salvar.click();

    await casca.esperarCaminho("/semana/2026/10/14");
    expect(patches).toBe(0);
  });
});

test.describe('"Todos os dias úteis" com a data mudada', () => {
  test('"Todas" manda a regra, e a série continua de segunda a sexta', async ({ page }) => {
    await criarSerie(page, "Trabalho", "2026-10-05", DIAS_UTEIS);
    const edicao = await editarNaSemana(page, "2026-10-07", "Trabalho");
    await expect(edicao.repeticao).toHaveValue(DIAS_UTEIS);
    await edicao.data.fill("2026-10-09");
    await expect(edicao.repeticao).toHaveValue(DIAS_UTEIS);
    const escopo = new DialogoEscopo(page, EDITAR_RECORRENTE);
    const patch = proximoPatch(page);
    await edicao.salvar.click();
    await expect(escopo.opcoes).toHaveCount(3);
    await escopo.escolher("Todas as tarefas");

    await new Casca(page).esperarCaminho("/semana/2026/10/9");
    await conferirTexto(page, "Trabalho", "2026-10-09", DIAS_UTEIS);
    await conferirNaSemana(
      page,
      "Trabalho",
      ["2026-10-09", "2026-10-12", "2026-10-13", "2026-10-14", "2026-10-15", "2026-10-16"],
      ["2026-10-10", "2026-10-11", "2026-10-17"],
    );
    // Sem a regra no corpo, a API andaria os dias da semana junto com a data.
    expect((await patch).postDataJSON()).toEqual({
      data: "2026-10-09",
      repeticao: {
        frequencia: "semanal",
        intervalo: 1,
        diasSemana: [1, 2, 3, 4, 5],
        termino: { tipo: "nunca" },
      },
      escopo: "todas",
      dataOriginal: "2026-10-07",
    });
  });
});

test.describe('arrastar com "Todas"', () => {
  test("na mensal no dia 15, a de 15/11 arrastada para 05/12 fica em 05/12", async ({
    page,
  }) => {
    await criarSerie(page, "Mensalidade", "2026-10-15", "Mensal no dia 15", (edicao) =>
      personalizar(edicao, (dialogo) => dialogo.escolherUnidade("mês")),
    );
    const grade = new GradeMensal(page);
    await new Casca(page).abrir("/mes/2026/11/1");
    const dezembro05 = grade.celula(porExtenso("2026-12-05"));

    await arrastar(
      page,
      grade.tarefa(grade.celula(porExtenso("2026-11-15")), "Mensalidade"),
      dezembro05,
    );
    await new DialogoEscopo(page, MOVER_RECORRENTE).escolher("Todas as tarefas");

    await expect(grade.tarefa(dezembro05, "Mensalidade")).toHaveCount(1);
    await conferirNoMes(
      page,
      "Mensalidade",
      ["2026-11-05", "2026-12-05", "2027-01-05"],
      ["2026-11-04", "2026-11-15", "2026-12-04", "2026-12-15"],
    );
    await conferirTexto(page, "Mensalidade", "2026-12-05", "Mensal no dia 5");
  });
});
