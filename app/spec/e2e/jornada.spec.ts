import { expect, test, type Locator, type Page } from "@playwright/test";

import { arrastar } from "./suporte/arrastar";
import { AvisoDesfazer } from "./suporte/AvisoDesfazer";
import { ESCOLHA_A_CATEGORIA } from "./suporte/CampoCategoria";
import { Casca } from "./suporte/Casca";
import { DialogoEscopo } from "./suporte/DialogoEscopo";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PaginaAnalise } from "./suporte/PaginaAnalise";
import { PaginaEdicao } from "./suporte/PaginaEdicao";
import { PaginaLogin } from "./suporte/PaginaLogin";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";

// A jornada de uso (fase 16): uma semana da agenda de quem acabou de criar o
// usuário, com o relógio andando de domingo para segunda. O usuário da
// jornada (`api/sql/teste/006-usuario-jornada.sql`) não tem tarefa nenhuma.
//
// As tarefas que a jornada cria:
// - "Revisar orçamento": avulsa, dom 04/10 às 09:00, peso 3 (pela grade);
// - "Ligar para a escola": avulsa, dom 04/10, dia inteiro, peso 8 (pela faixa);
// - "Enviar relatório": avulsa, seg 05/10 às 14:00, peso 6 (pela grade);
// - "Exercícios": todos os dias úteis às 07:00, peso 4 (pela grade e "Mais
//   opções"), pedida no domingo: a série começa na segunda (design §3).
//
// Cada tarefa da jornada dura 1 h. A produtividade conta só o que já
// terminou, em qualquer estado (design §4.1): a com hora no término, a de dia
// inteiro no fim do dia dela. No domingo, às 08:00, nada terminou.
const USUARIO_JORNADA = {
  email: "usuario.jornada@example.com",
  senha: "senha-correta",
} as const;

const DOMINGO_8H = new Date("2026-10-04T08:00:00-03:00");
const SEGUNDA_8H = new Date("2026-10-05T08:00:00-03:00");

const DOM_04 = "domingo, 4 de outubro de 2026";
const SEG_05 = "segunda-feira, 5 de outubro de 2026";
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const SEX_09 = "sexta-feira, 9 de outubro de 2026";
const SAB_10 = "sábado, 10 de outubro de 2026";
const SEMANA = [DOM_04, SEG_05, TER_06, QUA_07, QUI_08, SEX_09, SAB_10];
const DIAS_UTEIS = [SEG_05, TER_06, QUA_07, QUI_08, SEX_09];

const ORCAMENTO = "Revisar orçamento";
const ESCOLA = "Ligar para a escola";
const RELATORIO = "Enviar relatório";
const EXERCICIOS = "Exercícios";
const TODOS_OS_DIAS_UTEIS = "Todos os dias úteis (segunda a sexta-feira)";
const OITO_SEGUNDOS = 8000;

/** Minuto do dia de uma hora: `minutos(14, 10)` = 850. */
function minutos(hora: number, minuto = 0): number {
  return hora * 60 + minuto;
}

/** Os nomes acessíveis de uma lista, em ordem (o `toHaveAccessibleName` não aceita lista). */
async function esperarNomes(lista: Locator, nomes: string[]): Promise<void> {
  await expect(lista).toHaveCount(nomes.length);
  for (const [indice, nome] of nomes.entries()) {
    await expect(lista.nth(indice)).toHaveAccessibleName(nome);
  }
}

async function entrarComoJornada(page: Page): Promise<Casca> {
  await new PaginaLogin(page).entrar(USUARIO_JORNADA.email, USUARIO_JORNADA.senha);
  const casca = new Casca(page);
  await casca.esperar();
  return casca;
}

/**
 * Os page objects e as conferências que os passos da jornada usam. Os
 * métodos são propriedades de seta, para cada passo poder desestruturá-los.
 */
class Jornada {
  readonly grade: GradeHorarios;
  readonly produtividade: Produtividade;
  readonly criacao: PopoverCriacao;
  readonly detalhes: PopoverDetalhes;
  readonly avisos: AvisoDesfazer;
  readonly edicao: PaginaEdicao;
  readonly casca: Casca;

  constructor(readonly page: Page) {
    this.grade = new GradeHorarios(page);
    this.produtividade = new Produtividade(page);
    this.criacao = new PopoverCriacao(page);
    this.detalhes = new PopoverDetalhes(page);
    this.avisos = new AvisoDesfazer(page);
    this.edicao = new PaginaEdicao(page);
    this.casca = new Casca(page);
  }

  /** O % do dia no cabeçalho da coluna (Dia e Semana, só antes de hoje). */
  readonly doDia = (dia: string): Locator =>
    this.produtividade.doDia(this.casca.areaPrincipal.coluna(dia));

  /**
   * A carga planejada no cabeçalho da coluna (Dia e Semana, de hoje em
   * diante, fase 36): todas as tarefas do dia, concluídas ou não.
   */
  readonly planejado = (dia: string): Locator =>
    this.produtividade.planejadoDoDia(this.casca.areaPrincipal.coluna(dia));

  /** As tarefas com o título na coluna de horários do dia. */
  readonly naColuna = (dia: string, titulo: string): Locator =>
    this.grade.tarefa(this.grade.coluna(dia), titulo);

  /** O traço no cabeçalho e no painel, sem os pontos: nada conta ainda. */
  readonly esperarSemNumero = async (): Promise<void> => {
    await expect(this.produtividade.indicador).toHaveText("—");
    await expect(this.produtividade.percentualDoPainel).toHaveText("—");
    await expect(this.produtividade.pontosDoPainel).toHaveCount(0);
  };

  /** O percentual do cabeçalho e o do painel, e os pontos do painel. */
  readonly esperarProdutividade = async (
    percentual: string,
    pontos: string,
  ): Promise<void> => {
    await expect(this.produtividade.indicador).toHaveText(percentual);
    await expect(this.produtividade.percentualDoPainel).toHaveText(percentual);
    await expect(this.produtividade.pontosDoPainel).toHaveText(pontos);
  };

  /** Abre os detalhes, confere as linhas e fecha com Esc. */
  readonly esperarNosDetalhes = async (
    tarefa: Locator,
    linhas: string[],
  ): Promise<void> => {
    await tarefa.click();
    for (const linha of linhas) {
      await expect(this.detalhes.texto(linha)).toBeVisible();
    }
    await this.page.keyboard.press("Escape");
    await expect(this.detalhes.dialogo).toHaveCount(0);
  };

  /**
   * A semana de 04 a 10/10 como a jornada a deixa depois do passo 7, com
   * hoje = segunda, 05/10, às 08:00. Contam o que já terminou: o orçamento
   * (3, concluído), a escola (8, pendente e atrasada) e os Exercícios de
   * segunda (4, concluídos, das 07:00 às 08:00). O relatório (6, concluído,
   * movido para quarta) e os Exercícios de terça em diante (7) ainda não
   * terminaram. Concluídas 3 + 4 = 7; total 3 + 8 + 4 = 15; 7 ÷ 15 = 46,67%,
   * exibido como 46%.
   *
   * Com `tercaConcluida` (o passo 9, antes de sair), os Exercícios de terça
   * estão concluídos, adiantados: não terminaram, e a conta é a mesma.
   */
  readonly esperarSemana = async ({
    tercaConcluida,
  }: {
    tercaConcluida: boolean;
  }): Promise<void> => {
    const { grade, doDia, planejado, esperarProdutividade } = this;
    await esperarProdutividade("46%", "7 de 15 pontos");
    await esperarNomes(grade.tarefasEm(grade.diaInteiro(DOM_04)), [ESCOLA]);
    await esperarNomes(grade.tarefasEm(grade.coluna(DOM_04)), [
      `${ORCAMENTO}, 09:00, concluída`,
    ]);
    await esperarNomes(grade.tarefasEm(grade.coluna(SEG_05)), [
      `${EXERCICIOS}, 07:00, concluída`,
    ]);
    await esperarNomes(grade.tarefasEm(grade.coluna(TER_06)), [
      tercaConcluida ? `${EXERCICIOS}, 07:00, concluída` : `${EXERCICIOS}, 07:00`,
    ]);
    await esperarNomes(grade.tarefasEm(grade.coluna(QUA_07)), [
      `${EXERCICIOS}, 07:00`,
      `${RELATORIO}, 16:00, concluída`,
    ]);
    for (const dia of [QUI_08, SEX_09]) {
      await esperarNomes(grade.tarefasEm(grade.coluna(dia)), [`${EXERCICIOS}, 07:00`]);
    }
    await expect(grade.tarefasEm(grade.coluna(SAB_10))).toHaveCount(0);
    for (const dia of SEMANA.slice(1)) {
      await expect(grade.tarefasEm(grade.diaInteiro(dia))).toHaveCount(0);
    }
    // Domingo: 3 de 11 (27%). Segunda é hoje: no lugar do %, a carga, os
    // Exercícios (4, das 07:00 às 08:00). Os dias futuros não mostram %.
    await expect(doDia(DOM_04)).toHaveText("27%");
    await expect(planejado(SEG_05)).toHaveAccessibleName(
      "Planejado do dia: 4 pts · 1 h",
    );
    for (const dia of SEMANA.slice(1)) {
      await expect(doDia(dia)).toHaveCount(0);
    }
  };
}

/** Passo 1: login, a semana vazia e o "—". */
async function passo1({ page, casca, grade, produtividade }: Jornada): Promise<void> {
  await fixarRelogio(page, DOMINGO_8H);
  await page.goto("/");
  await entrarComoJornada(page);

  await casca.esperarCaminho("/semana/2026/10/4");
  await expect(casca.cabecalho.titulo).toHaveText("outubro de 2026");
  await expect(casca.areaPrincipal.colunaDeHoje).toHaveAccessibleName(DOM_04);
  await expect(produtividade.indicador).toHaveText("—");
  await expect(produtividade.percentualDoPainel).toHaveText("—");
  await expect(produtividade.pontosDoPainel).toHaveCount(0);
  await expect(grade.colunas).toHaveCount(7);
  await expect(grade.colunas.getByRole("button")).toHaveCount(0);
  await expect(grade.faixa.getByRole("button")).toHaveCount(0);
  await expect(produtividade.doDia(casca.areaPrincipal.main)).toHaveCount(0);
}

/** Passo 2: três avulsas com pesos diferentes e uma "dias úteis". */
async function passo2({ casca, grade, criacao, edicao, naColuna, esperarSemNumero, esperarNosDetalhes }: Jornada): Promise<void> {
  // Pela grade de hoje (são 08:00), às 09:10: cria no começo do trecho, 09:00.
  await grade.clicarNoHorario(DOM_04, minutos(9, 10));
  await expect(criacao.data).toHaveValue("2026-10-04");
  await expect(criacao.inicio).toHaveValue("09:00");
  await criacao.titulo.fill(ORCAMENTO);
  await criacao.peso.selectOption("3");
  await criacao.categoria.escolher("Carreira › Trabalho");
  await criacao.salvar.click();
  await expect(criacao.dialogo).toHaveCount(0);
  await expect(naColuna(DOM_04, ORCAMENTO)).toHaveAccessibleName(`${ORCAMENTO}, 09:00`);
  // A de hoje só termina às 10:00: ainda não conta.
  await esperarSemNumero();

  // Pela faixa "dia inteiro" do domingo.
  await grade.clicarNaFaixa(DOM_04);
  await expect(criacao.diaInteiro).toBeChecked();
  await criacao.titulo.fill(ESCOLA);
  await criacao.peso.selectOption("8");
  await criacao.categoria.escolher("FAR");
  await criacao.salvar.click();
  await expect(criacao.dialogo).toHaveCount(0);
  await expect(grade.tarefa(grade.diaInteiro(DOM_04), ESCOLA)).toHaveAccessibleName(ESCOLA);
  // A de dia inteiro termina com o domingo.
  await esperarSemNumero();

  // Pela grade da segunda, às 14:10: cria no começo do trecho, 14:00.
  await grade.clicarNoHorario(SEG_05, minutos(14, 10));
  await expect(criacao.data).toHaveValue("2026-10-05");
  await expect(criacao.inicio).toHaveValue("14:00");
  await criacao.titulo.fill(RELATORIO);
  await criacao.peso.selectOption("6");
  await criacao.categoria.escolher("Carreira › Trabalho");
  await criacao.salvar.click();
  await expect(criacao.dialogo).toHaveCount(0);
  await expect(naColuna(SEG_05, RELATORIO)).toHaveAccessibleName(`${RELATORIO}, 14:00`);
  // Futura e pendente: não conta.
  await esperarSemNumero();

  // A repetida: pela grade do domingo às 07:10 e "Mais opções".
  await grade.clicarNoHorario(DOM_04, minutos(7, 10));
  await criacao.titulo.fill(EXERCICIOS);
  await criacao.peso.selectOption("4");
  await criacao.dialogo.getByRole("button", { name: "Mais opções", exact: true }).click();
  await expect(edicao.pagina).toHaveAccessibleName("Nova tarefa");
  await expect(edicao.titulo).toHaveValue(EXERCICIOS);
  await expect(edicao.data).toHaveValue("2026-10-04");
  await expect(edicao.inicio).toHaveValue("07:00");
  await expect(edicao.peso).toHaveValue("4");
  await expect(edicao.categoria.campo).toHaveText(ESCOLHA_A_CATEGORIA);
  await edicao.categoria.escolher("Saúde › Atividade física");
  await edicao.escolherRepeticao(TODOS_OS_DIAS_UTEIS);
  await edicao.salvar.click();

  await casca.esperarCaminho("/semana/2026/10/4");
  // O domingo não casa com a regra: a série começa na segunda (design §3).
  for (const dia of DIAS_UTEIS) {
    await expect(naColuna(dia, EXERCICIOS)).toHaveAccessibleName(`${EXERCICIOS}, 07:00`);
  }
  await expect(naColuna(DOM_04, EXERCICIOS)).toHaveCount(0);
  await expect(naColuna(SAB_10, EXERCICIOS)).toHaveCount(0);
  await esperarSemNumero();
  await esperarNosDetalhes(naColuna(SEG_05, EXERCICIOS), [TODOS_OS_DIAS_UTEIS, "Peso 4"]);
}

/** Passo 3: concluir duas e conferir o %. */
async function passo3({ detalhes, avisos, doDia, planejado, naColuna, esperarSemNumero }: Jornada): Promise<void> {
  await naColuna(DOM_04, ORCAMENTO).click();
  await detalhes.concluir.click();
  await expect(avisos.aviso).toContainText("Tarefa concluída");
  await expect(naColuna(DOM_04, ORCAMENTO)).toHaveAccessibleName(
    `${ORCAMENTO}, 09:00, concluída`,
  );
  // Concluído antes de terminar (às 10:00), o orçamento ainda não conta.
  await esperarSemNumero();

  // O relatório é de segunda, futuro; concluído adiantado, também não.
  await naColuna(SEG_05, RELATORIO).click();
  await detalhes.concluir.click();
  await expect(naColuna(SEG_05, RELATORIO)).toHaveAccessibleName(
    `${RELATORIO}, 14:00, concluída`,
  );
  await esperarSemNumero();
  // Domingo é hoje: no lugar do %, a carga, com as concluídas (o orçamento,
  // 3, das 09:00 às 10:00, e a escola, 8, de dia inteiro).
  await expect(planejado(DOM_04)).toHaveAccessibleName(
    "Planejado do dia: 11 pts · 1 h",
  );
  await expect(doDia(DOM_04)).toHaveCount(0);
  // A segunda ainda é futura: mostra a carga, que não perde o relatório
  // concluído (6, das 14:00 às 15:00) e soma os Exercícios (4, das 07:00 às
  // 08:00).
  await expect(planejado(SEG_05)).toHaveAccessibleName(
    "Planejado do dia: 10 pts · 2 h",
  );

  // O aviso da última conclusão fica 8 s.
  await expect(avisos.aviso).toContainText("Tarefa concluída");
  await avisos.passar(OITO_SEGUNDOS - 1);
  await expect(avisos.aviso).toBeVisible();
  await avisos.passar(1);
  await expect(avisos.aviso).toHaveCount(0);
}

/** Passo 4: avançar para segunda: as pendentes de domingo ficam no domingo, e segunda passa a contar. */
async function passo4({ page, casca, grade, doDia, planejado, esperarProdutividade }: Jornada): Promise<void> {
  await page.clock.pauseAt(SEGUNDA_8H);
  await page.reload();
  await casca.esperar();

  await expect(casca.areaPrincipal.colunaDeHoje).toHaveAccessibleName(SEG_05);
  // A atrasada não rola para hoje.
  await expect(grade.tarefa(grade.diaInteiro(DOM_04), ESCOLA)).toHaveAccessibleName(ESCOLA);
  await expect(grade.tarefasEm(grade.diaInteiro(SEG_05))).toHaveCount(0);
  // Já terminaram o orçamento (3, concluído, às 10:00 de domingo), a escola
  // (8, pendente, com o domingo) e os Exercícios de segunda (4, pendentes, às
  // 08:00); o relatório (6, concluído) só termina às 15:00:
  // 3 ÷ (3 + 8 + 4) = 20%.
  await esperarProdutividade("20%", "3 de 15 pontos");
  await expect(doDia(DOM_04)).toHaveText("27%");
  // Segunda é hoje: no lugar do %, a carga do relatório (6, das 14:00 às
  // 15:00) e dos Exercícios (4, das 07:00 às 08:00).
  await expect(planejado(SEG_05)).toHaveAccessibleName(
    "Planejado do dia: 10 pts · 2 h",
  );
  await expect(doDia(SEG_05)).toHaveCount(0);
  await expect(doDia(TER_06)).toHaveCount(0);
}

/** Passo 5: arrastar de segunda para quarta, desfazer, arrastar de novo. */
async function passo5({ page, grade, avisos, planejado, naColuna, esperarProdutividade }: Jornada): Promise<void> {
  const relatorioNaSegunda = naColuna(SEG_05, RELATORIO);
  const relatorioNaQuarta = naColuna(QUA_07, RELATORIO);

  await arrastar(page, grade.pega(relatorioNaSegunda), await grade.noHorario(QUA_07, minutos(16)));

  await expect(avisos.aviso).toContainText("Tarefa movida");
  await expect(relatorioNaQuarta).toHaveAccessibleName(`${RELATORIO}, 16:00, concluída`);
  await expect(relatorioNaSegunda).toHaveCount(0);
  // Concluído e sem terminar, continua fora da conta; a segunda (hoje) fica
  // só com os Exercícios, e a carga do relatório vai para a quarta.
  await esperarProdutividade("20%", "3 de 15 pontos");
  await expect(planejado(SEG_05)).toHaveAccessibleName("Planejado do dia: 4 pts · 1 h");
  await expect(planejado(QUA_07)).toHaveAccessibleName("Planejado do dia: 10 pts · 2 h");

  await avisos.desfazer.click();

  await expect(avisos.aviso).toHaveCount(0);
  await expect(relatorioNaSegunda).toHaveAccessibleName(`${RELATORIO}, 14:00, concluída`);
  await expect(relatorioNaQuarta).toHaveCount(0);
  await expect(planejado(SEG_05)).toHaveAccessibleName("Planejado do dia: 10 pts · 2 h");

  await arrastar(page, grade.pega(relatorioNaSegunda), await grade.noHorario(QUA_07, minutos(16)));

  await expect(avisos.aviso).toContainText("Tarefa movida");
  await expect(relatorioNaQuarta).toHaveAccessibleName(`${RELATORIO}, 16:00, concluída`);
  await expect(relatorioNaSegunda).toHaveCount(0);
  await expect(planejado(SEG_05)).toHaveAccessibleName("Planejado do dia: 4 pts · 1 h");
  await esperarProdutividade("20%", "3 de 15 pontos");
}

/** Passo 6: editar a diária "esta e as seguintes" a partir de terça: as conclusões de segunda continuam. */
async function passo6({ page, casca, detalhes, avisos, edicao, planejado, naColuna, esperarProdutividade, esperarNosDetalhes }: Jornada): Promise<void> {
  const exerciciosNaSegunda = naColuna(SEG_05, EXERCICIOS);
  const exerciciosNaTerca = naColuna(TER_06, EXERCICIOS);

  await exerciciosNaSegunda.click();
  await detalhes.concluir.click();
  await expect(avisos.aviso).toContainText("Tarefa concluída");
  await expect(exerciciosNaSegunda).toHaveAccessibleName(`${EXERCICIOS}, 07:00, concluída`);
  // Já terminados (às 08:00), contam: 3 + 4 = 7 de 15 = 46,67% → 46%. A
  // carga da segunda (hoje) não muda: ela soma as concluídas.
  await esperarProdutividade("46%", "7 de 15 pontos");
  await expect(planejado(SEG_05)).toHaveAccessibleName("Planejado do dia: 4 pts · 1 h");

  // Com o aviso da conclusão na tela, edita a de terça.
  await exerciciosNaTerca.click();
  await detalhes.editar.click();
  await edicao.esperar();
  await expect(edicao.pagina).toHaveAccessibleName("Editar tarefa");
  await expect(edicao.titulo).toHaveValue(EXERCICIOS);
  await expect(edicao.data).toHaveValue("2026-10-06");
  await expect(edicao.repeticao).toHaveValue(TODOS_OS_DIAS_UTEIS);
  await expect(edicao.categoria.campo).toHaveText("Saúde › Atividade física");
  await expect(edicao.peso).toHaveValue("4");
  await edicao.peso.selectOption("7");
  await edicao.salvar.click();
  await new DialogoEscopo(page, "Editar tarefa recorrente").escolher("Esta e as seguintes");

  await casca.esperarCaminho("/semana/2026/10/6");
  await expect(exerciciosNaTerca).toHaveAccessibleName(`${EXERCICIOS}, 07:00`);
  // Salvar a edição fechou o aviso da conclusão (design §5.9): o desfazer
  // dela seria recusado, porque a edição passou a ser a última alteração.
  await expect(avisos.aviso).toHaveCount(0);
  // A conclusão de segunda continua, e o peso dela também (a carga da
  // segunda fica em 4; a de terça já tem o peso novo).
  await expect(exerciciosNaSegunda).toHaveAccessibleName(`${EXERCICIOS}, 07:00, concluída`);
  await expect(planejado(SEG_05)).toHaveAccessibleName("Planejado do dia: 4 pts · 1 h");
  await expect(planejado(TER_06)).toHaveAccessibleName("Planejado do dia: 7 pts · 1 h");
  // Terça em diante é futura: o peso novo ainda não conta.
  await esperarProdutividade("46%", "7 de 15 pontos");
  await esperarNosDetalhes(exerciciosNaSegunda, [
    `${TODOS_OS_DIAS_UTEIS}, até 5 de outubro de 2026`,
    "Peso 4",
  ]);
  await esperarNosDetalhes(exerciciosNaTerca, [TODOS_OS_DIAS_UTEIS, "Peso 7"]);
  await esperarNosDetalhes(naColuna(SEX_09, EXERCICIOS), [TODOS_OS_DIAS_UTEIS, "Peso 7"]);
}

/** Passo 7: excluir uma ocorrência e desfazer. */
async function passo7({ page, detalhes, avisos, doDia, planejado, naColuna, esperarProdutividade, esperarSemana }: Jornada): Promise<void> {
  const exerciciosNaSegunda = naColuna(SEG_05, EXERCICIOS);

  // A de segunda é a única ocorrência da série original, que terminou na
  // véspera de terça: "Esta tarefa" a deixa sem ocorrência visível, e a
  // série é apagada (design §3.1).
  await exerciciosNaSegunda.click();
  await detalhes.excluir.click();
  await new DialogoEscopo(page, "Excluir tarefa recorrente").escolher("Esta tarefa");

  await expect(avisos.aviso).toContainText("Tarefa excluída");
  await expect(exerciciosNaSegunda).toHaveCount(0);
  // Sem os 4 concluídos: 3 de 3 + 8 = 11 → 27%. Na segunda, nada mais
  // conta, e ela fica sem carga.
  await esperarProdutividade("27%", "3 de 11 pontos");
  await expect(doDia(SEG_05)).toHaveCount(0);
  await expect(planejado(SEG_05)).toHaveCount(0);
  // A série nova, de terça em diante, não foi tocada.
  await expect(naColuna(TER_06, EXERCICIOS)).toHaveAccessibleName(`${EXERCICIOS}, 07:00`);

  await avisos.desfazer.click();

  await expect(avisos.aviso).toHaveCount(0);
  // Volta exatamente como estava, concluída.
  await expect(exerciciosNaSegunda).toHaveAccessibleName(`${EXERCICIOS}, 07:00, concluída`);
  await esperarSemana({ tercaConcluida: false });
}

/** O % e os pontos do período da Análise: o do cabeçalho e o do Total na tabela. */
async function esperarNaAnalise(
  page: Page,
  percentual: string,
  pontos: string,
): Promise<void> {
  const analise = new PaginaAnalise(page);
  await expect(new Produtividade(page).indicador).toHaveText(percentual);
  await expect(analise.celula("Total", "Cumprimento")).toHaveText(percentual);
  await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute("title", pontos);
}

/** Passo 8: hoje no Dia, o resto do mês, o Mês da Análise e o período personalizado de 01/10 a 06/10. */
async function passo8({ page, casca, grade, produtividade, doDia, esperarProdutividade }: Jornada): Promise<void> {
  const { cabecalho } = casca;
  await expect(cabecalho.seletorVisao).toHaveText("Semana");
  await casca.esperarCaminho("/semana/2026/10/6");
  await esperarNomes(grade.tarefasEm(grade.doDia(DOM_04)), [
    ESCOLA,
    `${ORCAMENTO}, 09:00, concluída`,
  ]);
  await esperarNomes(grade.tarefasEm(grade.doDia(SEG_05)), [
    `${EXERCICIOS}, 07:00, concluída`,
  ]);
  await esperarNomes(grade.tarefasEm(grade.doDia(QUA_07)), [
    `${EXERCICIOS}, 07:00`,
    `${RELATORIO}, 16:00, concluída`,
  ]);
  await expect(doDia(DOM_04)).toHaveText("27%");
  await expect(doDia(TER_06)).toHaveCount(0);

  // Hoje (segunda), no Dia: o período é o dia, e nele só os Exercícios,
  // 4 pontos, concluídos.
  await casca.areaPrincipal.numeroDoDia(SEG_05).click();
  await casca.esperarCaminho("/dia/2026/10/5");
  await esperarProdutividade("100%", "4 de 4 pontos");
  await expect(produtividade.indicador).toHaveAttribute("title", "4 de 4 pontos");
  await page.goBack();
  await casca.esperarCaminho("/semana/2026/10/6");
  await expect(cabecalho.seletorVisao).toHaveText("Semana");

  // A série nova segue até o fim do mês, só nos dias úteis.
  await cabecalho.proximo.click();
  await casca.esperarCaminho("/semana/2026/10/13");
  await expect(grade.tarefasEm(grade.doDia("domingo, 11 de outubro de 2026"))).toHaveCount(0);
  await cabecalho.proximo.click();
  await cabecalho.proximo.click();
  await casca.esperarCaminho("/semana/2026/10/27");
  await esperarNomes(grade.tarefasEm(grade.doDia("sexta-feira, 30 de outubro de 2026")), [
    `${EXERCICIOS}, 07:00`,
  ]);
  await expect(grade.tarefasEm(grade.doDia("sábado, 31 de outubro de 2026"))).toHaveCount(0);
  for (let volta = 0; volta < 3; volta += 1) {
    await cabecalho.anterior.click();
  }
  await casca.esperarCaminho("/semana/2026/10/6");

  // Outubro, no Mês da Análise, tem os mesmos pontos da semana: nada fora
  // dela conta.
  await casca.gaveta.link("Análise").click();
  await casca.esperarCaminho("/analise/semana/2026/10/6");
  const analise = new PaginaAnalise(page);
  await analise.escolherPeriodo("Mês");
  await casca.esperarCaminho("/analise/mes/2026/10/6");
  await esperarNaAnalise(page, "46%", "7 de 15 pontos");

  // De 01/10 a 06/10, com hoje = segunda, 08:00: contam o orçamento (3,
  // concluído), a escola (8) e os Exercícios de segunda (4, concluídos).
  // Os de terça (7) são futuros pendentes, e o relatório (quarta) fica
  // fora. 3 + 4 = 7 de 3 + 8 + 4 = 15: 46,67% → 46%, como a semana. A
  // calculadora saiu do painel (fase 30): o período vai no Personalizado da
  // Análise, e o Total em Pontos é o "7 de 15 pontos".
  await analise.escolherPeriodo("Personalizado");
  await analise.de.fill("01/10/2026");
  await analise.ate.fill("06/10/2026");
  await casca.esperarCaminho("/analise/personalizado/2026-10-01/2026-10-06");
  await expect(produtividade.indicador).toHaveText("46%");
  await expect(analise.celula("Total", "Cumprimento")).toHaveText("46%");
  await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute(
    "title",
    "7 de 15 pontos",
  );
  await casca.gaveta.link("Agenda").click();
  await casca.esperarCaminho("/semana/2026/10/6");
}

/** Passo 9: sair e entrar de novo: tudo continua igual. */
async function passo9({ page, casca, detalhes, avisos, naColuna, esperarSemana }: Jornada): Promise<void> {
  // Antes de sair, conclui adiantados os Exercícios de terça (peso novo, 7),
  // que só contam quando terminarem, e sai com o aviso da conclusão na tela.
  await expect(casca.cabecalho.seletorVisao).toHaveText("Semana");
  await casca.esperarCaminho("/semana/2026/10/6");
  await naColuna(TER_06, EXERCICIOS).click();
  await detalhes.concluir.click();
  await expect(avisos.aviso).toContainText("Tarefa concluída");
  await esperarSemana({ tercaConcluida: true });

  await casca.cabecalho.sair();
  await expect(page).toHaveURL((url) => url.pathname === "/login");

  await entrarComoJornada(page);

  await casca.esperarCaminho("/semana/2026/10/5");
  await expect(casca.areaPrincipal.colunaDeHoje).toHaveAccessibleName(SEG_05);
  await esperarSemana({ tercaConcluida: true });
  // O aviso era da sessão que acabou: quem entra não o vê de novo.
  await expect(avisos.aviso).toHaveCount(0);

  // O mês, no Mês da Análise.
  await casca.gaveta.link("Análise").click();
  await casca.esperarCaminho("/analise/semana/2026/10/5");
  await new PaginaAnalise(page).escolherPeriodo("Mês");
  await casca.esperarCaminho("/analise/mes/2026/10/5");
  await esperarNaAnalise(page, "46%", "7 de 15 pontos");
}

test.beforeEach(async () => {
  await restaurarMassa();
});

test.afterAll(async () => {
  await restaurarMassa();
});

test("uma semana de uso: criar, concluir, virar o dia, arrastar, editar, excluir, desfazer, sair e voltar", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const jornada = new Jornada(page);

  await test.step("1. login, a semana vazia e o \"—\"", () => passo1(jornada));
  await test.step("2. três avulsas com pesos diferentes e uma \"dias úteis\"", () => passo2(jornada));
  await test.step("3. concluir duas e conferir o %", () => passo3(jornada));
  await test.step("4. avançar para segunda: as pendentes de domingo ficam no domingo, e segunda passa a contar", () => passo4(jornada));
  await test.step("5. arrastar de segunda para quarta, desfazer, arrastar de novo", () => passo5(jornada));
  await test.step("6. editar a diária \"esta e as seguintes\" a partir de terça: as conclusões de segunda continuam", () => passo6(jornada));
  await test.step("7. excluir uma ocorrência e desfazer", () => passo7(jornada));
  await test.step("8. hoje no Dia, o resto do mês, o Mês da Análise e o período personalizado de 01/10 a 06/10", () => passo8(jornada));
  await test.step("9. sair e entrar de novo: tudo continua igual", () => passo9(jornada));
});
