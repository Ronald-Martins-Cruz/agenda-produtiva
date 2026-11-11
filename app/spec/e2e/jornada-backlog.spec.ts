import { expect, test, type Locator, type Page } from "@playwright/test";

import { arrastar } from "./suporte/arrastar";
import { AvisoDesfazer } from "./suporte/AvisoDesfazer";
import {
  DialogoItemBacklog,
  PaginaBacklog,
  USUARIO_BACKLOG,
  type ColunaBacklog,
} from "./suporte/Backlog";
import { CELULAR, semRolagemHorizontal } from "./suporte/celular";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { semRolagemHorizontalNoPainel } from "./suporte/painel";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";
import { segurarEArrastar } from "./suporte/toque";

// A jornada da v3.1 (fase 52): o backlog de ponta a ponta, do quadro à agenda e
// de volta, com o usuário do backlog (`api/sql/teste/070-backlog.sql`, o 6), que
// não tem tarefa nenhuma na agenda. "Hoje" começa na terça, 06/10/2026, e anda
// para a quarta, 07/10. Da massa, a jornada usa:
// - Casa, vazia ("0 itens · 0 pts");
// - Lazer: "Ver a série nova" (2 pts), "Visitar o museu" (3 pts, entrou em
//   06/09/2026) e "Aprender violão" (6 pts), "3 itens · 11 pts";
// - Carreira: "Estudar direito administrativo" (7 pts) e "Atualizar o
//   currículo" (4 pts, entrou em 01/08/2024), "2 itens · 11 pts".
//
// No computador (1440 × 900, com a gaveta aberta, as quatro primeiras listas à
// vista):
// 1. cria "Consertar a torneira" em Casa (o peso vai a 8 nos detalhes) e "Ler
//    um livro" em Lazer (peso 5);
// 2. arrasta "Ler um livro" para o topo de Lazer e "Visitar o museu" para Casa
//    (a tarefa dele, depois, é de Casa);
// 3. agenda "Visitar o museu" para hoje, 08:00 – 09:00 (já passou: a
//    produtividade conta só o que já terminou, design §4.1);
// 4. no Dia de hoje, a tarefa diz que veio do backlog;
// 5. conclui a tarefa na agenda: o item vai para os concluídos;
// 6. desfaz pelo aviso, já no Backlog: o item volta ao quadro, e a tarefa, a
//    pendente;
// 7. na quarta, a tarefa de terça está atrasada: "Não fiz e agendar de novo"
//    para sex, 09/10, 18:00 – 19:00;
// 8. "Concluir" direto em "Consertar a torneira" cria a tarefa concluída hoje,
//    sem hora, que entra na carga do dia (e só conta na produtividade quando
//    o dia acaba), e o Desfazer, na agenda, a apaga;
// 9. exclui "Visitar o museu" e desfaz: ele volta no lugar, com o histórico.
//
// No celular (o Pixel 7), o mesmo caminho, mais curto e pelo toque: criar,
// arrastar pelo toque longo, agendar pela folha, concluir na folha da agenda e
// desfazer no Backlog.
//
// A jornada grava: cada cenário começa da massa, e o arquivo a devolve no fim.
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUARTA_9H = new Date("2026-10-07T09:00:00-03:00");

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

/** As telas e as janelas que a jornada usa, todas na mesma página. */
class Jornada {
  readonly backlog: PaginaBacklog;
  readonly detalhes: DialogoItemBacklog;
  readonly grade: GradeHorarios;
  readonly popover: PopoverDetalhes;
  readonly aviso: AvisoDesfazer;
  readonly produtividade: Produtividade;
  readonly casa: ColunaBacklog;
  readonly lazer: ColunaBacklog;
  readonly carreira: ColunaBacklog;

  constructor(readonly page: Page) {
    this.backlog = new PaginaBacklog(page);
    this.detalhes = new DialogoItemBacklog(page);
    this.grade = new GradeHorarios(page);
    this.popover = new PopoverDetalhes(page);
    this.aviso = new AvisoDesfazer(page);
    this.produtividade = new Produtividade(page);
    this.casa = this.backlog.coluna("Casa");
    this.lazer = this.backlog.coluna("Lazer");
    this.carreira = this.backlog.coluna("Carreira");
  }

  /** O link de uma tela na gaveta, pelo clique (no computador, ela está aberta). */
  async irPelaGaveta(tela: "Agenda" | "Backlog"): Promise<void> {
    await this.backlog.casca.gaveta.link(tela).click();
  }

  /** O indicador do cabeçalho: o percentual e, no `title`, "N de M pontos". */
  async conferirIndicador(percentual: string, dica: string): Promise<void> {
    await expect(this.produtividade.indicador).toHaveText(percentual);
    await expect(this.produtividade.indicador).toHaveAttribute("title", dica);
  }

  /** Arrasta com o mouse e espera a API gravar o reordenar. */
  async arrastarEGravar(origem: Locator, destino: Parameters<typeof arrastar>[2]): Promise<void> {
    const gravou = this.backlog.proximaReordenacao();
    await arrastar(this.page, origem, destino);
    expect((await gravou).ok()).toBe(true);
  }

  /** Abre os detalhes de um item e confere o histórico. */
  async conferirHistorico(coluna: ColunaBacklog, titulo: string, linhas: string[]): Promise<void> {
    await coluna.cartao(titulo).abrir();
    expect(await this.detalhes.linhasDoHistorico()).toEqual(linhas);
  }

  async fecharDetalhes(): Promise<void> {
    await this.detalhes.fechar.click();
    await expect(this.page.getByRole("dialog")).toHaveCount(0);
  }
}

async function passo1CriarItens(j: Jornada): Promise<void> {
  await entrar(j.page, "/backlog", USUARIO_BACKLOG);
  await expect(j.casa.resumo).toHaveText("0 itens · 0 pts");

  await j.casa.criarComEnter("Consertar a torneira");
  await expect(j.casa.cartao("Consertar a torneira").raiz).toBeVisible();
  await j.casa.campoTitulo.press("Escape");
  await j.lazer.criarComEnter("Ler um livro");
  await expect(j.lazer.cartao("Ler um livro").peso).toHaveText("5 pts");
  await j.lazer.campoTitulo.press("Escape");
  await expect(j.lazer.resumo).toHaveText("4 itens · 16 pts");

  // Outra prioridade: o peso se troca nos detalhes.
  await j.casa.cartao("Consertar a torneira").abrir();
  await expect(j.detalhes.peso).toHaveValue("5");
  await j.detalhes.peso.selectOption("8");
  await j.detalhes.salvar.click();
  await expect(j.detalhes.dialogo).toHaveCount(0);
  await expect(j.casa.cartao("Consertar a torneira").peso).toHaveText("8 pts");
  await expect(j.casa.resumo).toHaveText("1 item · 8 pts");
}

async function passo2Arrastar(j: Jornada): Promise<void> {
  expect(await j.lazer.titulos()).toEqual([
    "Ver a série nova",
    "Visitar o museu",
    "Aprender violão",
    "Ler um livro",
  ]);
  await j.arrastarEGravar(
    j.lazer.cartao("Ler um livro").raiz,
    j.lazer.cartao("Ver a série nova").topo(),
  );
  await expect
    .poll(() => j.lazer.titulos())
    .toEqual(["Ler um livro", "Ver a série nova", "Visitar o museu", "Aprender violão"]);

  await j.arrastarEGravar(j.lazer.cartao("Visitar o museu").raiz, j.casa.adicionarUmItem);
  await expect.poll(() => j.casa.titulos()).toEqual(["Consertar a torneira", "Visitar o museu"]);
  await expect(j.casa.resumo).toHaveText("2 itens · 11 pts");
  await expect(j.lazer.resumo).toHaveText("3 itens · 13 pts");

  // A API gravou: a tela aberta de novo mostra o mesmo.
  await j.page.reload();
  await expect(j.casa.cartao("Visitar o museu").raiz).toBeVisible();
  expect(await j.casa.titulos()).toEqual(["Consertar a torneira", "Visitar o museu"]);
  expect(await j.lazer.titulos()).toEqual(["Ler um livro", "Ver a série nova", "Aprender violão"]);
}

async function passo3Agendar(j: Jornada): Promise<void> {
  const museu = j.casa.cartao("Visitar o museu");
  await expect(museu.marca).toHaveCount(0);
  await museu.abrir();
  await j.detalhes.agendar.click();
  // O formulário abre em hoje, no dia inteiro.
  await expect(j.detalhes.data).toHaveValue("2026-10-06");
  await expect(j.detalhes.diaInteiro).toBeChecked();
  await j.detalhes.agendarPara("2026-10-06", { inicio: "08:00", termino: "09:00" });

  await expect(museu.marca).toHaveText("ter, 06/10 · 08:00");
  // O item continua no quadro, no mesmo lugar.
  expect(await j.casa.titulos()).toEqual(["Consertar a torneira", "Visitar o museu"]);
}

async function passo4NaAgenda(j: Jornada): Promise<Locator> {
  const casca = j.backlog.casca;
  await j.casa.cartao("Visitar o museu").abrir();
  await j.detalhes.verNaAgenda.click();
  await casca.esperarCaminho("/semana/2026/10/6");
  await casca.cabecalho.escolherVisao("Dia");
  await casca.esperarCaminho("/dia/2026/10/6");

  const tarefa = j.grade.tarefa(j.grade.coluna(TER_06), "Visitar o museu");
  await expect(j.grade.iconePendente(tarefa)).toBeVisible();
  // A visita (08:00 – 09:00) já terminou: conta, pendente, como qualquer tarefa.
  await j.conferirIndicador("0%", "0 de 3 pontos");
  await tarefa.click();
  await expect(j.popover.titulo).toHaveText("Visitar o museu");
  await expect(j.popover.texto("Do backlog · entrou em 06/09/2026")).toBeVisible();
  // A tarefa leva a categoria que o arraste deu ao item.
  await expect(j.popover.texto("Casa")).toBeVisible();
  return tarefa;
}

async function passo5ConcluirNaAgenda(j: Jornada, tarefa: Locator): Promise<void> {
  await j.popover.concluir.click();
  await expect(j.aviso.aviso).toContainText("Tarefa concluída");
  await expect(j.grade.iconeConcluida(tarefa)).toBeVisible();
  await j.conferirIndicador("100%", "3 de 3 pontos");

  await j.irPelaGaveta("Backlog");
  await expect(j.casa.concluidos).toHaveText("Concluídos (1)");
  expect(await j.casa.titulos()).toEqual(["Consertar a torneira"]);
  await expect(j.casa.resumo).toHaveText("1 item · 8 pts");
  await j.casa.concluidos.click();
  expect(await j.casa.titulos(j.casa.listaConcluidos)).toEqual(["Visitar o museu"]);
}

async function passo6Desfazer(j: Jornada, tarefa: Locator): Promise<void> {
  // O aviso da conclusão seguiu da Agenda para o Backlog.
  await expect(j.aviso.aviso).toContainText("Tarefa concluída");
  await j.aviso.desfazer.click();
  await expect(j.aviso.aviso).toHaveCount(0);
  await expect(j.casa.concluidos).toHaveText("Concluídos (0)");
  expect(await j.casa.titulos()).toEqual(["Consertar a torneira", "Visitar o museu"]);
  await expect(j.casa.cartao("Visitar o museu").marca).toHaveText("ter, 06/10 · 08:00");

  // Na agenda, a tarefa voltou a pendente.
  await j.irPelaGaveta("Agenda");
  await j.backlog.casca.esperarCaminho("/dia/2026/10/6");
  await expect(j.grade.iconePendente(tarefa)).toBeVisible();
  await j.conferirIndicador("0%", "0 de 3 pontos");
}

async function passo7Atrasada(j: Jornada): Promise<void> {
  await j.page.clock.pauseAt(QUARTA_9H);
  await j.backlog.casca.abrir("/backlog");
  const museu = j.casa.cartao("Visitar o museu");
  await expect(museu.marca).toHaveText("Atrasado desde ter, 06/10");

  await j.conferirHistorico(j.casa, "Visitar o museu", ["ter, 06/10 · 08:00 às 09:00 · atrasado"]);
  await expect(j.detalhes.agendar).toBeDisabled();
  await j.detalhes.naoFizEAgendar.click();
  await expect(j.detalhes.formulario).toHaveAccessibleName("Não fiz e agendar de novo");
  await j.detalhes.agendarPara("2026-10-09", { inicio: "18:00", termino: "19:00" });

  await expect(museu.marca).toHaveText("sex, 09/10 · 18:00");
  await j.conferirHistorico(j.casa, "Visitar o museu", [
    "sex, 09/10 · 18:00 às 19:00 · agendado",
    "ter, 06/10 · 08:00 às 09:00 · Não fiz",
  ]);
  await expect(j.detalhes.naoFizEAgendar).toHaveCount(0);
  await j.fecharDetalhes();
}

async function passo8ConcluirDireto(j: Jornada): Promise<void> {
  await j.casa.cartao("Consertar a torneira").abrir();
  await j.detalhes.concluir.click();
  await expect(j.aviso.aviso).toContainText("Item concluído");
  await expect(j.detalhes.dialogo).toHaveCount(0);
  await expect(j.casa.concluidos).toHaveText("Concluídos (1)");
  await expect(j.casa.resumo).toHaveText("1 item · 3 pts");

  // Na agenda, a tarefa concluída hoje, sem hora: ela entra na carga de hoje
  // (8 pontos, sem horas), mas só conta na produtividade quando o dia
  // acabar. Na semana, conta só a "Não fiz" de terça (3); a de sexta ainda
  // não terminou.
  await j.irPelaGaveta("Agenda");
  await j.backlog.casca.esperarCaminho("/semana/2026/10/7");
  const torneira = j.grade.tarefa(j.grade.diaInteiro(QUA_07), "Consertar a torneira");
  const cargaDeHoje = j.produtividade.planejadoDoDia(
    j.backlog.casca.areaPrincipal.coluna(QUA_07),
  );
  await expect(j.grade.iconeConcluida(torneira)).toBeVisible();
  await expect(cargaDeHoje).toHaveAccessibleName("Planejado do dia: 8 pts");
  await j.conferirIndicador("0%", "0 de 3 pontos");

  await expect(j.aviso.aviso).toContainText("Item concluído");
  await j.aviso.desfazer.click();
  await expect(j.aviso.aviso).toHaveCount(0);
  await expect(torneira).toHaveCount(0);
  await expect(cargaDeHoje).toHaveCount(0);
  await j.conferirIndicador("0%", "0 de 3 pontos");

  await j.irPelaGaveta("Backlog");
  await expect(j.casa.concluidos).toHaveText("Concluídos (0)");
  expect(await j.casa.titulos()).toEqual(["Consertar a torneira", "Visitar o museu"]);
}

async function passo9Excluir(j: Jornada): Promise<void> {
  await j.casa.cartao("Visitar o museu").abrir();
  await j.detalhes.excluir.click();
  await expect(j.detalhes.confirmacao).toBeVisible();
  await j.detalhes.confirmarExclusao.click();
  await expect(j.aviso.aviso).toContainText("Item excluído");
  await expect(j.page.getByRole("dialog")).toHaveCount(0);
  await expect(j.casa.cartao("Visitar o museu").raiz).toHaveCount(0);
  await expect(j.casa.resumo).toHaveText("1 item · 8 pts");

  await j.aviso.desfazer.click();
  await expect(j.aviso.aviso).toHaveCount(0);
  await expect(j.casa.cartao("Visitar o museu").marca).toHaveText("sex, 09/10 · 18:00");
  expect(await j.casa.titulos()).toEqual(["Consertar a torneira", "Visitar o museu"]);
  await expect(j.casa.resumo).toHaveText("2 itens · 11 pts");
  // Voltou com o histórico: as tarefas se religaram ao item.
  await j.conferirHistorico(j.casa, "Visitar o museu", [
    "sex, 09/10 · 18:00 às 19:00 · agendado",
    "ter, 06/10 · 08:00 às 09:00 · Não fiz",
  ]);
  await j.fecharDetalhes();
}

test("no computador, o item vai do quadro à agenda e volta: criar, arrastar, agendar, concluir, desfazer, reagendar a atrasada, concluir direto e excluir", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const j = new Jornada(page);
  await test.step("1. criar itens em duas listas, com pesos diferentes", () => passo1CriarItens(j));
  await test.step("2. arrastar: reordenar a lista e trocar de categoria", () => passo2Arrastar(j));
  await test.step("3. agendar para hoje", () => passo3Agendar(j));
  const tarefa = await test.step("4. no Dia, a tarefa diz que veio do backlog", () => passo4NaAgenda(j));
  await test.step("5. concluir na agenda leva o item aos concluídos", () => passo5ConcluirNaAgenda(j, tarefa));
  await test.step("6. desfazer pelo aviso devolve o item e a tarefa", () => passo6Desfazer(j, tarefa));
  await test.step("7. na quarta, a atrasada: \"Não fiz e agendar de novo\"", () => passo7Atrasada(j));
  await test.step("8. \"Concluir\" direto cria a tarefa concluída hoje, e Desfazer a apaga", () => passo8ConcluirDireto(j));
  await test.step("9. excluir e desfazer devolve o item com o histórico", () => passo9Excluir(j));
});

/** O seletor Dia / Semana do cabeçalho, pelo toque. */
async function escolherVisaoPeloToque(j: Jornada, nome: "Dia" | "Semana"): Promise<void> {
  await j.backlog.casca.cabecalho.seletorVisao.tap();
  await j.page.getByRole("menuitemradio", { name: nome }).tap();
  await expect(j.page.getByRole("menu")).toHaveCount(0);
}

/** Abre a gaveta (a folha pela esquerda) pelo ≡ e toca no link do Backlog. */
async function voltarAoBacklogPeloToque(j: Jornada): Promise<void> {
  const casca = j.backlog.casca;
  await casca.cabecalho.menuPrincipal.tap();
  await expect(casca.gaveta.folha).toBeVisible();
  await casca.gaveta.link("Backlog").tap();
  await expect(casca.gaveta.folha).toHaveCount(0);
  await casca.esperarCaminho("/backlog");
}

async function noCelularCriarEArrastar(j: Jornada): Promise<void> {
  await entrar(j.page, "/backlog", USUARIO_BACKLOG);
  await j.carreira.adicionarUmItem.tap();
  await j.carreira.campoTitulo.fill("Revisar o portfólio");
  await j.carreira.campoTitulo.press("Enter");
  await expect(j.carreira.cartao("Revisar o portfólio").raiz).toBeVisible();
  await j.carreira.campoTitulo.press("Escape");
  await expect(j.carreira.resumo).toHaveText("3 itens · 16 pts");

  // O toque longo arrasta o cartão novo para o topo da lista.
  const gravou = j.backlog.proximaReordenacao();
  await segurarEArrastar(
    j.page,
    j.carreira.cartao("Revisar o portfólio").raiz,
    j.carreira.cartao("Estudar direito administrativo").topo(),
  );
  expect((await gravou).ok()).toBe(true);
  await expect
    .poll(() => j.carreira.titulos())
    .toEqual(["Revisar o portfólio", "Estudar direito administrativo", "Atualizar o currículo"]);
}

async function noCelularAgendarEConcluir(j: Jornada): Promise<void> {
  const curriculo = j.carreira.cartao("Atualizar o currículo");
  await curriculo.tocar();
  await j.detalhes.agendar.tap();
  await j.detalhes.agendarPara("2026-10-06", { inicio: "19:00", termino: "20:00" });
  await expect(curriculo.marca).toHaveText("ter, 06/10 · 19:00");

  await curriculo.tocar();
  await j.detalhes.verNaAgenda.tap();
  await j.backlog.casca.esperarCaminho("/semana/2026/10/6");
  await escolherVisaoPeloToque(j, "Dia");
  await j.backlog.casca.esperarCaminho("/dia/2026/10/6");
  await j.grade.tarefa(j.grade.coluna(TER_06), "Atualizar o currículo").tap();
  await expect(j.popover.texto("Do backlog · entrou em 01/08/2024")).toBeVisible();
  await j.popover.concluir.tap();
  await expect(j.aviso.aviso).toContainText("Tarefa concluída");
}

async function noCelularDesfazerNoBacklog(j: Jornada): Promise<void> {
  await voltarAoBacklogPeloToque(j);
  await expect(j.carreira.concluidos).toHaveText("Concluídos (1)");
  expect(await j.carreira.titulos()).toEqual([
    "Revisar o portfólio",
    "Estudar direito administrativo",
  ]);

  await j.aviso.desfazer.tap();
  await expect(j.aviso.aviso).toHaveCount(0);
  await expect(j.carreira.concluidos).toHaveText("Concluídos (0)");
  expect(await j.carreira.titulos()).toEqual([
    "Revisar o portfólio",
    "Estudar direito administrativo",
    "Atualizar o currículo",
  ]);
  await expect(j.carreira.cartao("Atualizar o currículo").marca).toHaveText(
    "ter, 06/10 · 19:00",
  );
  await semRolagemHorizontal(j.page);
  await semRolagemHorizontalNoPainel(j.page, j.backlog.quadro);
}

test.describe("no celular", () => {
  // O Pixel 7 de `suporte/celular.ts`, sem o `defaultBrowserType`, que não vale
  // num `describe` (é o mesmo Chromium do projeto).
  test.use({
    viewport: CELULAR.viewport,
    userAgent: CELULAR.userAgent,
    deviceScaleFactor: CELULAR.deviceScaleFactor,
    isMobile: CELULAR.isMobile,
    hasTouch: CELULAR.hasTouch,
  });

  test("o item se cria, se arrasta pelo toque longo, se agenda pela folha e se conclui na agenda, e o Desfazer no Backlog o devolve", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const j = new Jornada(page);
    await test.step("criar pelo toque e arrastar pelo toque longo", () => noCelularCriarEArrastar(j));
    await test.step("agendar pela folha e concluir na folha da agenda", () => noCelularAgendarEConcluir(j));
    await test.step("desfazer no Backlog devolve o item", () => noCelularDesfazerNoBacklog(j));
  });
});
