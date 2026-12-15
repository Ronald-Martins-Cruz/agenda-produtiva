import { expect, test, type Locator, type Page } from "@playwright/test";

import { Casca } from "./suporte/Casca";
import { coresDe, lerCor, lerTokenDaCategoria } from "./suporte/cor";
import { DialogoEscopo } from "./suporte/DialogoEscopo";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PaginaAnalise } from "./suporte/PaginaAnalise";
import { PaginaCategorias, type CorDaPaleta } from "./suporte/PaginaCategorias";
import { PaginaEdicao } from "./suporte/PaginaEdicao";
import { PaginaLogin } from "./suporte/PaginaLogin";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";

// A jornada da v2 (fase 32): a semana de 04 a 10/10/2026 de quem começa a
// usar a agenda com as categorias prontas. O usuário da jornada
// (`api/sql/teste/006-usuario-jornada.sql`) não tem tarefa nenhuma e tem a
// lista inicial (Carreira azul, FAR rosa, Saúde verde). O relógio começa na
// segunda, 05/10, às 08:00, e anda para terça, 06/10, às 08:00.
//
// Na tela Categorias, a jornada cria a subcategoria "Inglês" em Carreira e
// troca a cor de FAR para laranja. As tarefas:
// - "Estudar para a prova": Carreira › Concursos, seg 05/10, 14:00 – 16:30
//   (2 h 30), peso 6, pela grade; concluída na segunda;
// - "Dormir": Saúde › Sono, seg 05/10, 23:00 – 07:00 (8 h, atravessa a
//   meia-noite), peso 4, pela grade; concluída na terça, pela parte da manhã;
// - "Aula de inglês": Carreira › Inglês, ter 06/10, 19:00 – 20:30 (1 h 30),
//   peso 5, pela grade; pendente;
// - "Alongamento": Saúde › Atividade física, diariamente desde seg 05/10,
//   06:00 – 06:30 (30 min), peso 2, pela grade e "Mais opções"; concluídas a
//   de segunda e a de quinta (adiantada); a de quarta passa para "Saúde"
//   (direto na categoria) com "Esta tarefa";
// - "Almoço com a família": FAR, sáb 10/10, dia inteiro, peso 3, pela faixa;
//   pendente. FAR é arquivada no fim, com a tarefa dentro.
//
// O concluído e o que conta são só o que já terminou, em qualquer estado
// (design §4.1): a com hora no término (o Dormir, às 07:00 de terça), a de
// dia inteiro no fim do dia dela. Com hoje = terça, às 08:00, na semana (as
// contas estão nos passos): terminaram as de segunda e o alongamento de
// terça; a aula (19:00) e o alongamento de quinta, concluído adiantado,
// ainda não.
//
// | Linha            | Pontos: planejado, concluído, conta | Horas: planejado, concluído, conta |
// |------------------|-------------------------------------|------------------------------------|
// | Carreira         | 11, 6, 6 → 100%                     | 4 h, 2 h 30, 2 h 30 → 100%         |
// |   Concursos      | 6, 6, 6 → 100%                      | 2 h 30, 2 h 30, 2 h 30 → 100%      |
// |   Inglês         | 5, 0, 0 → —                         | 1 h 30, 0, 0 → —                   |
// | FAR (e a geral)  | 3, 0, 0 → —                         | 0, 0, 0 → —                        |
// | Saúde            | 16, 6, 8 → 75%                      | 11 h, 8 h 30, 9 h → 94%            |
// |   Saúde (geral)  | 2, 0, 0 → —                         | 30 min, 0, 0 → —                   |
// |   Ativ. física   | 10, 2, 4 → 50%                      | 2 h 30, 30 min, 1 h → 50%          |
// |   Sono           | 4, 4, 4 → 100%                      | 8 h, 8 h, 8 h → 100%               |
// | Total            | 30, 12, 14 → 85% (o painel)         | 15 h, 11 h, 11 h 30 → 95%          |
const USUARIO_JORNADA = {
  email: "usuario.jornada@example.com",
  senha: "senha-correta",
} as const;

const SEGUNDA_8H = new Date("2026-10-05T08:00:00-03:00");
const TERCA_8H = new Date("2026-10-06T08:00:00-03:00");

const DOM_04 = "domingo, 4 de outubro de 2026";
const SEG_05 = "segunda-feira, 5 de outubro de 2026";
const TER_06 = "terça-feira, 6 de outubro de 2026";
const QUA_07 = "quarta-feira, 7 de outubro de 2026";
const QUI_08 = "quinta-feira, 8 de outubro de 2026";
const SEX_09 = "sexta-feira, 9 de outubro de 2026";
const SAB_10 = "sábado, 10 de outubro de 2026";
const SEMANA = [DOM_04, SEG_05, TER_06, QUA_07, QUI_08, SEX_09, SAB_10];

const ESTUDAR = "Estudar para a prova";
const DORMIR = "Dormir";
const INGLES = "Aula de inglês";
const ALONGAMENTO = "Alongamento";
const ALMOCO = "Almoço com a família";

const CONCURSOS = "Carreira › Concursos";
const CARREIRA_INGLES = "Carreira › Inglês";
const SONO = "Saúde › Sono";
const ATIVIDADE_FISICA = "Saúde › Atividade física";

/** A árvore das ativas, com o Inglês e sem FAR (arquivada no fim). */
const ATIVAS_DE_CARREIRA = [
  "Carreira",
  "Carreira › Concursos",
  "Carreira › Faculdade",
  CARREIRA_INGLES,
  "Carreira › Trabalho",
];
const ATIVAS_DE_SAUDE = [
  "Saúde",
  "Saúde › Alimentação",
  ATIVIDADE_FISICA,
  SONO,
  "Saúde › Tratamento da dor",
];
const ATIVAS_SEM_FAR = [...ATIVAS_DE_CARREIRA, ...ATIVAS_DE_SAUDE];

/**
 * O planejado da semana, por categoria: Carreira 6 + 5 = 11; FAR 3; Saúde
 * 4 + 6 × 2 = 16; total 30. As partes, ao inteiro mais próximo: 36,67 → 37,
 * 10 e 53,33 → 53.
 */
const PLANEJADO_DA_SEMANA = [
  "Carreira: 11 pontos, 37%",
  "FAR: 3 pontos, 10%",
  "Saúde: 16 pontos, 53%",
];
const LINHAS_DA_SEMANA = [
  "Carreira",
  "Concursos",
  "Inglês",
  "FAR",
  "FAR (geral)",
  "Saúde",
  "Saúde (geral)",
  "Atividade física",
  "Sono",
  "Total",
];

/** Minuto do dia de uma hora: `minutos(14, 10)` = 850. */
function minutos(hora: number, minuto = 0): number {
  return hora * 60 + minuto;
}

/** Os nomes acessíveis de uma lista, em ordem. */
async function esperarNomes(lista: Locator, nomes: readonly string[]): Promise<void> {
  await expect(lista).toHaveCount(nomes.length);
  for (const [indice, nome] of nomes.entries()) {
    await expect(lista.nth(indice)).toHaveAccessibleName(nome);
  }
}

async function entrarComoJornada(page: Page): Promise<void> {
  await new PaginaLogin(page).entrar(USUARIO_JORNADA.email, USUARIO_JORNADA.senha);
  await new Casca(page).esperar();
}

/**
 * Os page objects e as conferências que os passos usam. Os métodos são
 * propriedades de seta, para cada passo poder desestruturá-los.
 */
class Jornada {
  readonly casca: Casca;
  readonly grade: GradeHorarios;
  readonly criacao: PopoverCriacao;
  readonly detalhes: PopoverDetalhes;
  readonly edicao: PaginaEdicao;
  readonly produtividade: Produtividade;
  readonly categorias: PaginaCategorias;
  readonly analise: PaginaAnalise;

  constructor(readonly page: Page) {
    this.casca = new Casca(page);
    this.grade = new GradeHorarios(page);
    this.criacao = new PopoverCriacao(page);
    this.detalhes = new PopoverDetalhes(page);
    this.edicao = new PaginaEdicao(page);
    this.produtividade = new Produtividade(page);
    this.categorias = new PaginaCategorias(page);
    this.analise = new PaginaAnalise(page);
  }

  /** As tarefas com o título na coluna de horários do dia (as duas partes da meia-noite têm o mesmo nome). */
  readonly naColuna = (dia: string, titulo: string): Locator =>
    this.grade.tarefa(this.grade.coluna(dia), titulo);

  /** O % do dia no cabeçalho da coluna (só antes de hoje). */
  readonly doDia = (dia: string): Locator =>
    this.produtividade.doDia(this.casca.areaPrincipal.coluna(dia));

  /**
   * A carga planejada no cabeçalho da coluna (de hoje em diante, fase 36):
   * todas as tarefas do dia; a que atravessa a meia-noite, inteira no dia do
   * início.
   */
  readonly planejado = (dia: string): Locator =>
    this.produtividade.planejadoDoDia(this.casca.areaPrincipal.coluna(dia));

  /** O traço no cabeçalho e no painel, sem os pontos: nada conta ainda. */
  readonly esperarSemNumero = async (): Promise<void> => {
    await expect(this.produtividade.indicador).toHaveText("—");
    await expect(this.produtividade.percentualDoPainel).toHaveText("—");
    await expect(this.produtividade.pontosDoPainel).toHaveCount(0);
  };

  /** O percentual do cabeçalho e o do painel, e os pontos do painel. */
  readonly esperarProdutividade = async (percentual: string, pontos: string): Promise<void> => {
    await expect(this.produtividade.indicador).toHaveText(percentual);
    await expect(this.produtividade.percentualDoPainel).toHaveText(percentual);
    await expect(this.produtividade.pontosDoPainel).toHaveText(pontos);
  };

  /** Abre os detalhes, confere as linhas e fecha com Esc. */
  readonly esperarNosDetalhes = async (tarefa: Locator, linhas: string[]): Promise<void> => {
    await tarefa.click();
    for (const linha of linhas) {
      await expect(this.detalhes.texto(linha)).toBeVisible();
    }
    await this.page.keyboard.press("Escape");
    await expect(this.detalhes.dialogo).toHaveCount(0);
  };

  /** O fundo e o texto do elemento são os tokens da cor (as categorias chegam por um pedido próprio). */
  readonly esperarCor = async (elemento: Locator, cor: CorDaPaleta): Promise<void> => {
    const token = await lerTokenDaCategoria(this.page, cor);
    await expect.poll(() => coresDe(elemento)).toEqual(token);
  };

  /** O fundo da concluída: a cor da categoria esmaecida (design §6). */
  readonly esperarEsmaecida = async (elemento: Locator, cor: CorDaPaleta): Promise<void> => {
    const esmaecida = await lerCor(
      this.page,
      `color-mix(in srgb, var(--categoria-${cor}) 25%, var(--background))`,
    );
    await expect.poll(async () => (await coresDe(elemento)).fundo).toBe(esmaecida);
  };

  /** As tarefas de um lugar da grade, pelo nome inteiro, em qualquer ordem. */
  readonly esperarTarefas = async (onde: Locator, nomes: string[]): Promise<void> => {
    await expect(this.grade.tarefasEm(onde)).toHaveCount(nomes.length);
    for (const nome of nomes) {
      await expect(this.grade.tarefaChamada(onde, nome)).toHaveCount(1);
    }
  };

  /**
   * A semana como a jornada a deixa, com hoje = terça, 08:00: a
   * produtividade (12 de 14: a segunda inteira, 12, e o alongamento de terça,
   * 2, pendente), as tarefas de cada dia e o % dos dias antes de hoje.
   * Segunda: 6 + 4 + 2 = 12 de 12. Terça é hoje e mostra a carga: a aula (5,
   * 1 h 30) e o alongamento (2, 30 min), sem a manhã do Dormir, que conta na
   * segunda.
   */
  readonly esperarSemana = async (): Promise<void> => {
    const { grade, doDia, planejado, esperarProdutividade, esperarTarefas } = this;
    await esperarProdutividade("85%", "12 de 14 pontos");
    await expect(grade.tarefasEm(grade.coluna(DOM_04))).toHaveCount(0);
    await esperarTarefas(grade.coluna(SEG_05), [
      `${ALONGAMENTO}, 06:00, concluída`,
      `${ESTUDAR}, 14:00, concluída`,
      `${DORMIR}, 23:00, concluída`,
    ]);
    await esperarTarefas(grade.coluna(TER_06), [
      `${DORMIR}, 23:00, concluída`,
      `${ALONGAMENTO}, 06:00`,
      `${INGLES}, 19:00`,
    ]);
    await esperarTarefas(grade.coluna(QUA_07), [`${ALONGAMENTO}, 06:00`]);
    await esperarTarefas(grade.coluna(QUI_08), [`${ALONGAMENTO}, 06:00, concluída`]);
    for (const dia of [SEX_09, SAB_10]) {
      await esperarTarefas(grade.coluna(dia), [`${ALONGAMENTO}, 06:00`]);
    }
    await esperarTarefas(grade.diaInteiro(SAB_10), [ALMOCO]);
    for (const dia of SEMANA.slice(0, 6)) {
      await expect(grade.tarefasEm(grade.diaInteiro(dia))).toHaveCount(0);
    }
    await expect(doDia(DOM_04)).toHaveCount(0);
    await expect(doDia(SEG_05)).toHaveText("100%");
    await expect(planejado(TER_06)).toHaveAccessibleName("Planejado do dia: 7 pts · 2 h");
    for (const dia of SEMANA.slice(2)) {
      await expect(doDia(dia)).toHaveCount(0);
    }
  };

  /** A tabela da Análise da semana, em Pontos (a conta de cada linha está no topo do arquivo). */
  readonly esperarTabelaDaSemana = async (): Promise<void> => {
    const { analise } = this;
    await expect(analise.nomesDasLinhas()).toHaveText(LINHAS_DA_SEMANA);
    await analise.esperarValores("Carreira", ["11", "6", "6", "100%"]);
    await analise.esperarValores("Concursos", ["6", "6", "6", "100%"]);
    await analise.esperarValores("Inglês", ["5", "0", "0", "—"]);
    await analise.esperarValores("FAR", ["3", "0", "0", "—"]);
    await analise.esperarValores("FAR (geral)", ["3", "0", "0", "—"]);
    await analise.esperarValores("Saúde", ["16", "8", "6", "75%"]);
    await analise.esperarValores("Saúde (geral)", ["2", "0", "0", "—"]);
    await analise.esperarValores("Atividade física", ["10", "4", "2", "50%"]);
    await analise.esperarValores("Sono", ["4", "4", "4", "100%"]);
    await analise.esperarValores("Total", ["30", "14", "12", "85%"]);
  };
}

/** Passo 1: login na segunda e, na tela Categorias, uma subcategoria nova e uma cor trocada. */
async function passo1({ page, casca, produtividade, categorias }: Jornada): Promise<void> {
  await fixarRelogio(page, SEGUNDA_8H);
  await page.goto("/");
  await entrarComoJornada(page);
  await casca.esperarCaminho("/semana/2026/10/5");
  await expect(produtividade.indicador).toHaveText("—");

  await casca.gaveta.link("Categorias").click();
  await casca.esperarCaminho("/categorias");
  const { dialogo } = categorias;
  await categorias.novaSubcategoria("Carreira").click();
  await expect(dialogo.titulo).toHaveText("Nova subcategoria em Carreira");
  await dialogo.nome.fill("Inglês");
  await dialogo.salvarEFechar();

  await categorias.acao("FAR", "Trocar a cor");
  await expect(dialogo.cor("Rosa")).toBeChecked();
  await dialogo.cor("Laranja").click();
  await dialogo.salvarEFechar();

  await expect
    .poll(() => categorias.arvore())
    .toEqual([
      ...ATIVAS_DE_CARREIRA,
      "FAR",
      "FAR › Aparência",
      "FAR › Habilidades sociais",
      ...ATIVAS_DE_SAUDE,
    ]);
  const laranja = await categorias.lerToken("laranja");
  await expect
    .poll(() => categorias.corDaAmostra(categorias.linha("FAR")))
    .toBe(laranja.fundo);

  await casca.gaveta.link("Agenda").click();
  await casca.esperarCaminho("/semana/2026/10/5");
}

/** Passo 2: pela grade, três tarefas com términos diferentes, uma atravessando a meia-noite. */
async function passo2({ grade, criacao, naColuna, esperarSemNumero }: Jornada): Promise<void> {
  // Segunda, 14:10: o clique cria de 14:00 a 15:00; o término vai a 16:30.
  await grade.clicarNoHorario(SEG_05, minutos(14, 10));
  await expect(criacao.inicio).toHaveValue("14:00");
  await expect(criacao.termino).toHaveValue("15:00");
  await criacao.termino.fill("16:30");
  await criacao.titulo.fill(ESTUDAR);
  await criacao.peso.fill("6");
  await criacao.categoria.escolher(CONCURSOS);
  await criacao.salvar.click();
  await expect(criacao.dialogo).toHaveCount(0);
  const estudar = naColuna(SEG_05, ESTUDAR);
  await expect(estudar).toHaveAccessibleName(`${ESTUDAR}, 14:00`);
  expect(await grade.linhasDoTexto(estudar)).toEqual([ESTUDAR, "14:00 – 16:30"]);
  expect(await grade.minutosDaAltura(estudar, SEG_05)).toBeCloseTo(150, 0);
  // De hoje, mas só termina às 16:30: ainda não conta (são 08:00).
  await esperarSemNumero();

  // Segunda, 23:10, até 07:00 do dia seguinte.
  await grade.rolarAte("20:00");
  await grade.clicarNoHorario(SEG_05, minutos(23, 10));
  await expect(criacao.inicio).toHaveValue("23:00");
  await criacao.termino.fill("07:00");
  await expect(criacao.diaSeguinte).toBeVisible();
  await criacao.titulo.fill(DORMIR);
  await criacao.peso.fill("4");
  await criacao.categoria.escolher(SONO);
  await criacao.salvar.click();
  await expect(criacao.dialogo).toHaveCount(0);
  // A noite na segunda e a manhã na terça, com o mesmo nome.
  await expect(naColuna(SEG_05, DORMIR)).toHaveAccessibleName(`${DORMIR}, 23:00`);
  await expect(naColuna(TER_06, DORMIR)).toHaveAccessibleName(`${DORMIR}, 23:00`);
  expect(await grade.minutosDaAltura(naColuna(SEG_05, DORMIR), SEG_05)).toBeCloseTo(60, 0);
  expect(await grade.minutosDaAltura(naColuna(TER_06, DORMIR), TER_06)).toBeCloseTo(
    minutos(7),
    0,
  );
  // Conta inteira na segunda, o dia do início, quando terminar (07:00 de
  // terça).
  await esperarSemNumero();

  // Terça, 19:10, até 20:30, na subcategoria criada no passo 1.
  await grade.rolarAte("17:00");
  await grade.clicarNoHorario(TER_06, minutos(19, 10));
  await expect(criacao.inicio).toHaveValue("19:00");
  await criacao.termino.fill("20:30");
  await criacao.titulo.fill(INGLES);
  await criacao.peso.fill("5");
  await criacao.categoria.escolher(CARREIRA_INGLES);
  await criacao.salvar.click();
  await expect(criacao.dialogo).toHaveCount(0);
  await expect(naColuna(TER_06, INGLES)).toHaveAccessibleName(`${INGLES}, 19:00`);
  // Futura e pendente: não conta.
  await esperarSemNumero();
}

/** Passo 3: uma série diária com categoria, pela grade e "Mais opções". */
async function passo3({ casca, grade, criacao, edicao, naColuna, esperarProdutividade, esperarNosDetalhes }: Jornada): Promise<void> {
  await grade.rolarAte("05:00");
  await grade.clicarNoHorario(SEG_05, minutos(6, 10));
  await expect(criacao.inicio).toHaveValue("06:00");
  await criacao.termino.fill("06:30");
  await criacao.titulo.fill(ALONGAMENTO);
  await criacao.peso.fill("2");
  await criacao.categoria.escolher(ATIVIDADE_FISICA);
  await criacao.dialogo.getByRole("button", { name: "Mais opções", exact: true }).click();

  // A página completa traz o que foi digitado, o término e a categoria incluídos.
  await expect(edicao.pagina).toHaveAccessibleName("Nova tarefa");
  await expect(edicao.titulo).toHaveValue(ALONGAMENTO);
  await expect(edicao.inicio).toHaveValue("06:00");
  await expect(edicao.termino).toHaveValue("06:30");
  await expect(edicao.categoria.campo).toHaveText(ATIVIDADE_FISICA);
  await expect(edicao.peso).toHaveValue("2");
  await edicao.escolherRepeticao("Diariamente");
  await edicao.salvar.click();

  await casca.esperarCaminho("/semana/2026/10/5");
  for (const dia of SEMANA.slice(1)) {
    await expect(naColuna(dia, ALONGAMENTO)).toHaveAccessibleName(`${ALONGAMENTO}, 06:00`);
  }
  await expect(naColuna(DOM_04, ALONGAMENTO)).toHaveCount(0);
  // Só a de segunda (06:00 – 06:30) já terminou e conta: 0 de 2.
  await esperarProdutividade("0%", "0 de 2 pontos");
  await esperarNosDetalhes(naColuna(SEX_09, ALONGAMENTO), [
    "sexta-feira, 9 de outubro · 06:00 – 06:30",
    "Diariamente",
    ATIVIDADE_FISICA,
    "Peso 2",
  ]);
}

/** Passo 4: pela faixa da Semana, uma de dia inteiro em FAR, no sábado; a semana e outubro na produtividade. */
async function passo4({ casca, grade, criacao, produtividade, analise, esperarProdutividade }: Jornada): Promise<void> {
  await casca.esperarCaminho("/semana/2026/10/5");
  await grade.clicarNaFaixa(SAB_10);
  await expect(criacao.data).toHaveValue("2026-10-10");
  await expect(criacao.diaInteiro).toBeChecked();
  await criacao.titulo.fill(ALMOCO);
  await criacao.peso.fill("3");
  await criacao.categoria.escolher("FAR");
  await criacao.salvar.click();
  await expect(criacao.dialogo).toHaveCount(0);

  await esperarNomes(grade.tarefasEm(grade.doDia(SAB_10)), [ALMOCO, `${ALONGAMENTO}, 06:00`]);
  await esperarNomes(grade.tarefasEm(grade.doDia(SEG_05)), [
    `${ALONGAMENTO}, 06:00`,
    `${ESTUDAR}, 14:00`,
    `${DORMIR}, 23:00`,
  ]);
  // O almoço é futuro e pendente: com hoje = segunda, contam as mesmas de antes.
  await esperarProdutividade("0%", "0 de 2 pontos");
  await expect(grade.tarefa(grade.diaInteiro(SAB_10), ALMOCO)).toHaveAccessibleName(ALMOCO);

  // Outubro, no Mês da Análise, com hoje = segunda: as mesmas que contam na semana.
  await casca.gaveta.link("Análise").click();
  await casca.esperarCaminho("/analise/semana/2026/10/5");
  await analise.escolherPeriodo("Mês");
  await casca.esperarCaminho("/analise/mes/2026/10/5");
  await expect(produtividade.indicador).toHaveText("0%");
  await expect(analise.celula("Total", "Cumprimento")).toHaveText("0%");
  await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute("title", "0 de 2 pontos");
  await casca.gaveta.link("Agenda").click();
  await casca.esperarCaminho("/semana/2026/10/5");
}

/** Passo 5: concluir duas de segunda e uma de quinta, adiantada. */
async function passo5({ detalhes, naColuna, doDia, planejado, esperarProdutividade }: Jornada): Promise<void> {
  await naColuna(SEG_05, ALONGAMENTO).click();
  await detalhes.concluir.click();
  await expect(naColuna(SEG_05, ALONGAMENTO)).toHaveAccessibleName(
    `${ALONGAMENTO}, 06:00, concluída`,
  );
  // Já terminado (06:30): 2 de 2.
  await esperarProdutividade("100%", "2 de 2 pontos");

  await naColuna(SEG_05, ESTUDAR).click();
  await detalhes.concluir.click();
  await expect(naColuna(SEG_05, ESTUDAR)).toHaveAccessibleName(`${ESTUDAR}, 14:00, concluída`);
  // Concluído antes de terminar (16:30), o estudo ainda não conta: 2 de 2.
  // A segunda é hoje e mostra a carga, que soma as concluídas: 6 + 4 + 2
  // pontos, 2 h 30 + 8 h (o Dormir inteiro, no dia do início) + 30 min.
  await esperarProdutividade("100%", "2 de 2 pontos");
  await expect(planejado(SEG_05)).toHaveAccessibleName("Planejado do dia: 12 pts · 11 h");
  await expect(doDia(SEG_05)).toHaveCount(0);

  // Quinta é futura: concluída adiantada, só conta quando terminar.
  await naColuna(QUI_08, ALONGAMENTO).click();
  await detalhes.concluir.click();
  await expect(naColuna(QUI_08, ALONGAMENTO)).toHaveAccessibleName(
    `${ALONGAMENTO}, 06:00, concluída`,
  );
  // Continua 2 de 2. A quinta, futura, mostra a carga, que soma a
  // concluída: o alongamento, 2 pontos e 30 min.
  await esperarProdutividade("100%", "2 de 2 pontos");
  await expect(planejado(QUI_08)).toHaveAccessibleName("Planejado do dia: 2 pts · 30 min");
}

/** Passo 6: o relógio anda para terça; concluir o Dormir pela parte da manhã. */
async function passo6({ page, casca, detalhes, naColuna, doDia, planejado, esperarProdutividade }: Jornada): Promise<void> {
  await page.clock.pauseAt(TERCA_8H);
  await page.reload();
  await casca.esperar();
  await expect(casca.areaPrincipal.colunaDeHoje).toHaveAccessibleName(TER_06);
  // Terminaram o estudo (16:30 de segunda), o Dormir (07:00 de terça,
  // pendente) e o alongamento de terça (06:30, pendente); a aula (19:00) e
  // o alongamento de quinta, não: 2 + 6 = 8 de 2 + 6 + 4 + 2 = 14, 57,14% →
  // 57%. Segunda: 8 de 12. Terça é hoje e mostra a carga: 5 + 2 pontos,
  // 1 h 30 + 30 min.
  await esperarProdutividade("57%", "8 de 14 pontos");
  await expect(doDia(SEG_05)).toHaveText("66%");
  await expect(planejado(TER_06)).toHaveAccessibleName("Planejado do dia: 7 pts · 2 h");
  await expect(doDia(TER_06)).toHaveCount(0);

  // A manhã abre a mesma tarefa, com a data do início.
  const manha = naColuna(TER_06, DORMIR);
  await manha.click();
  await expect(
    detalhes.texto("segunda-feira, 5 de outubro · 23:00 – 07:00 (dia seguinte)"),
  ).toBeVisible();
  await expect(detalhes.texto(SONO)).toBeVisible();
  await detalhes.concluir.click();
  await expect(manha).toHaveAccessibleName(`${DORMIR}, 23:00, concluída`);
  await expect(naColuna(SEG_05, DORMIR)).toHaveAccessibleName(`${DORMIR}, 23:00, concluída`);
  // Conta na segunda: 8 + 4 = 12 de 14, 85,71% → 85%; a segunda, 12 de 12.
  // A carga de terça não muda: a manhã do Dormir não é dela.
  await esperarProdutividade("85%", "12 de 14 pontos");
  await expect(doDia(SEG_05)).toHaveText("100%");
  await expect(planejado(TER_06)).toHaveAccessibleName("Planejado do dia: 7 pts · 2 h");
}

/** Passo 7: a categoria de uma ocorrência muda com "Esta tarefa". */
async function passo7({ page, casca, detalhes, edicao, naColuna, esperarProdutividade, esperarNosDetalhes }: Jornada): Promise<void> {
  await naColuna(QUA_07, ALONGAMENTO).click();
  await detalhes.editar.click();
  await edicao.esperar();
  await expect(edicao.pagina).toHaveAccessibleName("Editar tarefa");
  await expect(edicao.data).toHaveValue("2026-10-07");
  await expect(edicao.termino).toHaveValue("06:30");
  await expect(edicao.categoria.campo).toHaveText(ATIVIDADE_FISICA);
  await edicao.categoria.escolher("Saúde");
  await edicao.salvar.click();
  await new DialogoEscopo(page, "Editar tarefa recorrente").escolher("Esta tarefa");

  await casca.esperarCaminho("/semana/2026/10/7");
  await esperarNosDetalhes(naColuna(QUA_07, ALONGAMENTO), [
    "quarta-feira, 7 de outubro · 06:00 – 06:30",
    "Saúde",
  ]);
  // As outras continuam em Atividade física.
  await esperarNosDetalhes(naColuna(QUI_08, ALONGAMENTO), [ATIVIDADE_FISICA]);
  await esperarNosDetalhes(naColuna(TER_06, ALONGAMENTO), [ATIVIDADE_FISICA]);
  // Futura e pendente: a produtividade não muda.
  await esperarProdutividade("85%", "12 de 14 pontos");
}

/** Passo 8: a agenda colorida, os detalhes com a categoria e o intervalo, e a pizza da gaveta. */
async function passo8({ page, casca, grade, naColuna, esperarCor, esperarEsmaecida, esperarNosDetalhes, esperarProdutividade, esperarSemana, esperarTarefas }: Jornada): Promise<void> {
  await esperarSemana();
  // Carreira é azul, e a subcategoria usa a cor dela; Saúde é verde; FAR,
  // laranja desde o passo 1. A concluída tem a cor esmaecida.
  await esperarCor(naColuna(TER_06, INGLES), "azul");
  await esperarEsmaecida(naColuna(SEG_05, ESTUDAR), "azul");
  await esperarEsmaecida(naColuna(SEG_05, DORMIR), "verde");
  await esperarEsmaecida(naColuna(TER_06, DORMIR), "verde");
  await esperarCor(naColuna(QUA_07, ALONGAMENTO), "verde");
  await esperarCor(naColuna(SEX_09, ALONGAMENTO), "verde");
  const almoco = grade.tarefa(grade.diaInteiro(SAB_10), ALMOCO);
  await esperarCor(almoco, "laranja");

  // No Dia de terça, a manhã do Dormir vem da véspera, com a cor, e não
  // conta: a terça tem a aula (5, das 19:00, que ainda não terminou) e o
  // alongamento (2, pendente, que terminou às 06:30).
  await casca.areaPrincipal.numeroDoDia(TER_06).click();
  await casca.esperarCaminho("/dia/2026/10/6");
  await esperarTarefas(grade.coluna(TER_06), [
    `${DORMIR}, 23:00, concluída`,
    `${ALONGAMENTO}, 06:00`,
    `${INGLES}, 19:00`,
  ]);
  await esperarEsmaecida(naColuna(TER_06, DORMIR), "verde");
  expect(await grade.minutosDaAltura(naColuna(TER_06, DORMIR), TER_06)).toBeCloseTo(
    minutos(7),
    0,
  );
  await esperarProdutividade("0%", "0 de 2 pontos");
  await casca.cabecalho.escolherVisao("Semana");
  await casca.esperarCaminho("/semana/2026/10/6");

  await esperarNosDetalhes(naColuna(TER_06, INGLES), [
    "terça-feira, 6 de outubro · 19:00 – 20:30",
    CARREIRA_INGLES,
    "Peso 5",
  ]);
  await esperarNosDetalhes(naColuna(SEG_05, ESTUDAR), [
    "segunda-feira, 5 de outubro · 14:00 – 16:30",
    CONCURSOS,
    "Peso 6",
  ]);
  await esperarNosDetalhes(almoco, ["sábado, 10 de outubro", "FAR", "Peso 3"]);

  // A pizza do planejado da semana, na gaveta, só em pontos.
  const pizza = casca.gaveta.planejado;
  await pizza.esperarMarcas("img", PLANEJADO_DA_SEMANA);
  await expect(pizza.texto("Planejado · 4–10 out.")).toHaveAttribute(
    "title",
    "Todas as tarefas da semana, inclusive as futuras.",
  );
  await expect(pizza.itensDaLegenda()).toHaveText(["Carreira11", "FAR3", "Saúde16"]);
  expect((await pizza.cores(pizza.marca("FAR: 3 pontos, 10%"))).preenchimento).toBe(
    (await lerTokenDaCategoria(page, "laranja")).fundo,
  );
}

/** Passo 9: a Análise da semana em Pontos: a tabela, o Total igual ao painel, as pizzas e as barras. */
async function passo9({ casca, produtividade, analise, esperarTabelaDaSemana }: Jornada): Promise<void> {
  await casca.gaveta.link("Análise").click();
  await casca.esperarCaminho("/analise/semana/2026/10/6");
  await expect(casca.cabecalho.titulo).toHaveText("4 – 10 de out. de 2026");
  await esperarTabelaDaSemana();
  // O Total é o painel da semana: 12 de 14 pontos, 85%.
  await expect(produtividade.indicador).toHaveText("85%");
  await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute("title", "12 de 14 pontos");
  // Saúde: Dormir 4 e o alongamento de segunda 2 concluídos, de 4 + 2 + 2
  // (o de terça) que contam; o de quinta, concluído, ainda não terminou.
  await expect(analise.celula("Saúde", "Cumprimento")).toHaveAttribute("title", "6 de 8 pontos");
  await expect(analise.coluna("Planejado")).toHaveAttribute(
    "title",
    "Todas as tarefas da semana, inclusive as futuras.",
  );

  await analise.pizza("Planejado").esperarMarcas("button", PLANEJADO_DA_SEMANA);
  // Concluído 12: Carreira 6 e Saúde 6, metade cada; FAR, sem nada
  // concluído, não tem fatia.
  await analise
    .pizza("Concluído")
    .esperarMarcas("button", ["Carreira: 6 pontos, 50%", "Saúde: 6 pontos, 50%"]);

  // O concluído por dia: segunda, Carreira 6 (Estudar) e Saúde 4 + 2
  // (Dormir e alongamento); o adiantado de quinta ainda não terminou.
  await expect(analise.barras.texto("Concluído por dia · 4–10 out.")).toBeVisible();
  await analise.barras.esperarMarcas("button", [
    "Carreira, seg 5: 6 pontos",
    "Saúde, seg 5: 6 pontos",
  ]);
  await expect(analise.barras.itensDaLegenda()).toHaveText(["Carreira", "Saúde"]);
}

/** Passo 10: o detalhe de Saúde, pela fatia, e a volta para todas. */
async function passo10({ analise }: Jornada): Promise<void> {
  await analise.pizza("Planejado").marca("Saúde: 16 pontos, 53%").click();

  // Planejado 16: a geral 2 (12,5 → 13%), Atividade física 10 (62,5 → 63%)
  // e Sono 4 (25%); as partes somam 101, por causa do arredondamento.
  await analise
    .pizza("Planejado")
    .esperarMarcas("img", [
      "Saúde (geral): 2 pontos, 13%",
      "Atividade física: 10 pontos, 63%",
      "Sono: 4 pontos, 25%",
    ]);
  // Concluído 6: Atividade física 2 (33,33 → 33%) e Sono 4 (66,67 → 67%).
  await analise
    .pizza("Concluído")
    .esperarMarcas("img", ["Atividade física: 2 pontos, 33%", "Sono: 4 pontos, 67%"]);
  await analise.barras.esperarMarcas("img", [
    "Atividade física, seg 5: 2 pontos",
    "Sono, seg 5: 4 pontos",
  ]);
  await expect(analise.linha("Saúde")).toHaveAttribute("aria-current", "true");
  // A tabela continua com os dois níveis.
  await expect(analise.nomesDasLinhas()).toHaveText(LINHAS_DA_SEMANA);

  await analise.todasAsCategorias.click();
  await analise.pizza("Planejado").esperarMarcas("button", PLANEJADO_DA_SEMANA);
  await expect(analise.linha("Saúde")).not.toHaveAttribute("aria-current");
}

/** Passo 11: a Análise da semana em Horas. */
async function passo11({ analise }: Jornada): Promise<void> {
  await analise.mostrar("Horas");

  // Em minutos: Estudar 150, Dormir 480, a aula 90, cada alongamento 30; o
  // almoço é de dia inteiro e fica fora. Contam só os que já terminaram.
  await analise.esperarValores("Carreira", ["4 h", "2 h 30", "2 h 30", "100%"]);
  await analise.esperarValores("Concursos", ["2 h 30", "2 h 30", "2 h 30", "100%"]);
  await analise.esperarValores("Inglês", ["1 h 30", "0 min", "0 min", "—"]);
  await analise.esperarValores("FAR", ["0 min", "0 min", "0 min", "—"]);
  // 510 de 540 min: 94,44% → 94%.
  await analise.esperarValores("Saúde", ["11 h", "9 h", "8 h 30", "94%"]);
  await analise.esperarValores("Saúde (geral)", ["30 min", "0 min", "0 min", "—"]);
  await analise.esperarValores("Atividade física", ["2 h 30", "1 h", "30 min", "50%"]);
  await analise.esperarValores("Sono", ["8 h", "8 h", "8 h", "100%"]);
  // 660 de 690 min: 95,65% → 95%.
  await analise.esperarValores("Total", ["15 h", "11 h 30", "11 h", "95%"]);
  await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute(
    "title",
    "11 h de 11 h 30",
  );
  await expect(analise.coluna("Planejado")).toHaveAttribute(
    "title",
    "Todas as tarefas da semana, inclusive as futuras. Só tarefas com duração (1 sem duração fora).",
  );

  // Planejado 900 min: Carreira 240 (26,67 → 27%), Saúde 660 (73,33 → 73%);
  // FAR tem 0 min e não tem fatia. Concluído 660: Carreira 150 (22,73 →
  // 23%), Saúde 510 (77,27 → 77%).
  await analise
    .pizza("Planejado")
    .esperarMarcas("button", ["Carreira: 4 h, 27%", "Saúde: 11 h, 73%"]);
  await analise
    .pizza("Concluído")
    .esperarMarcas("button", ["Carreira: 2 h 30, 23%", "Saúde: 8 h 30, 77%"]);
  await analise.barras.esperarMarcas("button", [
    "Carreira, seg 5: 2 h 30",
    "Saúde, seg 5: 8 h 30",
  ]);

  await analise.mostrar("Pontos");
}

/** Passo 12: o Mês e o Ano. */
async function passo12({ casca, analise }: Jornada): Promise<void> {
  // Outubro: o alongamento vai de 05 a 31/10, 27 vezes (26 em Atividade
  // física e a de quarta na geral): Saúde 4 + 27 × 2 = 58; total 11 + 3 +
  // 58 = 72. O que conta é o da semana, porque o resto ainda não terminou.
  await analise.escolherPeriodo("Mês");
  await casca.esperarCaminho("/analise/mes/2026/10/6");
  await expect(casca.cabecalho.titulo).toHaveText("outubro de 2026");
  await analise.esperarValores("Carreira", ["11", "6", "6", "100%"]);
  await analise.esperarValores("FAR", ["3", "0", "0", "—"]);
  await analise.esperarValores("Saúde", ["58", "8", "6", "75%"]);
  await analise.esperarValores("Total", ["72", "14", "12", "85%"]);
  await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute("title", "12 de 14 pontos");
  await analise.barras.esperarMarcas("button", [
    "Carreira, 4–10 out.: 6 pontos",
    "Saúde, 4–10 out.: 6 pontos",
  ]);

  // 2026: o alongamento vai até 31/12, 27 + 30 + 31 = 88 vezes: Saúde
  // 4 + 88 × 2 = 180; total 11 + 3 + 180 = 194.
  await analise.escolherPeriodo("Ano");
  await casca.esperarCaminho("/analise/ano/2026/10/6");
  await expect(casca.cabecalho.titulo).toHaveText("2026");
  await analise.esperarValores("Carreira", ["11", "6", "6", "100%"]);
  await analise.esperarValores("FAR", ["3", "0", "0", "—"]);
  await analise.esperarValores("Saúde", ["180", "8", "6", "75%"]);
  await analise.esperarValores("Total", ["194", "14", "12", "85%"]);
  await analise.barras.esperarMarcas("button", [
    "Carreira, out.: 6 pontos",
    "Saúde, out.: 6 pontos",
  ]);
}

/** Passo 13: arquivar FAR, com o almoço dentro: ela continua na agenda e na Análise, e sai do seletor. */
async function passo13({ page, casca, grade, criacao, categorias, analise, esperarCor, esperarNosDetalhes, esperarTabelaDaSemana }: Jornada): Promise<void> {
  await casca.gaveta.link("Categorias").click();
  await casca.esperarCaminho("/categorias");
  await categorias.acao("FAR", "Arquivar");
  await expect.poll(() => categorias.arvore()).toEqual(ATIVAS_SEM_FAR);
  // FAR e as duas subcategorias dela.
  await expect(categorias.botaoArquivadas).toHaveText("Arquivadas (3)");

  await casca.gaveta.link("Agenda").click();
  await casca.esperarCaminho("/semana/2026/10/6");
  const almoco = grade.tarefa(grade.diaInteiro(SAB_10), ALMOCO);
  await esperarCor(almoco, "laranja");
  await esperarNosDetalhes(almoco, ["FAR", "Peso 3"]);

  // O seletor da criação não oferece mais FAR nem as subcategorias dela.
  await grade.rolarAte("09:00");
  await grade.clicarNoHorario(DOM_04, minutos(10, 10));
  await criacao.categoria.abrir();
  await esperarNomes(criacao.categoria.opcoes, ATIVAS_SEM_FAR);
  await page.keyboard.press("Escape");
  await expect(criacao.categoria.lista).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(criacao.dialogo).toHaveCount(0);

  // Na Análise, FAR continua, com o nome dela e os mesmos números.
  await casca.gaveta.link("Análise").click();
  await casca.esperarCaminho("/analise/semana/2026/10/6");
  await esperarTabelaDaSemana();
  await expect(analise.pizza("Planejado").marca("FAR: 3 pontos, 10%")).toBeVisible();
}

/** Passo 14: sair e entrar de novo: tudo igual. */
async function passo14({ page, casca, grade, categorias, analise, esperarCor, esperarSemana, esperarTabelaDaSemana }: Jornada): Promise<void> {
  await casca.cabecalho.sair();
  await expect(page).toHaveURL((url) => url.pathname === "/login");

  await entrarComoJornada(page);
  await casca.esperarCaminho("/semana/2026/10/6");
  await esperarSemana();
  await esperarCor(grade.tarefa(grade.diaInteiro(SAB_10), ALMOCO), "laranja");
  await casca.gaveta.planejado.esperarMarcas("img", PLANEJADO_DA_SEMANA);

  await casca.gaveta.link("Categorias").click();
  await expect.poll(() => categorias.arvore()).toEqual(ATIVAS_SEM_FAR);
  await expect(categorias.botaoArquivadas).toHaveText("Arquivadas (3)");

  await casca.gaveta.link("Análise").click();
  await casca.esperarCaminho("/analise/semana/2026/10/6");
  await esperarTabelaDaSemana();
  await analise.mostrar("Horas");
  await analise.esperarValores("Total", ["15 h", "11 h 30", "11 h", "95%"]);
}

test.beforeEach(async () => {
  await restaurarMassa();
});

test.afterAll(async () => {
  await restaurarMassa();
});

test("a v2 de ponta a ponta: categorias, término, cores, a pizza da gaveta e a Análise", async ({
  page,
}) => {
  test.setTimeout(240_000);
  const jornada = new Jornada(page);

  await test.step("1. Categorias: uma subcategoria nova e uma cor trocada", () => passo1(jornada));
  await test.step("2. pela grade, três tarefas com términos diferentes, uma atravessando a meia-noite", () => passo2(jornada));
  await test.step("3. uma série diária com categoria, por \"Mais opções\"", () => passo3(jornada));
  await test.step("4. pela faixa, uma de dia inteiro em FAR", () => passo4(jornada));
  await test.step("5. concluir duas de segunda e uma de quinta, adiantada", () => passo5(jornada));
  await test.step("6. o relógio anda para terça; concluir pela parte da manhã", () => passo6(jornada));
  await test.step("7. a categoria de uma ocorrência muda com \"Esta tarefa\"", () => passo7(jornada));
  await test.step("8. a agenda colorida, os detalhes e a pizza da gaveta", () => passo8(jornada));
  await test.step("9. a Análise da semana em Pontos", () => passo9(jornada));
  await test.step("10. o detalhe de Saúde", () => passo10(jornada));
  await test.step("11. a Análise da semana em Horas", () => passo11(jornada));
  await test.step("12. o Mês e o Ano", () => passo12(jornada));
  await test.step("13. arquivar FAR com tarefa dentro", () => passo13(jornada));
  await test.step("14. sair e entrar de novo: tudo igual", () => passo14(jornada));
});
