import { expect, test, type Locator, type Page } from "@playwright/test";

import { AvisoDesfazer } from "./suporte/AvisoDesfazer";
import type { CampoCategoria } from "./suporte/CampoCategoria";
import { Casca } from "./suporte/Casca";
import { caixaDe, CELULAR, semRolagemHorizontal } from "./suporte/celular";
import type { NomeTela } from "./suporte/Gaveta";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PaginaMetas } from "./suporte/Metas";
import { MetasDaSemana, semRolagemHorizontalDentro } from "./suporte/MetasDaSemana";
import { PaginaAnalise } from "./suporte/PaginaAnalise";
import { semRolagemHorizontalNoPainel } from "./suporte/painel";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { Produtividade } from "./suporte/Produtividade";
import { andarAte, fixarRelogio } from "./suporte/relogio";
import { entrar } from "./suporte/sessao";

// A jornada da v3.2 (fase 61): do planejar ao cumprir uma meta, com o usuário
// da jornada (`api/sql/teste/006-usuario-jornada.sql`, o 4), que não tem
// tarefa nenhuma nem meta, só a lista inicial de categorias. "Hoje" começa na
// terça, 06/10/2026, às 10:00, anda para a quinta, 08/10, às 08:00, e para a
// terça seguinte, 13/10. A produtividade e as metas contam só o que já
// terminou, em qualquer estado (design §4.1 e §4.5).
//
// As metas, criadas na tela Metas:
// - "Saúde › Atividade física · 3 vezes por semana" (vezes, subcategoria);
// - "Saúde · 4 h por semana" (horas, categoria: soma as subcategorias).
//
// As tarefas, pela grade da Semana de 04 a 10/10:
// - "Corrida": Atividade física, seg 05/10, 07:00 – 08:00, peso 5;
// - "Musculação": Atividade física, ter 06/10, 18:00 – 19:00, peso 5;
// - "Natação": Atividade física, qui 08/10, 07:00 – 08:00, peso 4 (futura);
// - "Fisioterapia": Saúde › Tratamento da dor, qua 07/10, dia inteiro com
//   2 h, peso 6 (futura).
//
// Os passos, no computador (1440 × 900, com a gaveta aberta):
// 1. as duas metas, na tela Metas;
// 2. a semana planejada: conta a Corrida, que já terminou (0 de 5 pontos), e
//    o painel "Metas da semana" diz 0 de 3 vezes e 0 min de 4 h;
// 3. a Corrida concluída pelo ícone (5 de 5) e feita em 40 min, corrigida
//    nos detalhes: 5 × 40 ÷ 60 = 3,333… → "3,3 de 5 pontos", 66%; ela
//    continua sendo uma vez ("1 de 3 vezes"), e as horas são as feitas ("40
//    min de 4 h");
// 4. o Desfazer do aviso devolve 1 h a ela: 5 de 5, "1 h de 4 h";
// 5. a Musculação e a Natação (adiantada) concluídas pelo ícone, que só
//    contam quando terminam: com a agenda aberta até quinta, às 08:00, 3 de 3
//    vezes, com o ✓ no painel e na tela Metas; 14 de 20 pontos (a
//    Fisioterapia de quarta, pendente, também terminou), 3 h de 4 h;
// 6. a Fisioterapia concluída e feita em 2 h 30: 6 pontos (o teto no peso),
//    20 de 20; nas horas, "5 h 30 de 4 h", com o ✓. Na Análise, em Horas,
//    Saúde tem 5 h planejadas, 5 h 30 concluídas (o realizado) e 110%;
// 7. na terça seguinte, a semanal passa de 3 para 4 vezes, e a semana de 04 a
//    10/10 continua no histórico com o valor antigo ("✓ 4–10 out. · 3 de 3");
// 8. encerrar a semanal (a última semana dela é a de 04 a 10/10, de volta com
//    o valor 3: a vigência de 11/10 sai) e excluí-la das encerradas; na gaveta,
//    as duas semanas ficam só com a de horas.
//
// No celular (o Pixel 7), o caminho curto e pelo toque: a meta pela folha da
// tela Metas, o "Feito em" na folha dos detalhes e o painel na folha da
// gaveta.
//
// A jornada grava: cada cenário começa da massa, e o arquivo a devolve no fim.
const USUARIO_JORNADA = {
  email: "usuario.jornada@example.com",
  senha: "senha-correta",
} as const;

const QUINTA_8H = new Date("2026-10-08T08:00:00-03:00");
const TERCA_13 = new Date("2026-10-13T10:00:00-03:00");

const SEG_05 = "segunda-feira, 5 de outubro de 2026";
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";

const SAUDE = "Saúde";
const ATIVIDADE_FISICA = "Saúde › Atividade física";
const TRATAMENTO = "Saúde › Tratamento da dor";

const META_DE_VEZES = "Saúde › Atividade física · 3 vezes por semana";
const META_DE_HORAS = "Saúde · 4 h por semana";

test.beforeEach(async ({ page }) => {
  await restaurarMassa();
  await fixarRelogio(page);
});

test.afterAll(async () => {
  await restaurarMassa();
});

/** Uma tarefa com hora, criada pelo clique na grade (o término, 1 h depois). */
type TarefaComHora = {
  dia: string;
  hora: number;
  titulo: string;
  categoria: string;
  peso: string;
};

/** As telas, as janelas e as conferências que a jornada usa, todas na mesma página. */
class Jornada {
  readonly casca: Casca;
  readonly metas: PaginaMetas;
  readonly painel: MetasDaSemana;
  readonly grade: GradeHorarios;
  readonly criacao: PopoverCriacao;
  readonly detalhes: PopoverDetalhes;
  readonly aviso: AvisoDesfazer;
  readonly produtividade: Produtividade;
  readonly analise: PaginaAnalise;

  constructor(readonly page: Page) {
    this.casca = new Casca(page);
    this.metas = new PaginaMetas(page);
    this.painel = new MetasDaSemana(page);
    this.grade = new GradeHorarios(page);
    this.criacao = new PopoverCriacao(page);
    this.detalhes = new PopoverDetalhes(page);
    this.aviso = new AvisoDesfazer(page);
    this.produtividade = new Produtividade(page);
    this.analise = new PaginaAnalise(page);
  }

  /** A tarefa com o título na coluna de horários do dia. */
  naColuna(dia: string, titulo: string): Locator {
    return this.grade.tarefa(this.grade.coluna(dia), titulo);
  }

  /** O link de uma tela na gaveta, pelo clique (no computador, ela está aberta). */
  async irPelaGaveta(tela: NomeTela, caminho: string): Promise<void> {
    await this.casca.gaveta.link(tela).click();
    await this.casca.esperarCaminho(caminho);
  }

  /** O indicador do cabeçalho (o % e, no `title`, os pontos) e os pontos do painel. */
  async conferirProdutividade(percentual: string, pontos: string): Promise<void> {
    await expect(this.produtividade.indicador).toHaveText(percentual);
    await expect(this.produtividade.indicador).toHaveAttribute("title", pontos);
    await expect(this.produtividade.pontosDoPainel).toHaveText(pontos);
  }

  /** A linha de um alvo no painel "Metas da semana" mostra o número. */
  async conferirPainel(alvo: string, numero: string): Promise<void> {
    await expect(this.painel.naLinha(alvo, numero)).toBeVisible();
  }

  /** Cria pela grade: o clique dez minutos depois da hora dá de hora a hora + 1. */
  async criarComHora(tarefa: TarefaComHora): Promise<void> {
    const { grade, criacao } = this;
    const inicio = `${String(tarefa.hora).padStart(2, "0")}:00`;
    await grade.clicarNoHorario(tarefa.dia, tarefa.hora * 60 + 10);
    await expect(criacao.inicio).toHaveValue(inicio);
    await criacao.titulo.fill(tarefa.titulo);
    await criacao.peso.fill(tarefa.peso);
    await criacao.categoria.escolher(tarefa.categoria);
    await criacao.salvar.click();
    await expect(criacao.dialogo).toHaveCount(0);
    await expect(this.naColuna(tarefa.dia, tarefa.titulo)).toHaveAccessibleName(
      `${tarefa.titulo}, ${inicio}`,
    );
  }

  /** Abre os detalhes, troca o "Feito em" pelo tempo dado e salva. */
  async corrigirTempo(
    tarefa: Locator,
    linha: string,
    [horas, minutos]: [string, string],
  ): Promise<void> {
    const { detalhes } = this;
    await tarefa.click();
    await expect(detalhes.texto(linha)).toBeVisible();
    await detalhes.tempoFeito.click();
    await detalhes.campoFeitoEm.preencher(horas, minutos);
    await detalhes.salvarTempo.click();
    await expect(detalhes.dialogo).toHaveCount(0);
    await expect(this.aviso.aviso).toContainText("Tempo alterado");
  }

  /** Abre os detalhes, confere uma linha e fecha com Esc. */
  async conferirNosDetalhes(tarefa: Locator, linha: string): Promise<void> {
    await tarefa.click();
    await expect(this.detalhes.texto(linha)).toBeVisible();
    await this.page.keyboard.press("Escape");
    await expect(this.detalhes.dialogo).toHaveCount(0);
  }
}

async function passo1CriarMetas(j: Jornada): Promise<void> {
  const { metas } = j;
  const { dialogo } = metas;
  await entrar(j.page, "/metas", USUARIO_JORNADA);
  await expect(j.casca.cabecalho.titulo).toHaveText("Metas");
  await expect(metas.vazio).toBeVisible();

  await metas.novaMeta.click();
  await expect(dialogo.titulo).toHaveText("Nova meta");
  await dialogo.categoria.escolher(ATIVIDADE_FISICA);
  await dialogo.medida("Vezes").click();
  await expect(dialogo.periodo("Toda semana")).toBeChecked();
  await dialogo.valor.fill("3");
  await dialogo.salvarEFechar();

  await metas.novaMeta.click();
  await dialogo.categoria.escolher(SAUDE);
  await dialogo.medida("Horas").click();
  await dialogo.horas.fill("4");
  await dialogo.minutos.fill("0");
  await dialogo.salvarEFechar();

  await expect(metas.vazio).toHaveCount(0);
  expect(await metas.nomesDosCartoes()).toEqual([META_DE_VEZES, META_DE_HORAS]);
  await expect(metas.cartao(META_DE_VEZES).progresso).toHaveText("0 de 3 vezes");
  await expect(metas.cartao(META_DE_HORAS).progresso).toHaveText("0 min de 4 h");
  // A semanal nasce nesta semana: sem histórico.
  await expect(metas.cartao(META_DE_VEZES).botaoHistorico).toHaveCount(0);
}

async function passo2Planejar(j: Jornada): Promise<void> {
  const { grade, criacao } = j;
  await j.irPelaGaveta("Agenda", "/semana/2026/10/6");
  await expect(j.painel.linhas).toHaveCount(2);
  await j.conferirPainel(ATIVIDADE_FISICA, "0 de 3 vezes");
  await j.conferirPainel(SAUDE, "0 min de 4 h");

  const af = { categoria: ATIVIDADE_FISICA };
  await j.criarComHora({ ...af, dia: SEG_05, hora: 7, titulo: "Corrida", peso: "5" });
  await j.criarComHora({ ...af, dia: TER_06, hora: 18, titulo: "Musculação", peso: "5" });
  await j.criarComHora({ ...af, dia: QUI_08, hora: 7, titulo: "Natação", peso: "4" });

  // A de dia inteiro com 2 h, pela faixa.
  await grade.clicarNaFaixa(QUA_07);
  await expect(criacao.diaInteiro).toBeChecked();
  await criacao.duracao.conferir("", "");
  await criacao.duracao.preencher("2", "");
  await criacao.titulo.fill("Fisioterapia");
  await criacao.peso.fill("6");
  await criacao.categoria.escolher(TRATAMENTO);
  await criacao.salvar.click();
  await expect(criacao.dialogo).toHaveCount(0);
  await expect(grade.tarefa(grade.diaInteiro(QUA_07), "Fisioterapia")).toHaveText(
    "Fisioterapia · 2 h",
  );
  // Ela entra nas horas da carga do dia.
  await expect(
    j.produtividade.planejadoDoDia(j.casca.areaPrincipal.coluna(QUA_07)),
  ).toHaveAccessibleName("Planejado do dia: 6 pts · 2 h");

  // Conta a Corrida (segunda), que já terminou; a Musculação (hoje, 18:00 –
  // 19:00) e as futuras, não.
  await j.conferirProdutividade("0%", "0 de 5 pontos");
  await j.conferirPainel(ATIVIDADE_FISICA, "0 de 3 vezes");
  await j.conferirPainel(SAUDE, "0 min de 4 h");
}

async function passo3ConcluirECorrigir(j: Jornada): Promise<void> {
  const { grade } = j;
  const corrida = j.naColuna(SEG_05, "Corrida");
  await grade.alternador(corrida).click();
  await expect(j.aviso.aviso).toContainText("Tarefa concluída");
  await expect(grade.iconeConcluida(corrida)).toBeVisible();
  await j.conferirProdutividade("100%", "5 de 5 pontos");
  await j.conferirPainel(ATIVIDADE_FISICA, "1 de 3 vezes");
  await j.conferirPainel(SAUDE, "1 h de 4 h");

  await j.corrigirTempo(corrida, "Feito em 1 h de 1 h", ["0", "40"]);
  // 5 × 40 ÷ 60 = 3,333…: uma casa, para baixo; o %, inteiro e para baixo.
  await j.conferirProdutividade("66%", "3,3 de 5 pontos");
  const doDia = j.produtividade.doDia(j.casca.areaPrincipal.coluna(SEG_05));
  await expect(doDia).toHaveAccessibleName("Produtividade do dia: 66%");
  await expect(doDia).toHaveAttribute("title", "3,3 de 5 pontos");
  // A feita em menos tempo continua sendo uma vez; as horas são as feitas.
  await j.conferirPainel(ATIVIDADE_FISICA, "1 de 3 vezes");
  await j.conferirPainel(SAUDE, "40 min de 4 h");
  await j.conferirNosDetalhes(corrida, "Feito em 40 min de 1 h");
}

async function passo4DesfazerCorrecao(j: Jornada): Promise<void> {
  const corrida = j.naColuna(SEG_05, "Corrida");
  await expect(j.aviso.aviso).toContainText("Tempo alterado");
  await j.aviso.desfazer.click();
  await expect(j.aviso.aviso).toHaveCount(0);
  await j.conferirProdutividade("100%", "5 de 5 pontos");
  await j.conferirPainel(SAUDE, "1 h de 4 h");
  await j.conferirPainel(ATIVIDADE_FISICA, "1 de 3 vezes");
  await expect(j.grade.iconeConcluida(corrida)).toBeVisible();
  await j.conferirNosDetalhes(corrida, "Feito em 1 h de 1 h");
}

async function passo5TresVezes(j: Jornada): Promise<void> {
  const { grade, painel, metas } = j;
  // A Musculação (18:00 – 19:00) ainda não terminou: concluída, fica fora.
  const musculacao = j.naColuna(TER_06, "Musculação");
  await grade.alternador(musculacao).click();
  await expect(grade.iconeConcluida(musculacao)).toBeVisible();
  await j.conferirPainel(ATIVIDADE_FISICA, "1 de 3 vezes");
  await expect(painel.naLinha(ATIVIDADE_FISICA, "✓")).toHaveCount(0);

  // A de quinta, adiantada: também só conta quando terminar.
  const natacao = j.naColuna(QUI_08, "Natação");
  await grade.alternador(natacao).click();
  await expect(grade.iconeConcluida(natacao)).toBeVisible();
  await j.conferirPainel(ATIVIDADE_FISICA, "1 de 3 vezes");
  await j.conferirPainel(SAUDE, "1 h de 4 h");
  await j.conferirProdutividade("100%", "5 de 5 pontos");

  // A agenda fica aberta até quinta, às 08:00, quando a Natação termina: as
  // três já terminaram, e a Fisioterapia de quarta (6, pendente) também.
  await andarAte(j.page, QUINTA_8H);
  await j.conferirPainel(ATIVIDADE_FISICA, "3 de 3 vezes");
  await expect(painel.naLinha(ATIVIDADE_FISICA, "✓")).toBeVisible();
  await expect(painel.barra(ATIVIDADE_FISICA)).toHaveAttribute("aria-valuenow", "100");
  await j.conferirPainel(SAUDE, "3 h de 4 h");
  await expect(painel.naLinha(SAUDE, "✓")).toHaveCount(0);
  // 5 + 5 + 4 = 14 de 5 + 5 + 4 + 6 = 20: 70%.
  await j.conferirProdutividade("70%", "14 de 20 pontos");

  await j.irPelaGaveta("Metas", "/metas");
  // Na tela Metas, a gaveta só tem os links (decisão 27).
  await expect(j.casca.gaveta.link("Metas")).toHaveAttribute("aria-current", "page");
  await expect(painel.secao).toHaveCount(0);
  await expect(j.produtividade.painel).toHaveCount(0);
  const vezes = metas.cartao(META_DE_VEZES);
  await expect(vezes.progresso).toHaveText("3 de 3 vezes");
  await expect(vezes.veredito).toHaveText("✓ Atingida");
  await expect(vezes.barra).toHaveAttribute("aria-valuenow", "100");
  const horas = metas.cartao(META_DE_HORAS);
  await expect(horas.progresso).toHaveText("3 h de 4 h");
  await expect(horas.veredito).toHaveCount(0);
  await j.irPelaGaveta("Agenda", "/semana/2026/10/6");
}

async function passo6Analise(j: Jornada): Promise<void> {
  const { grade, analise } = j;
  const fisioterapia = grade.tarefa(grade.diaInteiro(QUA_07), "Fisioterapia");
  await grade.alternador(fisioterapia).click();
  await expect(grade.iconeConcluida(fisioterapia)).toBeVisible();
  await j.corrigirTempo(fisioterapia, "Feito em 2 h de 2 h", ["2", "30"]);
  // A de quarta já terminou, e conta. Nos pontos, o teto no peso: feita em
  // mais tempo, vale os 6.
  await j.conferirProdutividade("100%", "20 de 20 pontos");
  // Nas horas, sem teto.
  await j.conferirPainel(SAUDE, "5 h 30 de 4 h");
  await expect(j.painel.naLinha(SAUDE, "✓")).toBeVisible();

  await j.irPelaGaveta("Análise", "/analise/semana/2026/10/6");
  await analise.esperarValores("Total", ["20", "20", "20", "100%"]);
  await analise.mostrar("Horas");
  await expect(analise.nomesDasLinhas()).toHaveText([
    "Saúde",
    "Atividade física",
    "Tratamento da dor",
    "Total",
  ]);
  await analise.esperarValores("Saúde", ["5 h", "5 h", "5 h 30", "110%"]);
  await analise.esperarValores("Atividade física", ["3 h", "3 h", "3 h", "100%"]);
  await analise.esperarValores("Tratamento da dor", ["2 h", "2 h", "2 h 30", "125%"]);
  await analise.esperarValores("Total", ["5 h", "5 h", "5 h 30", "110%"]);
  await expect(analise.celula("Saúde", "Cumprimento")).toHaveAttribute(
    "title",
    "5 h 30 de 5 h",
  );
}

async function passo7MudarOValor(j: Jornada): Promise<void> {
  const { metas } = j;
  const { dialogo } = metas;
  // A agenda aberta de novo na terça seguinte. O `setSystemTime` não dispara
  // os timers da semana que passou.
  await j.page.clock.setSystemTime(TERCA_13);
  await metas.abrir();
  const vezes = metas.cartao(META_DE_VEZES);
  await expect(vezes.progresso).toHaveText("0 de 3 vezes");
  await expect(vezes.botaoHistorico).toHaveText("Histórico (1 semana)");

  await vezes.acao("Editar");
  await expect(dialogo.titulo).toHaveText("Editar meta");
  await expect(dialogo.texto("Vale a partir desta semana.")).toBeVisible();
  await expect(dialogo.valor).toHaveValue("3");
  await dialogo.valor.fill("4");
  await dialogo.salvarEFechar();

  const editada = metas.cartao("Saúde › Atividade física · 4 vezes por semana");
  await expect(editada.progresso).toHaveText("0 de 4 vezes");
  await editada.botaoHistorico.click();
  await expect(editada.historico).toBeVisible();
  expect(await editada.linhasDoHistorico()).toEqual(["✓ 4–10 out. · 3 de 3"]);
}

async function passo8EncerrarEExcluir(j: Jornada): Promise<void> {
  const { metas, painel } = j;
  const { dialogo } = metas;
  await metas.cartao("Saúde › Atividade física · 4 vezes por semana").acao("Encerrar");
  await expect(dialogo.titulo).toHaveText("Encerrar a meta?");
  await dialogo.encerrar.click();
  await dialogo.esperarFechar();
  expect(await metas.nomesDosCartoes()).toEqual([META_DE_HORAS]);

  await expect(metas.botaoEncerradas).toHaveText("Encerradas (1)");
  await metas.botaoEncerradas.click();
  const encerrada = metas.cartao(`${META_DE_VEZES} · até 10/10`, metas.encerradas);
  await expect(encerrada.progresso).toHaveText("3 de 3 vezes");
  await expect(encerrada.veredito).toHaveText("✓ Atingida");

  await encerrada.acao("Excluir");
  await expect(dialogo.titulo).toHaveText("Excluir a meta?");
  await dialogo.excluir.click();
  await dialogo.esperarFechar();
  await expect(metas.botaoEncerradas).toHaveCount(0);
  expect(await metas.nomesDosCartoes()).toEqual([META_DE_HORAS]);

  await j.irPelaGaveta("Agenda", "/semana/2026/10/13");
  await expect(painel.linhas).toHaveCount(1);
  await j.conferirPainel(SAUDE, "0 min de 4 h");
  await j.casca.cabecalho.anterior.click();
  await j.casca.esperarCaminho("/semana/2026/10/6");
  await expect(painel.linhas).toHaveCount(1);
  await j.conferirPainel(SAUDE, "5 h 30 de 4 h");
  await expect(painel.naLinha(SAUDE, "✓")).toBeVisible();
}

test("no computador, do planejar ao cumprir uma meta: criar as metas, planejar, concluir, corrigir o tempo, desfazer, chegar a 3 vezes, a Análise em horas, mudar o valor, encerrar e excluir", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const j = new Jornada(page);
  await test.step("1. criar uma semanal de vezes e uma de horas", () => passo1CriarMetas(j));
  await test.step("2. planejar a semana: o painel diz 0 de 3", () => passo2Planejar(j));
  await test.step("3. concluir pelo ícone e corrigir o tempo para menos", () => passo3ConcluirECorrigir(j));
  await test.step("4. desfazer a correção pelo aviso", () => passo4DesfazerCorrecao(j));
  await test.step("5. chegar a 3 vezes: o ✓ no painel e na tela Metas", () => passo5TresVezes(j));
  await test.step("6. na Análise, em Horas, o concluído com o realizado", () => passo6Analise(j));
  await test.step("7. mudar o valor e ver o histórico com o valor antigo", () => passo7MudarOValor(j));
  await test.step("8. encerrar e excluir a semanal", () => passo8EncerrarEExcluir(j));
});

/** O campo de categoria pelo toque: abre, filtra por um trecho e toca na opção. */
async function escolherPeloToque(
  campo: CampoCategoria,
  trecho: string,
  caminho: string,
): Promise<void> {
  await campo.campo.tap();
  await campo.filtro.fill(trecho);
  await campo.opcao(caminho).tap();
  await expect(campo.lista).toHaveCount(0);
  await expect(campo.campo).toHaveText(caminho);
}

/** A janela ocupa a largura da tela, e as partes dadas cabem nela. */
async function conferirDeLadoALado(page: Page, janela: Locator, partes: Locator[]): Promise<void> {
  const largura = page.viewportSize()?.width ?? 0;
  const caixa = await caixaDe(janela);
  expect(caixa.x, "a folha começa na borda esquerda").toBeCloseTo(0, 0);
  expect(caixa.width, "a folha vai de lado a lado").toBeCloseTo(largura, 0);
  for (const parte of partes) {
    const dela = await caixaDe(parte);
    expect(dela.x).toBeGreaterThanOrEqual(caixa.x);
    expect(dela.x + dela.width).toBeLessThanOrEqual(caixa.x + caixa.width);
  }
  await semRolagemHorizontal(page);
}

async function noCelularCriarMeta(j: Jornada): Promise<void> {
  const { metas } = j;
  const { dialogo } = metas;
  await entrar(j.page, "/metas", USUARIO_JORNADA);
  await expect(j.casca.cabecalho.titulo).toHaveText("Metas");
  await expect(metas.vazio).toBeVisible();

  await metas.novaMeta.tap();
  await expect(dialogo.titulo).toHaveText("Nova meta");
  await escolherPeloToque(dialogo.categoria, "ativ", ATIVIDADE_FISICA);
  await dialogo.medida("Vezes").tap();
  await dialogo.valor.fill("2");
  await conferirDeLadoALado(j.page, dialogo.dialogo, [dialogo.valor, dialogo.salvar]);
  await dialogo.salvar.tap();
  await dialogo.esperarFechar();

  const meta = metas.cartao("Saúde › Atividade física · 2 vezes por semana");
  await expect(meta.progresso).toHaveText("0 de 2 vezes");
  await semRolagemHorizontal(j.page);
  await semRolagemHorizontalNoPainel(j.page);
}

async function noCelularCorrigirOTempo(j: Jornada): Promise<void> {
  const { casca, grade, criacao, detalhes } = j;
  await casca.cabecalho.menuPrincipal.tap();
  await expect(casca.gaveta.folha).toBeVisible();
  await casca.gaveta.link("Agenda").tap();
  await expect(casca.gaveta.folha).toHaveCount(0);
  await casca.esperarCaminho("/semana/2026/10/6");
  await casca.cabecalho.seletorVisao.tap();
  await j.page.getByRole("menuitemradio", { name: "Dia" }).tap();
  await casca.esperarCaminho("/dia/2026/10/6");

  await grade.tocarNoHorario(TER_06, 7 * 60 + 10);
  await expect(criacao.inicio).toHaveValue("07:00");
  await criacao.titulo.fill("Corrida");
  await escolherPeloToque(criacao.categoria, "ativ", ATIVIDADE_FISICA);
  await criacao.salvar.tap();
  await expect(criacao.dialogo).toHaveCount(0);
  const corrida = j.naColuna(TER_06, "Corrida");
  await grade.alternador(corrida).tap();
  await expect(j.aviso.aviso).toContainText("Tarefa concluída");
  await expect(grade.iconeConcluida(corrida)).toBeVisible();

  await corrida.tap();
  await expect(detalhes.texto("Feito em 1 h de 1 h")).toBeVisible();
  await detalhes.tempoFeito.tap();
  await detalhes.campoFeitoEm.conferir("1", "0");
  await conferirDeLadoALado(j.page, detalhes.dialogo, [
    detalhes.campoFeitoEm.grupo,
    detalhes.salvarTempo,
  ]);
  await detalhes.campoFeitoEm.preencher("0", "45");
  await detalhes.salvarTempo.tap();
  await expect(detalhes.dialogo).toHaveCount(0);
  await expect(j.aviso.aviso).toContainText("Tempo alterado");
  // 5 × 45 ÷ 60 = 3,75: uma casa, para baixo.
  await expect(j.produtividade.indicador).toHaveText("75%");
  await expect(j.produtividade.indicador).toHaveAttribute("title", "3,7 de 5 pontos");
}

async function noCelularPainelNaGaveta(j: Jornada): Promise<void> {
  const { casca } = j;
  await casca.cabecalho.menuPrincipal.tap();
  await expect(casca.gaveta.folha).toBeVisible();
  await expect(j.produtividade.pontosDoPainel).toHaveText("3,7 de 5 pontos");
  await j.painel.secao.scrollIntoViewIfNeeded();
  await j.conferirPainel(ATIVIDADE_FISICA, "1 de 2 vezes");
  await semRolagemHorizontal(j.page);
  await semRolagemHorizontalDentro(casca.gaveta.folha);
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

  test("a meta pela folha da tela Metas, o \"Feito em\" na folha dos detalhes e o painel na folha da gaveta", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const j = new Jornada(page);
    await test.step("a meta pela folha da tela Metas", () => noCelularCriarMeta(j));
    await test.step("concluir pelo ícone e corrigir o tempo na folha dos detalhes", () =>
      noCelularCorrigirOTempo(j),
    );
    await test.step("o painel na folha da gaveta", () => noCelularPainelNaGaveta(j));
  });
});
