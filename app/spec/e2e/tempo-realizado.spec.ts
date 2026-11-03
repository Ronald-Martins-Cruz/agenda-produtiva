import { expect, test, type Page, type Request } from "@playwright/test";

import { AvisoDesfazer } from "./suporte/AvisoDesfazer";
import { CELULAR, caixaDe, semRolagemHorizontal } from "./suporte/celular";
import { DialogoEscopo } from "./suporte/DialogoEscopo";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PaginaAnalise } from "./suporte/PaginaAnalise";
import { PaginaEdicao } from "./suporte/PaginaEdicao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { lerPortas } from "./suporte/portas";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// O tempo realizado na tela (escopo v3.2 §2, fase 58): a linha "Feito em 5 h
// de 5 h" nos detalhes da concluída com duração, que o clique no tempo
// corrige, com o aviso "Tempo alterado · Desfazer"; o mesmo campo na página
// de edição; e os pontos concluídos com uma casa, para baixo, em toda a tela.
//
// "Hoje" = terça, 06/10/2026. Os cenários usam a semana de 13 a 19/09/2026,
// em que o usuário 1 não tem nenhuma tarefa na massa: o que cada um precisa
// ele cria pela API, com a sessão de quem entrou, na categoria "Saúde ›
// Alimentação". Todos os dias dela já passaram, então tudo conta. Os
// cenários gravam: cada um começa da massa, e o arquivo a devolve no fim.
const SEG_14 = "segunda-feira, 14 de setembro de 2026";
const TER_15 = "terça-feira, 15 de setembro de 2026";
const QUA_16 = "quarta-feira, 16 de setembro de 2026";
const DIA_15 = "/dia/2026/9/15";
const SEMANA_15 = "/semana/2026/9/15";
const ANALISE_15 = "/analise/semana/2026/9/15";

type NovaTarefa = {
  titulo: string;
  data: string;
  hora: string | null;
  horaFim: string | null;
  duracaoMinutos?: number | null;
  peso: number;
  repeticao?: unknown;
};

/**
 * Um pedido à API de dentro da página, com a sessão de quem entrou (o
 * `fetch` do app), para montar o que o cenário precisa. Chame depois de
 * `entrar`, e recarregue a tela depois. Devolve o corpo da resposta.
 */
async function pedirNaApi(
  page: Page,
  caminho: string,
  metodo: string,
  corpo?: unknown,
): Promise<unknown> {
  const { status, resposta } = await page.evaluate(
    async ({ url, metodo, corpo }) => {
      const res = await fetch(url, {
        method: metodo,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: corpo === undefined ? null : JSON.stringify(corpo),
      });
      return { status: res.status, resposta: (await res.json()) as unknown };
    },
    { url: `http://localhost:${String(lerPortas().api)}${caminho}`, metodo, corpo },
  );
  expect(status, `${metodo} ${caminho}`).toBeLessThan(300);
  return resposta;
}

/** O id de "Alimentação", subcategoria de "Saúde", na lista do usuário. */
async function idDeAlimentacao(page: Page): Promise<number> {
  const arvore = (await pedirNaApi(page, "/categorias", "GET")) as {
    nome: string;
    subcategorias: { id: number; nome: string }[];
  }[];
  const saude = arvore.find((categoria) => categoria.nome === "Saúde");
  const alimentacao = saude?.subcategorias.find((sub) => sub.nome === "Alimentação");
  if (alimentacao === undefined) {
    throw new Error("a massa não tem Saúde › Alimentação");
  }
  return alimentacao.id;
}

/** Cria a tarefa (`POST /tarefas`) e devolve o id. */
async function criarTarefa(page: Page, dados: NovaTarefa): Promise<number> {
  const categoriaId = await idDeAlimentacao(page);
  const corpo = (await pedirNaApi(page, "/tarefas", "POST", {
    descricao: "",
    duracaoMinutos: null,
    ...dados,
    categoriaId,
  })) as { tarefa: { id: number } };
  return corpo.tarefa.id;
}

/** O alvo de uma rota por ocorrência: a avulsa, ou a ocorrência `dataOriginal` da série. */
function comOcorrencia(corpo: object, dataOriginal?: string): object {
  return dataOriginal === undefined ? corpo : { ...corpo, dataOriginal };
}

async function concluir(page: Page, id: number, dataOriginal?: string): Promise<void> {
  await pedirNaApi(
    page,
    `/tarefas/${String(id)}/conclusao`,
    "PUT",
    comOcorrencia({ concluida: true }, dataOriginal),
  );
}

async function informarTempo(page: Page, id: number, minutos: number): Promise<void> {
  await pedirNaApi(page, `/tarefas/${String(id)}/tempo-realizado`, "PUT", { minutos });
}

/** Cria uma tarefa com hora no dia 15/09, já concluída, e devolve o id. */
async function concluidaNo15(
  page: Page,
  titulo: string,
  hora: string,
  horaFim: string,
): Promise<number> {
  const id = await criarTarefa(page, { titulo, data: "2026-09-15", hora, horaFim, peso: 5 });
  await concluir(page, id);
  return id;
}

/** O próximo `PUT /tarefas/:id/tempo-realizado` que sair do navegador. */
function proximoTempo(page: Page): Promise<Request> {
  return page.waitForRequest(
    (pedido) =>
      pedido.method() === "PUT" && /\/tarefas\/\d+\/tempo-realizado$/.test(pedido.url()),
  );
}

/** Um pedido de gravar da página de edição: o do tempo realizado ou o `PATCH`. */
type PedidoDaEdicao = { rota: "tempo" | "patch"; corpo: unknown };

/**
 * Os pedidos de gravar da página de edição (o `PUT .../tempo-realizado` e o
 * `PATCH /tarefas/:id`), na ordem em que saem do navegador, a partir de
 * agora. A lista cresce sozinha enquanto a página roda.
 */
function pedidosDaEdicao(page: Page): PedidoDaEdicao[] {
  const pedidos: PedidoDaEdicao[] = [];
  page.on("request", (pedido) => {
    if (pedido.method() === "PUT" && /\/tarefas\/\d+\/tempo-realizado$/.test(pedido.url())) {
      pedidos.push({ rota: "tempo", corpo: pedido.postDataJSON() });
    } else if (pedido.method() === "PATCH" && /\/tarefas\/\d+$/.test(pedido.url())) {
      pedidos.push({ rota: "patch", corpo: pedido.postDataJSON() });
    }
  });
  return pedidos;
}

/** Entra em `caminho`, monta os dados pela API (`montar`) e recarrega a tela. */
async function entrarCom(
  page: Page,
  caminho: string,
  montar: () => Promise<unknown>,
): Promise<void> {
  const casca = await entrar(page, caminho);
  await montar();
  await page.reload();
  await casca.esperar();
}

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

// A linha "Feito em" nos detalhes, no largo.
test("concluir dá \"Feito em 5 h de 5 h\", e corrigir para 4 h deixa o painel e o % do dia em 4 de 5 pontos, 80%", async ({
  page,
}) => {
  const casca = await entrar(page, DIA_15);
  await criarTarefa(page, {
    titulo: "Estudar",
    data: "2026-09-15",
    hora: "08:00",
    horaFim: "13:00",
    peso: 5,
  });
  await page.reload();
  await casca.esperar();
  const grade = new GradeHorarios(page);
  const detalhes = new PopoverDetalhes(page);
  const aviso = new AvisoDesfazer(page);
  const produtividade = new Produtividade(page);
  const doDia = produtividade.doDia(casca.areaPrincipal.coluna(TER_15));
  const estudar = grade.tarefa(grade.coluna(TER_15), "Estudar");

  // A pendente não tem a linha; concluir continua um clique só.
  await estudar.click();
  await expect(detalhes.titulo).toHaveText("Estudar");
  await expect(detalhes.linhaFeitoEm).toHaveCount(0);
  await detalhes.concluir.click();
  await expect(detalhes.dialogo).toHaveCount(0);
  await expect(produtividade.pontosDoPainel).toHaveText("5 de 5 pontos");

  await estudar.click();
  await expect(detalhes.texto("Feito em 5 h de 5 h")).toBeVisible();

  // O clique no tempo abre o campo com ele; fora de 1 min a 23 h 59, o aviso
  // e o Salvar desabilitado; Cancelar volta à linha sem mandar nada.
  await detalhes.tempoFeito.click();
  await detalhes.campoFeitoEm.conferir("5", "0");
  await detalhes.campoFeitoEm.preencher("0", "0");
  await expect(detalhes.campoFeitoEm.aviso).toBeVisible();
  await expect(detalhes.salvarTempo).toBeDisabled();
  await detalhes.cancelarTempo.click();
  await expect(detalhes.campoFeitoEm.grupo).toHaveCount(0);
  await expect(detalhes.texto("Feito em 5 h de 5 h")).toBeVisible();

  await detalhes.tempoFeito.click();
  await detalhes.campoFeitoEm.preencher("4", "0");
  const pedido = proximoTempo(page);
  await detalhes.salvarTempo.click();
  expect((await pedido).postDataJSON()).toEqual({ minutos: 240 });
  await expect(detalhes.dialogo).toHaveCount(0);
  await expect(aviso.aviso).toContainText("Tempo alterado");
  await expect(aviso.desfazer).toBeVisible();

  await expect(produtividade.pontosDoPainel).toHaveText("4 de 5 pontos");
  await expect(produtividade.percentualDoPainel).toHaveText("80%");
  await expect(doDia).toHaveAccessibleName("Produtividade do dia: 80%");
  await expect(doDia).toHaveAttribute("title", "4 de 5 pontos");

  await estudar.click();
  await expect(detalhes.texto("Feito em 4 h de 5 h")).toBeVisible();
});

test("Desfazer a correção pelo aviso volta a 5 de 5 pontos e ao tempo planejado", async ({
  page,
}) => {
  await entrarCom(page, DIA_15, () => concluidaNo15(page, "Estudar", "08:00", "13:00"));
  const grade = new GradeHorarios(page);
  const detalhes = new PopoverDetalhes(page);
  const aviso = new AvisoDesfazer(page);
  const produtividade = new Produtividade(page);
  const estudar = grade.tarefa(grade.coluna(TER_15), "Estudar");

  await estudar.click();
  await detalhes.tempoFeito.click();
  await detalhes.campoFeitoEm.preencher("4", "0");
  await detalhes.salvarTempo.click();
  await expect(produtividade.pontosDoPainel).toHaveText("4 de 5 pontos");

  await aviso.desfazer.click();
  await expect(aviso.aviso).toHaveCount(0);
  await expect(produtividade.pontosDoPainel).toHaveText("5 de 5 pontos");
  await expect(produtividade.percentualDoPainel).toHaveText("100%");
  await estudar.click();
  await expect(detalhes.texto("Feito em 5 h de 5 h")).toBeVisible();
});

test("uma tarefa de 60 min e peso 5 feita em 50 dá 4,1 de 5 pontos no painel, no indicador, no % do dia e na Análise", async ({
  page,
}) => {
  const casca = await entrar(page, DIA_15);
  await concluidaNo15(page, "Ler", "09:00", "10:00");
  await page.reload();
  await casca.esperar();
  const grade = new GradeHorarios(page);
  const detalhes = new PopoverDetalhes(page);
  const produtividade = new Produtividade(page);

  await grade.tarefa(grade.coluna(TER_15), "Ler").click();
  await expect(detalhes.texto("Feito em 1 h de 1 h")).toBeVisible();
  await detalhes.tempoFeito.click();
  await detalhes.campoFeitoEm.preencher("0", "50");
  await detalhes.salvarTempo.click();

  // 5 × 50 ÷ 60 = 4,166…: uma casa, para baixo, sem arredondar para 4,2.
  await expect(produtividade.pontosDoPainel).toHaveText("4,1 de 5 pontos");
  await expect(produtividade.percentualDoPainel).toHaveText("83%");
  await expect(produtividade.indicador).toHaveAttribute("title", "4,1 de 5 pontos");
  await expect(
    produtividade.doDia(casca.areaPrincipal.coluna(TER_15)),
  ).toHaveAttribute("title", "4,1 de 5 pontos");

  await page.goto(ANALISE_15);
  const analise = new PaginaAnalise(page);
  await analise.esperarValores("Total", ["5", "4,1", "83%"]);
  await analise.esperarValores("Saúde", ["5", "4,1", "83%"]);
  await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute(
    "title",
    "4,1 de 5 pontos",
  );
  const concluido = analise.pizza("Concluído");
  await expect(concluido.marca("Saúde: 4,1 pontos, 100%")).toBeVisible();
  await expect(concluido.itensDaLegenda()).toHaveText(["Saúde4,1"]);
  await expect(analise.barras.marca("Saúde, ter 15: 4,1 pontos")).toBeVisible();
  await analise.barras.marca("Saúde, ter 15: 4,1 pontos").hover();
  await expect(analise.barras.texto("Saúde, ter 15: 4,1 pontos")).toBeVisible();
});

test("numa ocorrência de repetida, corrigir não pergunta o escopo, e só ela muda", async ({
  page,
}) => {
  await entrarCom(page, SEMANA_15, async () => {
    const id = await criarTarefa(page, {
      titulo: "Correr",
      data: "2026-09-14",
      hora: "08:00",
      horaFim: "09:00",
      peso: 5,
      repeticao: { frequencia: "diaria", intervalo: 1, termino: { tipo: "apos", ocorrencias: 3 } },
    });
    await concluir(page, id, "2026-09-14");
    await concluir(page, id, "2026-09-15");
  });
  const grade = new GradeHorarios(page);
  const detalhes = new PopoverDetalhes(page);
  const produtividade = new Produtividade(page);
  await expect(produtividade.pontosDoPainel).toHaveText("10 de 15 pontos");

  await grade.tarefa(grade.coluna(TER_15), "Correr").click();
  await expect(detalhes.texto("Feito em 1 h de 1 h")).toBeVisible();
  await detalhes.tempoFeito.click();
  await detalhes.campoFeitoEm.preencher("0", "30");
  const pedido = proximoTempo(page);
  await detalhes.salvarTempo.click();
  expect((await pedido).postDataJSON()).toEqual({
    minutos: 30,
    dataOriginal: "2026-09-15",
  });
  await expect(page.getByRole("dialog", { name: /recorrente/ })).toHaveCount(0);
  await expect(produtividade.pontosDoPainel).toHaveText("7,5 de 15 pontos");
  await expect(produtividade.percentualDoPainel).toHaveText("50%");

  await grade.tarefa(grade.coluna(TER_15), "Correr").click();
  await expect(detalhes.texto("Feito em 30 min de 1 h")).toBeVisible();
  await page.keyboard.press("Escape");
  await grade.tarefa(grade.coluna(SEG_14), "Correr").click();
  await expect(detalhes.texto("Feito em 1 h de 1 h")).toBeVisible();
});

test("a pendente, a \"Não fiz\" e a de dia inteiro sem duração não têm \"Feito em\"; a de dia inteiro com duração tem", async ({
  page,
}) => {
  await entrarCom(page, SEMANA_15, async () => {
    await criarTarefa(page, {
      titulo: "Pendente",
      data: "2026-09-14",
      hora: "10:00",
      horaFim: "11:00",
      peso: 5,
    });
    const naoFiz = await criarTarefa(page, {
      titulo: "Largada",
      data: "2026-09-14",
      hora: "14:00",
      horaFim: "15:00",
      peso: 5,
    });
    await pedirNaApi(page, `/tarefas/${String(naoFiz)}/nao-feita`, "PUT", { naoFeita: true });
    await concluir(
      page,
      await criarTarefa(page, {
        titulo: "Sem duracao",
        data: "2026-09-15",
        hora: null,
        horaFim: null,
        peso: 5,
      }),
    );
    await concluir(
      page,
      await criarTarefa(page, {
        titulo: "Com duracao",
        data: "2026-09-16",
        hora: null,
        horaFim: null,
        duracaoMinutos: 120,
        peso: 5,
      }),
    );
  });
  const grade = new GradeHorarios(page);
  const detalhes = new PopoverDetalhes(page);

  for (const [onde, titulo] of [
    [grade.coluna(SEG_14), "Pendente"],
    [grade.coluna(SEG_14), "Largada"],
    [grade.diaInteiro(TER_15), "Sem duracao"],
  ] as const) {
    await grade.tarefa(onde, titulo).click();
    await expect(detalhes.titulo).toHaveText(titulo);
    await expect(detalhes.linhaFeitoEm).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(detalhes.dialogo).toHaveCount(0);
  }

  await grade.tarefa(grade.diaInteiro(QUA_16), "Com duracao").click();
  await expect(detalhes.texto("Feito em 2 h de 2 h")).toBeVisible();
  await detalhes.tempoFeito.click();
  await detalhes.campoFeitoEm.conferir("2", "0");
});

test("desmarcar a conclusão e concluir de novo volta ao planejado", async ({ page }) => {
  await entrarCom(page, DIA_15, async () => {
    const id = await concluidaNo15(page, "Estudar", "08:00", "13:00");
    await informarTempo(page, id, 240);
  });
  const grade = new GradeHorarios(page);
  const detalhes = new PopoverDetalhes(page);
  const produtividade = new Produtividade(page);
  const estudar = grade.tarefa(grade.coluna(TER_15), "Estudar");

  await expect(produtividade.pontosDoPainel).toHaveText("4 de 5 pontos");
  await estudar.click();
  await expect(detalhes.texto("Feito em 4 h de 5 h")).toBeVisible();
  await detalhes.desmarcar.click();
  await expect(produtividade.pontosDoPainel).toHaveText("0 de 5 pontos");

  await estudar.click();
  await expect(detalhes.linhaFeitoEm).toHaveCount(0);
  await detalhes.concluir.click();
  await expect(produtividade.pontosDoPainel).toHaveText("5 de 5 pontos");
  await estudar.click();
  await expect(detalhes.texto("Feito em 5 h de 5 h")).toBeVisible();
});

test("a Análise em Horas soma o realizado no concluído, e o cumprimento passa de 100% sem quebrar a tabela, as pizzas e as barras", async ({
  page,
}) => {
  await entrarCom(page, ANALISE_15, async () => {
    const id = await concluidaNo15(page, "Estudar", "10:00", "12:00");
    await informarTempo(page, id, 150);
  });
  const analise = new PaginaAnalise(page);

  // Em pontos, o teto no peso: 5 de 5.
  await analise.esperarValores("Total", ["5", "5", "100%"]);

  await analise.mostrar("Horas");
  await analise.esperarValores("Total", ["2 h", "2 h 30", "125%"]);
  await analise.esperarValores("Saúde", ["2 h", "2 h 30", "125%"]);
  await expect(analise.celula("Saúde", "Cumprimento")).toHaveAttribute(
    "title",
    "2 h 30 de 2 h",
  );
  await expect(analise.pizza("Planejado").marca("Saúde: 2 h, 100%")).toBeVisible();
  await expect(analise.pizza("Concluído").marca("Saúde: 2 h 30, 100%")).toBeVisible();
  await expect(analise.pizza("Concluído").itensDaLegenda()).toHaveText(["Saúde2 h 30"]);
  await expect(analise.barras.marca("Saúde, ter 15: 2 h 30")).toBeVisible();
  await expect(analise.barras.texto("2 h")).toBeVisible();
});

// A página de edição.
test("a concluída com duração tem o campo \"Feito em\": mudar só ele manda só o tempo, e com outro campo vão os dois", async ({
  page,
}) => {
  await entrarCom(page, DIA_15, async () => {
    await concluidaNo15(page, "Estudar", "08:00", "13:00");
    await criarTarefa(page, {
      titulo: "Pendente",
      data: "2026-09-15",
      hora: "14:00",
      horaFim: "15:00",
      peso: 5,
    });
  });
  const grade = new GradeHorarios(page);
  const detalhes = new PopoverDetalhes(page);
  const produtividade = new Produtividade(page);
  const edicao = new PaginaEdicao(page);
  const pedidos = pedidosDaEdicao(page);

  // A pendente não tem o campo.
  await grade.tarefa(grade.coluna(TER_15), "Pendente").click();
  await detalhes.editar.click();
  await edicao.esperar();
  await expect(edicao.feitoEm.grupo).toHaveCount(0);
  await edicao.fechar.click();

  await grade.tarefa(grade.coluna(TER_15), "Estudar").click();
  await detalhes.editar.click();
  await edicao.esperar();
  await edicao.feitoEm.conferir("5", "0");
  await edicao.feitoEm.preencher("0", "0");
  await expect(edicao.feitoEm.aviso).toBeVisible();
  await expect(edicao.salvar).toBeDisabled();

  // Mudar só o tempo conta como mudança.
  await edicao.feitoEm.preencher("3", "30");
  await edicao.fechar.click();
  await expect(edicao.dialogoDescartar).toBeVisible();
  await edicao.continuarEditando.click();
  await edicao.salvar.click();
  // A pendente do mesmo dia também conta: 3,5 de 10.
  await expect(produtividade.pontosDoPainel).toHaveText("3,5 de 10 pontos");
  await expect(produtividade.percentualDoPainel).toHaveText("35%");
  expect(pedidos).toEqual([{ rota: "tempo", corpo: { minutos: 210 } }]);

  // Com o título junto, a rota do tempo leva o tempo, antes, e o PATCH, o título.
  await grade.tarefa(grade.coluna(TER_15), "Estudar").click();
  await expect(detalhes.texto("Feito em 3 h 30 de 5 h")).toBeVisible();
  await detalhes.editar.click();
  await edicao.esperar();
  await edicao.feitoEm.conferir("3", "30");
  await edicao.titulo.fill("Estudar muito");
  await edicao.feitoEm.preencher("4", "");
  await edicao.salvar.click();
  await expect(produtividade.pontosDoPainel).toHaveText("4 de 10 pontos");
  expect(pedidos.slice(1)).toEqual([
    { rota: "tempo", corpo: { minutos: 240 } },
    { rota: "patch", corpo: { titulo: "Estudar muito" } },
  ]);
  await grade.tarefa(grade.coluna(TER_15), "Estudar muito").click();
  await expect(detalhes.texto("Feito em 4 h de 5 h")).toBeVisible();
});

test("numa ocorrência concluída de repetida, com \"Esta e as seguintes\", o tempo vai antes do PATCH e fica na ocorrência depois do corte", async ({
  page,
}) => {
  await entrarCom(page, SEMANA_15, async () => {
    const id = await criarTarefa(page, {
      titulo: "Correr",
      data: "2026-09-14",
      hora: "08:00",
      horaFim: "09:00",
      peso: 5,
      repeticao: { frequencia: "diaria", intervalo: 1, termino: { tipo: "apos", ocorrencias: 3 } },
    });
    await concluir(page, id, "2026-09-15");
  });
  const grade = new GradeHorarios(page);
  const detalhes = new PopoverDetalhes(page);
  const produtividade = new Produtividade(page);
  const edicao = new PaginaEdicao(page);
  const escopo = new DialogoEscopo(page, "Editar tarefa recorrente");
  const pedidos = pedidosDaEdicao(page);
  await expect(produtividade.pontosDoPainel).toHaveText("5 de 15 pontos");

  await grade.tarefa(grade.coluna(TER_15), "Correr").click();
  await detalhes.editar.click();
  await edicao.esperar();
  await edicao.feitoEm.conferir("1", "0");
  await edicao.titulo.fill("Correr longe");
  await edicao.feitoEm.preencher("0", "30");
  await edicao.salvar.click();
  await escopo.escolher("Esta e as seguintes");

  // "Esta e as seguintes" corta a série no dia 15: o tempo, mandado antes,
  // anda com a conclusão para a série nova.
  await expect(produtividade.pontosDoPainel).toHaveText("2,5 de 15 pontos");
  expect(pedidos).toEqual([
    { rota: "tempo", corpo: { minutos: 30, dataOriginal: "2026-09-15" } },
    {
      rota: "patch",
      corpo: { titulo: "Correr longe", escopo: "seguintes", dataOriginal: "2026-09-15" },
    },
  ]);
  await grade.tarefa(grade.coluna(TER_15), "Correr longe").click();
  await expect(detalhes.texto("Feito em 30 min de 1 h")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(grade.tarefa(grade.coluna(SEG_14), "Correr")).toBeVisible();
});

test.describe("no celular", () => {
  test.use({
    viewport: CELULAR.viewport,
    userAgent: CELULAR.userAgent,
    deviceScaleFactor: CELULAR.deviceScaleFactor,
    isMobile: true,
    hasTouch: true,
  });

  test("corrigir pela folha dos detalhes, com o campo dentro dela e sem rolagem horizontal", async ({
    page,
  }) => {
    await entrarCom(page, DIA_15, () => concluidaNo15(page, "Estudar", "08:00", "13:00"));
    const grade = new GradeHorarios(page);
    const detalhes = new PopoverDetalhes(page);
    const aviso = new AvisoDesfazer(page);
    const produtividade = new Produtividade(page);
    const estudar = grade.tarefa(grade.coluna(TER_15), "Estudar");

    await estudar.tap();
    await expect(detalhes.texto("Feito em 5 h de 5 h")).toBeVisible();
    await detalhes.tempoFeito.tap();
    await expect(detalhes.campoFeitoEm.grupo).toBeVisible();
    const folha = await caixaDe(detalhes.dialogo);
    for (const parte of [detalhes.campoFeitoEm.grupo, detalhes.salvarTempo]) {
      const caixa = await caixaDe(parte);
      expect(caixa.x).toBeGreaterThanOrEqual(folha.x);
      expect(caixa.x + caixa.width).toBeLessThanOrEqual(folha.x + folha.width);
    }
    await semRolagemHorizontal(page);

    await detalhes.campoFeitoEm.preencher("4", "0");
    await detalhes.salvarTempo.tap();
    await expect(aviso.aviso).toContainText("Tempo alterado");
    await expect(produtividade.indicador).toHaveText("80%");
    await expect(produtividade.indicador).toHaveAttribute("title", "4 de 5 pontos");
    await estudar.tap();
    await expect(detalhes.texto("Feito em 4 h de 5 h")).toBeVisible();
  });
});
