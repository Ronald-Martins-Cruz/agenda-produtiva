import { expect, test, type Page } from "@playwright/test";

import { arrastar, pressionarEAndar } from "./suporte/arrastar";
import { AvisoDesfazer } from "./suporte/AvisoDesfazer";
import {
  ApiDoBacklog,
  DialogoItemBacklog,
  PaginaBacklog,
  USUARIO_BACKLOG,
} from "./suporte/Backlog";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PaginaEdicao } from "./suporte/PaginaEdicao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A massa do usuário do backlog (api/sql/teste/070-backlog.sql), e "hoje" é
// terça, 06/10/2026. Lazer tem "Ver a série nova" (2 pts, entrou em 07/09),
// "Visitar o museu" (3 pts, 06/09) e "Aprender violão" (6 pts), nessa ordem;
// Saúde começa com "Marcar o dentista" (8 pts, 24/09). Nenhum item tem tarefa
// na agenda: o que um cenário precisa (a atrasada de segunda, 05/10, e a "Não
// fiz") ele agenda pela API. Os cenários gravam: cada um começa da massa, e o
// arquivo a devolve no fim.
const LAZER = ["Ver a série nova", "Visitar o museu", "Aprender violão"];
const SEG_05 = "2026-10-05";
const QUI_08 = "2026-10-08";
const DIA_QUI_08 = "quinta-feira, 8 de outubro de 2026";

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

async function abrirBacklog(page: Page): Promise<PaginaBacklog> {
  await entrar(page, "/backlog", USUARIO_BACKLOG);
  const pagina = new PaginaBacklog(page);
  await expect(pagina.coluna("Lazer").cartao("Visitar o museu").raiz).toBeVisible();
  return pagina;
}

/** Monta o estado pela API e abre a tela de novo, que o carrega. */
async function prepararPelaApi(
  page: Page,
  preparar: (api: ApiDoBacklog) => Promise<void>,
): Promise<PaginaBacklog> {
  const pagina = await abrirBacklog(page);
  await preparar(new ApiDoBacklog(page));
  await page.reload();
  await expect(pagina.coluna("Lazer").cartao("Visitar o museu").raiz).toBeVisible();
  return pagina;
}

test.describe("os detalhes do item", () => {
  test("o clique no cartão abre os detalhes, com a entrada; editar o título, o peso e a categoria e salvar muda o cartão", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const saude = pagina.coluna("Saúde");
    const detalhes = new DialogoItemBacklog(page);

    await saude.cartao("Marcar o dentista").abrir();
    await expect(detalhes.titulo).toHaveValue("Marcar o dentista");
    await expect(detalhes.peso).toHaveValue("8");
    await expect(detalhes.categoria.campo).toHaveText("Saúde");
    await expect(detalhes.entrada).toHaveText("Entrou em 24/09/2026 (há 12 dias)");
    await expect(detalhes.salvar).toBeDisabled();

    await detalhes.titulo.fill("Marcar o dentista e o oculista");
    await detalhes.peso.selectOption("6");
    await detalhes.categoria.escolher("Saúde › Sono");
    // Com mudança não salva, as ações esperam o "Salvar".
    await expect(detalhes.agendar).toBeDisabled();
    await expect(detalhes.concluir).toBeDisabled();
    // Com o título apagado, não se salva, e o peso novo continua não salvo.
    await detalhes.titulo.fill("");
    await expect(detalhes.salvar).toBeDisabled();
    await expect(detalhes.agendar).toBeDisabled();
    await expect(detalhes.concluir).toBeDisabled();
    await detalhes.titulo.fill("Marcar o dentista e o oculista");
    await detalhes.salvar.click();

    await expect(detalhes.dialogo).toHaveCount(0);
    const cartao = saude.cartao("Marcar o dentista e o oculista");
    await expect(cartao.peso).toHaveText("6 pts");
    await expect(cartao.etiqueta).toHaveText("Sono");
    await expect(saude.resumo).toHaveText("3 itens · 14 pts");

    await cartao.abrir();
    await expect(detalhes.titulo).toHaveValue("Marcar o dentista e o oculista");
    await expect(detalhes.categoria.campo).toHaveText("Saúde › Sono");
    await detalhes.fechar.click();
    await expect(detalhes.dialogo).toHaveCount(0);
  });
});

test.describe("agendar", () => {
  test("agendar para uma data põe a marca no cartão, e depois o item não se agenda nem se descarta", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const lazer = pagina.coluna("Lazer");
    const detalhes = new DialogoItemBacklog(page);
    const museu = lazer.cartao("Visitar o museu");
    await expect(museu.marca).toHaveCount(0);

    await museu.abrir();
    await detalhes.agendar.click();
    await detalhes.agendarPara(QUI_08, { inicio: "14:00", termino: "15:30" });

    await expect(museu.marca).toHaveText("qui, 08/10 · 14:00");
    // O item continua no quadro, no mesmo lugar.
    expect(await lazer.titulos()).toEqual(LAZER);

    await museu.abrir();
    await expect(detalhes.agendar).toBeDisabled();
    await expect(detalhes.descartar).toBeDisabled();
    await expect(detalhes.motivoDoDescarte).toBeVisible();
    await expect(detalhes.verNaAgenda).toBeVisible();
    expect(await detalhes.linhasDoHistorico()).toEqual([
      "qui, 08/10 · 14:00 às 15:30 · agendado",
    ]);
  });

  test("agendar sem hora marca só o dia, e a recusa da API deixa o formulário aberto, com o aviso", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const lazer = pagina.coluna("Lazer");
    const detalhes = new DialogoItemBacklog(page);

    await lazer.cartao("Aprender violão").abrir();
    await detalhes.agendar.click();
    await page.route("**/backlog/itens/*/agendar", (rota) =>
      rota.fulfill({ status: 500, body: "{}" }),
    );
    await detalhes.data.fill(QUI_08);
    await detalhes.salvarAgendamento.click();
    await expect(detalhes.erro).toHaveText("Não foi possível agendar o item.");
    await expect(detalhes.formulario).toBeVisible();

    await page.unrouteAll({ behavior: "wait" });
    await detalhes.salvarAgendamento.click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(lazer.cartao("Aprender violão").marca).toHaveText("qui, 08/10");
  });

  test("na agenda, a tarefa do item diz que veio do backlog, e a página de edição não oferece a repetição", async ({
    page,
  }) => {
    const pagina = await prepararPelaApi(page, async (api) => {
      await api.agendar("Visitar o museu", { data: QUI_08, hora: "14:00", horaFim: "15:30" });
    });
    const detalhes = new DialogoItemBacklog(page);

    await pagina.coluna("Lazer").cartao("Visitar o museu").abrir();
    await detalhes.verNaAgenda.click();
    await pagina.casca.esperarCaminho("/semana/2026/10/8");

    const grade = new GradeHorarios(page);
    const popover = new PopoverDetalhes(page);
    await grade.tarefa(grade.coluna(DIA_QUI_08), "Visitar o museu").click();
    await expect(popover.texto("Do backlog · entrou em 06/09/2026")).toBeVisible();

    await popover.editar.click();
    const edicao = new PaginaEdicao(page);
    await edicao.esperar();
    await expect(edicao.titulo).toHaveValue("Visitar o museu");
    await expect(edicao.repeticao).toHaveCount(0);
    await expect(
      edicao.pagina.getByText("Tarefas do backlog não se repetem.", { exact: true }),
    ).toBeVisible();
  });
});

test.describe("a tarefa ligada na agenda", () => {
  test("concluir a tarefa na agenda leva o item para os concluídos", async ({
    page,
  }) => {
    const pagina = await prepararPelaApi(page, async (api) => {
      await api.agendar("Visitar o museu", { data: QUI_08, hora: "14:00", horaFim: "15:30" });
    });

    await pagina.casca.abrir("/semana/2026/10/8");
    const grade = new GradeHorarios(page);
    const popover = new PopoverDetalhes(page);
    await grade.tarefa(grade.coluna(DIA_QUI_08), "Visitar o museu").click();
    await popover.concluir.click();
    await expect(new AvisoDesfazer(page).aviso).toContainText("Tarefa concluída");

    await pagina.casca.gaveta.link("Backlog").click();
    const lazer = pagina.coluna("Lazer");
    await expect(lazer.concluidos).toHaveText("Concluídos (1)");
    expect(await lazer.titulos()).toEqual(["Ver a série nova", "Aprender violão"]);
    await lazer.concluidos.click();
    expect(await lazer.titulos(lazer.listaConcluidos)).toEqual(["Visitar o museu"]);
  });

  test("desfazer a conclusão na agenda devolve o item ao quadro, agendado", async ({
    page,
  }) => {
    const pagina = await prepararPelaApi(page, async (api) => {
      await api.agendar("Visitar o museu", { data: QUI_08, hora: "14:00", horaFim: "15:30" });
    });

    await pagina.casca.abrir("/semana/2026/10/8");
    const grade = new GradeHorarios(page);
    const aviso = new AvisoDesfazer(page);
    await grade.tarefa(grade.coluna(DIA_QUI_08), "Visitar o museu").click();
    await new PopoverDetalhes(page).concluir.click();
    await aviso.desfazer.click();
    await expect(aviso.aviso).toHaveCount(0);

    await pagina.casca.gaveta.link("Backlog").click();
    const lazer = pagina.coluna("Lazer");
    await expect(lazer.cartao("Visitar o museu").marca).toHaveText("qui, 08/10 · 14:00");
    expect(await lazer.titulos()).toEqual(LAZER);
    await expect(lazer.concluidos).toHaveText("Concluídos (0)");
  });
});

test.describe("a marca da agenda", () => {
  test("o cartão com a tarefa atrasada diz desde quando, e o da última tentativa \"Não fiz\" diz quando", async ({
    page,
  }) => {
    const pagina = await prepararPelaApi(page, async (api) => {
      await api.agendar("Ver a série nova", { data: SEG_05 });
      const tarefa = await api.agendar("Atualizar o currículo", { data: SEG_05 });
      await api.marcarNaoFeita(tarefa);
    });

    const atrasado = pagina.coluna("Lazer").cartao("Ver a série nova").marca;
    const naoFiz = pagina.coluna("Carreira").cartao("Atualizar o currículo").marca;
    await expect(atrasado).toHaveText("Atrasado desde seg, 05/10");
    await expect(naoFiz).toHaveText("Não fiz em seg, 05/10");
    await expect(pagina.coluna("Lazer").cartao("Aprender violão").marca).toHaveCount(0);
    // O atrasado vem em destaque: outra cor que a da tentativa.
    const cor = (marca: typeof atrasado): Promise<string> =>
      marca.evaluate((elemento) => getComputedStyle(elemento).color);
    expect(await cor(atrasado)).not.toBe(await cor(naoFiz));
  });

  test("\"Não fiz e agendar de novo\" marca a atrasada como \"Não fiz\" e agenda a nova", async ({
    page,
  }) => {
    const pagina = await prepararPelaApi(page, async (api) => {
      await api.agendar("Ver a série nova", { data: SEG_05 });
    });
    const detalhes = new DialogoItemBacklog(page);
    const serie = pagina.coluna("Lazer").cartao("Ver a série nova");

    await serie.abrir();
    await expect(detalhes.agendar).toBeDisabled();
    expect(await detalhes.linhasDoHistorico()).toEqual(["seg, 05/10 · atrasado"]);
    await detalhes.naoFizEAgendar.click();
    await expect(detalhes.formulario).toHaveAccessibleName("Não fiz e agendar de novo");
    await detalhes.agendarPara(QUI_08);

    await expect(serie.marca).toHaveText("qui, 08/10");
    await serie.abrir();
    await expect(detalhes.naoFizEAgendar).toHaveCount(0);
    expect(await detalhes.linhasDoHistorico()).toEqual([
      "qui, 08/10 · agendado",
      "seg, 05/10 · Não fiz",
    ]);
  });
});

test.describe("sair do quadro", () => {
  test("concluir pelos detalhes leva o item aos concluídos, e Desfazer o devolve", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const lazer = pagina.coluna("Lazer");
    const detalhes = new DialogoItemBacklog(page);
    const aviso = new AvisoDesfazer(page);

    await lazer.cartao("Aprender violão").abrir();
    await detalhes.concluir.click();

    await expect(aviso.aviso).toContainText("Item concluído");
    await expect(detalhes.dialogo).toHaveCount(0);
    await expect(lazer.concluidos).toHaveText("Concluídos (1)");
    await expect(lazer.resumo).toHaveText("2 itens · 5 pts");

    await aviso.desfazer.click();
    await expect(aviso.aviso).toHaveCount(0);
    await expect(lazer.concluidos).toHaveText("Concluídos (0)");
    expect(await lazer.titulos()).toEqual(LAZER);
    await expect(lazer.resumo).toHaveText("3 itens · 11 pts");
  });

  test("excluir pede confirmação, tira o item do quadro, e Desfazer o devolve no lugar", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const lazer = pagina.coluna("Lazer");
    const detalhes = new DialogoItemBacklog(page);
    const aviso = new AvisoDesfazer(page);

    await lazer.cartao("Visitar o museu").abrir();
    await detalhes.excluir.click();
    await expect(detalhes.confirmacao).toBeVisible();
    await detalhes.confirmarExclusao.click();

    await expect(aviso.aviso).toContainText("Item excluído");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(lazer.cartao("Visitar o museu").raiz).toHaveCount(0);
    await expect(lazer.resumo).toHaveText("2 itens · 8 pts");

    await aviso.desfazer.click();
    await expect(aviso.aviso).toHaveCount(0);
    await expect(lazer.cartao("Visitar o museu").raiz).toBeVisible();
    expect(await lazer.titulos()).toEqual(LAZER);
  });

  test("descartar leva o item aos descartados, e Restaurar o devolve ao fim da lista", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const lazer = pagina.coluna("Lazer");
    const detalhes = new DialogoItemBacklog(page);

    await lazer.cartao("Ver a série nova").abrir();
    await detalhes.descartar.click();
    await expect(detalhes.dialogo).toHaveCount(0);
    await expect(lazer.descartados).toHaveText("Descartados (1)");
    expect(await lazer.titulos()).toEqual(["Visitar o museu", "Aprender violão"]);

    await lazer.descartados.click();
    await lazer.cartao("Ver a série nova", lazer.listaDescartados).abrir();
    await expect(detalhes.agendar).toHaveCount(0);
    await expect(detalhes.concluir).toHaveCount(0);
    await detalhes.restaurar.click();

    await expect(detalhes.dialogo).toHaveCount(0);
    await expect(lazer.descartados).toHaveText("Descartados (0)");
    expect(await lazer.titulos()).toEqual([
      "Visitar o museu",
      "Aprender violão",
      "Ver a série nova",
    ]);
  });
});

test.describe("o clique e o arraste", () => {
  test("o clique no cartão abre os detalhes, e o arraste não: nem para outro lugar, nem solto sobre o próprio cartão depois do limiar", async ({
    page,
  }) => {
    const pagina = await abrirBacklog(page);
    const lazer = pagina.coluna("Lazer");
    const detalhes = new DialogoItemBacklog(page);

    // Andar menos que o limiar e soltar é um clique: abre.
    await pressionarEAndar(page, lazer.cartao("Visitar o museu").titulo, 2);
    await expect(detalhes.titulo).toHaveValue("Visitar o museu");
    await detalhes.fechar.click();
    await expect(detalhes.dialogo).toHaveCount(0);

    // Arrastado para o fim da lista: muda de lugar, e nada abre.
    const gravou = pagina.proximaReordenacao();
    await arrastar(page, lazer.cartao("Visitar o museu").raiz, lazer.adicionarUmItem);
    await gravou;
    await expect
      .poll(() => lazer.titulos())
      .toEqual(["Ver a série nova", "Aprender violão", "Visitar o museu"]);
    await expect(detalhes.dialogo).toHaveCount(0);

    // Passou do limiar e voltou: solto sobre si, o clique do fim não abre.
    const caixa = await lazer.cartao("Aprender violão").titulo.boundingBox();
    if (caixa === null) {
      throw new Error("sem caixa para o cartão");
    }
    const x = caixa.x + 20;
    const y = caixa.y + caixa.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 40, y, { steps: 4 });
    await page.mouse.move(x, y, { steps: 4 });
    await page.mouse.up();
    await expect(detalhes.dialogo).toHaveCount(0);
    expect(await lazer.titulos()).toEqual([
      "Ver a série nova",
      "Aprender violão",
      "Visitar o museu",
    ]);

    // O clique seguinte volta a abrir.
    await lazer.cartao("Aprender violão").abrir();
    await expect(detalhes.titulo).toHaveValue("Aprender violão");
  });
});
