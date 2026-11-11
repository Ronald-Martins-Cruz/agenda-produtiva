import { expect, test, type Page, type Request } from "@playwright/test";

import { restaurarMassa } from "./suporte/massa";
import { PaginaMetas, USUARIO_METAS } from "./suporte/Metas";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A massa do usuário das metas (api/sql/teste/080-metas.sql). O agora é
// terça, 06/10/2026, 10:00, em São Paulo; a semana de hoje vai de 04 a
// 10/10. Os números das metas são da API (fase 57), das tarefas da massa, e
// contam só o que já terminou (design §4.1); o cabeçalho do arquivo da massa
// os conta um a um. Os cenários que criam, editam,
// encerram ou excluem gravam: cada cenário começa da massa, e o arquivo a
// devolve no fim.

const ATIVIDADE_FISICA = "Saúde › Atividade física · 3 vezes por semana";
const TODAS = "Todas as tarefas · 80% de produtividade por semana";
const CONCURSOS = "Carreira › Concursos · 10 h por semana";
const ATIVIDADE_FISICA_FIXA = "Saúde › Atividade física · 1 h · de 01/10 a 31/10";
const TRATAMENTO = "Saúde › Tratamento da dor · 80% · de 01/10 a 31/12";
const FAR_FUTURA = "FAR · 4 vezes · de 01/12 a 31/12";
const SONO = "Saúde › Sono · 5 vezes por semana · até 26/09";
const SAUDE = "Saúde · 2 h · de 01/09 a 30/09";

const EM_ANDAMENTO = [
  ATIVIDADE_FISICA,
  TODAS,
  CONCURSOS,
  ATIVIDADE_FISICA_FIXA,
  TRATAMENTO,
  FAR_FUTURA,
];

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

async function abrirMetas(page: Page): Promise<PaginaMetas> {
  await entrar(page, "/metas", USUARIO_METAS);
  const pagina = new PaginaMetas(page);
  await expect(pagina.casca.cabecalho.titulo).toHaveText("Metas");
  await expect(pagina.cartao(ATIVIDADE_FISICA).raiz).toBeVisible();
  return pagina;
}

/** O pedido às metas (`/metas...`) com o método, e o corpo dele. */
function pedidoDasMetas(metodo: string, caminho: string): (pedido: Request) => boolean {
  return (pedido) =>
    pedido.method() === metodo && new URL(pedido.url()).pathname === caminho;
}

test.describe("a tela na casca", () => {
  test("o link Metas fica na gaveta entre Backlog e Análise e abre /metas, com só o título no cabeçalho; de lá, a Análise segue a última agenda", async ({
    page,
  }) => {
    const casca = await entrar(page, "/dia/2026/11/20", USUARIO_METAS);
    const { cabecalho, gaveta } = casca;

    expect(await gaveta.nomesDosLinks()).toEqual([
      "Agenda",
      "Backlog",
      "Metas",
      "Análise",
      "Categorias",
    ]);

    await gaveta.link("Metas").click();
    await casca.esperarCaminho("/metas");
    await expect(cabecalho.titulo).toHaveText("Metas");
    await expect(gaveta.linkAtual).toHaveCount(1);
    await expect(gaveta.link("Metas")).toHaveAttribute("aria-current", "page");
    await expect(cabecalho.hoje).toHaveCount(0);
    await expect(cabecalho.anterior).toHaveCount(0);
    await expect(cabecalho.proximo).toHaveCount(0);
    await expect(cabecalho.seletorVisao).toHaveCount(0);
    await expect(new Produtividade(page).indicador).toHaveCount(0);
    await expect(new Produtividade(page).painel).toHaveCount(0);
    await expect(new PaginaMetas(page).cartao(ATIVIDADE_FISICA).raiz).toBeVisible();

    await gaveta.link("Análise").click();
    await casca.esperarCaminho("/analise/semana/2026/11/20");
  });

  test("sem nenhuma meta, a tela diz que não há nenhuma e oferece a Nova meta", async ({
    page,
  }) => {
    await entrar(page, "/metas");
    const pagina = new PaginaMetas(page);

    await expect(pagina.vazio).toBeVisible();
    await expect(pagina.novaMeta).toBeVisible();
    await expect(pagina.emAndamento.getByRole("listitem")).toHaveCount(0);
    await expect(pagina.botaoEncerradas).toHaveCount(0);
  });

  test("a carga que falha avisa acima da lista, que fica com o que tinha", async ({
    page,
  }) => {
    const pagina = await abrirMetas(page);
    await pagina.falharACarga();

    // Criar recarrega a lista, e essa carga falha.
    await pagina.novaMeta.click();
    const { dialogo } = pagina;
    await dialogo.categoria.escolher("Todas as tarefas");
    await dialogo.medida("Vezes").click();
    await dialogo.valor.fill("2");
    await dialogo.salvarEFechar();

    await expect(pagina.erroDaCarga).toHaveText("Não foi possível carregar as metas.");
    expect(await pagina.nomesDosCartoes()).toEqual(EM_ANDAMENTO);
    const aviso = await pagina.erroDaCarga.boundingBox();
    const lista = await pagina.emAndamento.boundingBox();
    expect(aviso?.y ?? Infinity).toBeLessThan(lista?.y ?? 0);
  });
});

test.describe("os cartões", () => {
  test("cada meta em andamento mostra o alvo, o que pede, o progresso do período e o veredito; a futura diz quando começa", async ({
    page,
  }) => {
    const pagina = await abrirMetas(page);

    expect(await pagina.nomesDosCartoes()).toEqual(EM_ANDAMENTO);
    expect(await pagina.resumos()).toEqual([
      {
        alvo: "Saúde › Atividade física",
        pedido: "3 vezes por semana",
        progresso: "2 de 3 vezes",
        veredito: "",
      },
      {
        alvo: "Todas as tarefas",
        pedido: "80% de produtividade por semana",
        // 14,5 de 16: a 99 ("Não fiz", sem hora, de hoje) ainda não terminou.
        progresso: "90% de 80%",
        veredito: "",
      },
      {
        alvo: "Carreira › Concursos",
        pedido: "10 h por semana",
        progresso: "6 h 30 de 10 h",
        veredito: "",
      },
      {
        alvo: "Saúde › Atividade física",
        pedido: "1 h · de 01/10 a 31/10",
        progresso: "1 h 50 de 1 h",
        veredito: "✓ Atingida",
      },
      {
        alvo: "Saúde › Tratamento da dor",
        pedido: "80% · de 01/10 a 31/12",
        progresso: "— de 80%",
        veredito: "Sem tarefas",
      },
      {
        alvo: "FAR",
        pedido: "4 vezes · de 01/12 a 31/12",
        progresso: "0 de 4 vezes",
        veredito: "Começa em 01/12",
      },
    ]);

    // O alvo categoria tem a cor dela; "Todas as tarefas", nenhuma.
    await expect(pagina.cartao(ATIVIDADE_FISICA).amostra).toHaveCount(1);
    await expect(pagina.cartao(TODAS).amostra).toHaveCount(0);

    // A barra vai até o valor, e não passa dele.
    await expect(pagina.cartao(ATIVIDADE_FISICA).barra).toHaveAttribute("aria-valuenow", "66");
    await expect(pagina.cartao(ATIVIDADE_FISICA_FIXA).barra).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
    await expect(pagina.cartao(TRATAMENTO).barra).toHaveAttribute("aria-valuenow", "0");
  });

  test("as encerradas ficam abaixo, recolhidas, com o último período da semanal e o resultado final da fixa", async ({
    page,
  }) => {
    const pagina = await abrirMetas(page);

    await expect(pagina.botaoEncerradas).toHaveText("Encerradas (2)");
    await expect(pagina.botaoEncerradas).toHaveAttribute("aria-expanded", "false");
    await expect(pagina.encerradas).toBeHidden();
    await pagina.botaoEncerradas.click();
    await expect(pagina.botaoEncerradas).toHaveAttribute("aria-expanded", "true");
    expect(await pagina.nomesDosCartoes(pagina.encerradas)).toEqual([SONO, SAUDE]);
    expect(await pagina.resumos(pagina.encerradas)).toEqual([
      {
        alvo: "Saúde › Sono",
        pedido: "5 vezes por semana · até 26/09",
        progresso: "1 de 5 vezes",
        veredito: "✗ Não atingida",
      },
      {
        alvo: "Saúde",
        pedido: "2 h · de 01/09 a 30/09",
        progresso: "4 h 30 de 2 h",
        veredito: "✓ Atingida",
      },
    ]);
  });

});

test.describe("o histórico", () => {
  test("o histórico da semanal mostra as semanas passadas, da mais recente, cada uma julgada pelo valor que valia nela", async ({
    page,
  }) => {
    const pagina = await abrirMetas(page);
    const atividade = pagina.cartao(ATIVIDADE_FISICA);

    await expect(atividade.botaoHistorico).toHaveText("Histórico (3 semanas)");
    await expect(atividade.botaoHistorico).toHaveAttribute("aria-expanded", "false");
    await expect(atividade.historico).toBeHidden();
    await atividade.botaoHistorico.click();
    await expect(atividade.botaoHistorico).toHaveAttribute("aria-expanded", "true");
    // Até 26/09 a meta era de 2 vezes; desde 27/09, de 3.
    expect(await atividade.linhasDoHistorico()).toEqual([
      "✗ 27 set.–3 out. · 2 de 3",
      "✓ 20–26 set. · 2 de 2",
      "✗ 13–19 set. · 1 de 2",
    ]);
    await atividade.botaoHistorico.click();
    await expect(atividade.historico).toBeHidden();

    const todas = pagina.cartao(TODAS);
    await expect(todas.botaoHistorico).toHaveText("Histórico (1 semana)");
    await todas.botaoHistorico.click();
    expect(await todas.linhasDoHistorico()).toEqual(["✗ 27 set.–3 out. · 50% de 80%"]);

    // A que começou nesta semana não tem semana passada; a fixa não tem histórico.
    await expect(pagina.cartao(CONCURSOS).botaoHistorico).toHaveCount(0);
    await expect(pagina.cartao(ATIVIDADE_FISICA_FIXA).botaoHistorico).toHaveCount(0);

    // A encerrada: a última semana no cartão, as de antes no histórico.
    await pagina.botaoEncerradas.click();
    const sono = pagina.cartao(SONO, pagina.encerradas);
    await sono.botaoHistorico.click();
    expect(await sono.linhasDoHistorico()).toEqual(["✗ 13–19 set. · 0 de 5"]);
  });
});

test.describe("criar uma semanal", () => {
  test("cria uma semanal de vezes numa subcategoria", async ({
    page,
  }) => {
    const pagina = await abrirMetas(page);
    const { dialogo } = pagina;

    await pagina.novaMeta.click();
    await expect(dialogo.titulo).toHaveText("Nova meta");
    await expect(dialogo.salvar).toBeDisabled();
    await dialogo.categoria.escolher("Saúde › Alimentação");
    await dialogo.medida("Vezes").click();
    await expect(dialogo.periodo("Toda semana")).toBeChecked();
    await expect(dialogo.salvar).toBeDisabled();
    await dialogo.valor.fill("0");
    await expect(dialogo.texto("Entre 1 e 999 vezes.")).toBeVisible();
    await expect(dialogo.salvar).toBeDisabled();
    await dialogo.valor.fill("4");
    await expect(dialogo.salvar).toBeEnabled();

    const criacao = page.waitForRequest(pedidoDasMetas("POST", "/metas"));
    await dialogo.salvarEFechar();
    const pedido = await criacao;
    expect(new URL(pedido.url()).searchParams.get("hoje")).toBe("2026-10-06");
    expect(pedido.postDataJSON()).toEqual({
      categoriaId: expect.any(Number) as unknown,
      medida: "vezes",
      periodo: "semanal",
      valor: 4,
    });

    const nova = pagina.cartao("Saúde › Alimentação · 4 vezes por semana");
    await expect(nova.progresso).toHaveText("0 de 4 vezes");
    await expect(nova.botaoHistorico).toHaveCount(0);
    expect(await pagina.nomesDosCartoes()).toEqual([
      ...EM_ANDAMENTO,
      "Saúde › Alimentação · 4 vezes por semana",
    ]);
  });

  test("cria uma semanal de horas, com as horas e os minutos, que vai em minutos", async ({
    page,
  }) => {
    const pagina = await abrirMetas(page);
    const { dialogo } = pagina;

    await pagina.novaMeta.click();
    await dialogo.categoria.escolher("FAR › Aparência");
    await dialogo.medida("Horas").click();
    await dialogo.horas.fill("2");
    await dialogo.minutos.fill("30");
    const deHoras = page.waitForRequest(pedidoDasMetas("POST", "/metas"));
    await dialogo.salvarEFechar();
    expect((await deHoras).postDataJSON()).toEqual({
      categoriaId: expect.any(Number) as unknown,
      medida: "horas",
      periodo: "semanal",
      valor: 150,
    });
    await expect(
      pagina.cartao("FAR › Aparência · 2 h 30 por semana").progresso,
    ).toHaveText("0 min de 2 h 30");
  });

});

test.describe("criar uma de período fixo", () => {
  test("cria uma de período fixo, de produtividade, em Todas as tarefas", async ({ page }) => {
    const pagina = await abrirMetas(page);
    const { dialogo } = pagina;

    await pagina.novaMeta.click();
    await dialogo.categoria.abrir();
    await expect(dialogo.categoria.opcoes.first()).toHaveText("Todas as tarefas");
    await dialogo.categoria.escolher("Todas as tarefas");
    await dialogo.medida("Produtividade").click();
    await dialogo.valor.fill("101");
    await expect(dialogo.texto("Entre 1% e 100%.")).toBeVisible();
    await expect(dialogo.salvar).toBeDisabled();
    await dialogo.valor.fill("75");
    await expect(dialogo.salvar).toBeEnabled();

    await dialogo.periodo("Período fixo").click();
    await expect(dialogo.salvar).toBeDisabled();
    await dialogo.de.fill("01/12/2026");
    await dialogo.ate.fill("01/10/2026");
    await expect(
      dialogo.texto("A data inicial deve ser anterior ou igual à final."),
    ).toBeVisible();
    await expect(dialogo.salvar).toBeDisabled();
    await dialogo.de.fill("01/10/2026");
    await dialogo.ate.fill("31/01/2027");
    await expect(dialogo.salvar).toBeEnabled();

    const criacao = page.waitForRequest(pedidoDasMetas("POST", "/metas"));
    await dialogo.salvarEFechar();
    expect((await criacao).postDataJSON()).toEqual({
      categoriaId: null,
      medida: "produtividade",
      periodo: "fixo",
      valor: 75,
      de: "2026-10-01",
      ate: "2027-01-31",
    });

    // Outubro até agora, todas as tarefas: 18,5 de 25 pontos (a 99, "Não
    // fiz", de dia inteiro, de hoje, só conta quando o dia acaba). Só a data
    // que não é do ano de hoje leva o ano.
    const nova = pagina.cartao("Todas as tarefas · 75% · de 01/10 a 31/01/2027");
    await expect(nova.progresso).toHaveText("74% de 75%");
    await expect(nova.amostra).toHaveCount(0);
  });
});

test.describe("editar", () => {
  test("mudar o valor da semanal vale a partir desta semana, e as semanas passadas continuam com o de antes", async ({
    page,
  }) => {
    const pagina = await abrirMetas(page);
    const { dialogo } = pagina;

    await pagina.cartao(ATIVIDADE_FISICA).acao("Editar");
    await expect(dialogo.titulo).toHaveText("Editar meta");
    // Alvo e medida aparecem como texto: não se editam.
    await expect(dialogo.texto("Saúde › Atividade física")).toBeVisible();
    await expect(dialogo.texto("Vezes")).toBeVisible();
    await expect(dialogo.texto("Vale a partir desta semana.")).toBeVisible();
    await expect(dialogo.categoria.campo).toHaveCount(0);
    await expect(dialogo.medida("Vezes")).toHaveCount(0);
    await expect(dialogo.de).toHaveCount(0);
    await expect(dialogo.valor).toHaveValue("3");
    await expect(dialogo.salvar).toBeDisabled();

    await dialogo.valor.fill("4");
    const edicao = page.waitForRequest(pedidoDasMetas("PATCH", "/metas/1"));
    await dialogo.salvarEFechar();
    const pedido = await edicao;
    expect(new URL(pedido.url()).searchParams.get("hoje")).toBe("2026-10-06");
    expect(pedido.postDataJSON()).toEqual({ valor: 4 });

    const editada = pagina.cartao("Saúde › Atividade física · 4 vezes por semana");
    await expect(editada.progresso).toHaveText("2 de 4 vezes");
    await editada.botaoHistorico.click();
    expect(await editada.linhasDoHistorico()).toEqual([
      "✗ 27 set.–3 out. · 2 de 3",
      "✓ 20–26 set. · 2 de 2",
      "✗ 13–19 set. · 1 de 2",
    ]);

    // Nas horas, o valor vem em horas e minutos e vai em minutos.
    await pagina.cartao(CONCURSOS).acao("Editar");
    await expect(dialogo.horas).toHaveValue("10");
    await expect(dialogo.minutos).toHaveValue("0");
    await dialogo.horas.fill("8");
    await dialogo.minutos.fill("30");
    const deHoras = page.waitForRequest(pedidoDasMetas("PATCH", "/metas/3"));
    await dialogo.salvarEFechar();
    expect((await deHoras).postDataJSON()).toEqual({ valor: 510 });
    await expect(
      pagina.cartao("Carreira › Concursos · 8 h 30 por semana").progresso,
    ).toHaveText("6 h 30 de 8 h 30");
  });

  test("na de período fixo, editar muda o valor e as datas", async ({ page }) => {
    const pagina = await abrirMetas(page);
    const { dialogo } = pagina;

    await pagina.cartao(TRATAMENTO).acao("Editar");
    await expect(dialogo.texto("Saúde › Tratamento da dor")).toBeVisible();
    await expect(dialogo.texto("Produtividade")).toBeVisible();
    await expect(dialogo.texto("Vale a partir desta semana.")).toHaveCount(0);
    await expect(dialogo.valor).toHaveValue("80");
    await expect(dialogo.de).toHaveValue("01/10/2026");
    await expect(dialogo.ate).toHaveValue("31/12/2026");

    await dialogo.valor.fill("70");
    await dialogo.ate.fill("30/11/2026");
    const edicao = page.waitForRequest(pedidoDasMetas("PATCH", "/metas/6"));
    await dialogo.salvarEFechar();
    expect((await edicao).postDataJSON()).toEqual({
      valor: 70,
      de: "2026-10-01",
      ate: "2026-11-30",
    });
    await expect(
      pagina.cartao("Saúde › Tratamento da dor · 70% · de 01/10 a 30/11").progresso,
    ).toHaveText("— de 70%");
  });
});

test.describe("encerrar e excluir", () => {
  test("encerrar leva a semanal às encerradas, com o histórico; na desta semana, o Encerrar fica desabilitado; excluir pede confirmação", async ({
    page,
  }) => {
    const pagina = await abrirMetas(page);
    const { dialogo } = pagina;

    // A que começou nesta semana não se encerra: exclui-se.
    const concursos = pagina.cartao(CONCURSOS);
    await concursos.acoes.click();
    expect(await concursos.itensDoMenu()).toEqual(["Editar", "Encerrar", "Excluir"]);
    await expect(concursos.itemDoMenu("Encerrar")).toBeDisabled();
    await expect(page.getByRole("menu")).toContainText("Uma meta desta semana se exclui.");
    await page.keyboard.press("Escape");

    // A fixa não se encerra.
    const fixa = pagina.cartao(ATIVIDADE_FISICA_FIXA);
    await fixa.acoes.click();
    expect(await fixa.itensDoMenu()).toEqual(["Editar", "Excluir"]);
    await page.keyboard.press("Escape");

    // Encerrar pede confirmação; cancelar não encerra.
    await pagina.cartao(ATIVIDADE_FISICA).acao("Encerrar");
    await expect(dialogo.titulo).toHaveText("Encerrar a meta?");
    await expect(
      dialogo.texto("A meta fica nas encerradas, com o histórico. Não dá para reabrir."),
    ).toBeVisible();
    await dialogo.cancelar.click();
    await dialogo.esperarFechar();
    await expect(pagina.cartao(ATIVIDADE_FISICA).raiz).toBeVisible();

    await pagina.cartao(ATIVIDADE_FISICA).acao("Encerrar");
    const encerramento = page.waitForRequest(pedidoDasMetas("POST", "/metas/1/encerrar"));
    await dialogo.encerrar.click();
    await dialogo.esperarFechar();
    expect(new URL((await encerramento).url()).searchParams.get("hoje")).toBe("2026-10-06");

    await expect(pagina.cartao(ATIVIDADE_FISICA).raiz).toHaveCount(0);
    await expect(pagina.botaoEncerradas).toHaveText("Encerradas (3)");
    await pagina.botaoEncerradas.click();
    const encerrada = pagina.cartao(
      "Saúde › Atividade física · 3 vezes por semana · até 03/10",
      pagina.encerradas,
    );
    await expect(encerrada.progresso).toHaveText("2 de 3 vezes");
    await expect(encerrada.veredito).toHaveText("✗ Não atingida");
    await expect(encerrada.botaoHistorico).toHaveText("Histórico (2 semanas)");
    await encerrada.acoes.click();
    expect(await encerrada.itensDoMenu()).toEqual(["Excluir"]);
    await page.keyboard.press("Escape");

    // Excluir pede confirmação; cancelar não exclui.
    await pagina.cartao(FAR_FUTURA).acao("Excluir");
    await expect(dialogo.titulo).toHaveText("Excluir a meta?");
    await expect(dialogo.texto("A meta e o histórico dela saem.")).toBeVisible();
    await dialogo.cancelar.click();
    await dialogo.esperarFechar();
    await expect(pagina.cartao(FAR_FUTURA).raiz).toBeVisible();

    await pagina.cartao(FAR_FUTURA).acao("Excluir");
    const exclusao = page.waitForRequest(pedidoDasMetas("DELETE", "/metas/7"));
    await dialogo.excluir.click();
    await dialogo.esperarFechar();
    await exclusao;
    expect(await pagina.nomesDosCartoes()).toEqual([
      TODAS,
      CONCURSOS,
      ATIVIDADE_FISICA_FIXA,
      TRATAMENTO,
    ]);

    // Nada nas metas tem desfazer.
    await expect(page.getByRole("button", { name: "Desfazer" })).toHaveCount(0);
  });
});

test.describe("em outro ano", () => {
  // Terça, 05/01/2027: as semanais da massa seguem em andamento, com as semanas
  // de 2026 no histórico, e as fixas de 2026 já encerraram. Nenhuma tarefa da
  // massa passa de 08/10/2026.
  const EM_2027 = new Date("2027-01-05T10:00:00-03:00");

  test("o histórico põe o ano nas datas que não são do ano de hoje, e a semana sem nada que conte mostra o número, com \"Sem tarefas\" no lugar do ✓ e do ✗", async ({
    page,
  }) => {
    await page.clock.pauseAt(EM_2027);
    const pagina = await abrirMetas(page);

    const atividade = pagina.cartao(ATIVIDADE_FISICA);
    await expect(atividade.botaoHistorico).toHaveText("Histórico (16 semanas)");
    await atividade.botaoHistorico.click();
    const semanas = await atividade.linhasDoHistorico();
    expect(semanas.slice(0, 2)).toEqual([
      "✗ 27 dez. 2026–2 jan. · 0 de 3",
      "✗ 20–26 dez. 2026 · 0 de 3",
    ]);
    expect(semanas).toContain("✗ 29 nov.–5 dez. 2026 · 0 de 3");
    expect(semanas.slice(-2)).toEqual(["✓ 20–26 set. 2026 · 2 de 2", "✗ 13–19 set. 2026 · 1 de 2"]);

    const todas = pagina.cartao(TODAS);
    await todas.botaoHistorico.click();
    const daProdutividade = await todas.linhasDoHistorico();
    expect(daProdutividade[0]).toBe("Sem tarefas 27 dez. 2026–2 jan. · — de 80%");
    // A semana de 04/10 já acabou: a 98, pendente, conta, e a 99, "Não fiz", também.
    expect(daProdutividade.slice(-2)).toEqual([
      "✗ 4–10 out. 2026 · 58% de 80%",
      "✗ 27 set.–3 out. 2026 · 50% de 80%",
    ]);

    // As fixas de 2026 encerraram: as duas datas levam o ano.
    await pagina.botaoEncerradas.click();
    expect(await pagina.nomesDosCartoes(pagina.encerradas)).toEqual([
      "Saúde › Sono · 5 vezes por semana · até 26/09/2026",
      "Saúde › Atividade física · 1 h · de 01/10/2026 a 31/10/2026",
      "Saúde › Tratamento da dor · 80% · de 01/10/2026 a 31/12/2026",
      "FAR · 4 vezes · de 01/12/2026 a 31/12/2026",
      "Saúde · 2 h · de 01/09/2026 a 30/09/2026",
    ]);
  });

  test("a fixa que começou no ano passado põe o ano só na data dele", async ({ page }) => {
    await page.clock.pauseAt(EM_2027);
    const pagina = await abrirMetas(page);
    const { dialogo } = pagina;

    await pagina.novaMeta.click();
    await dialogo.categoria.escolher("Todas as tarefas");
    await dialogo.medida("Vezes").click();
    await dialogo.valor.fill("2");
    await dialogo.periodo("Período fixo").click();
    await dialogo.de.fill("01/12/2026");
    await dialogo.ate.fill("31/01/2027");
    await dialogo.salvarEFechar();

    await expect(
      pagina.cartao("Todas as tarefas · 2 vezes · de 01/12/2026 a 31/01").progresso,
    ).toHaveText("0 de 2 vezes");
  });
});

test.describe("a recusa da API", () => {
  test("a recusa aparece no diálogo, que continua aberto com o que foi preenchido", async ({
    page,
  }) => {
    const pagina = await abrirMetas(page);
    const { dialogo } = pagina;

    await pagina.novaMeta.click();
    await dialogo.categoria.escolher("FAR");
    await dialogo.medida("Vezes").click();
    await dialogo.valor.fill("2");
    // Outra aba arquiva FAR depois que a tela carregou as categorias.
    await pagina.arquivarNaApi("FAR");

    await dialogo.salvar.click();
    await expect(dialogo.erro).toHaveText('A categoria "FAR" está arquivada.');
    await expect(dialogo.dialogo).toBeVisible();
    await expect(dialogo.categoria.campo).toHaveText("FAR");
    await expect(dialogo.valor).toHaveValue("2");

    await dialogo.cancelar.click();
    await dialogo.esperarFechar();
    expect(await pagina.nomesDosCartoes()).toEqual(EM_ANDAMENTO);
  });
});
