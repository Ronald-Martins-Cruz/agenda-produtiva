import { expect, test, type Locator, type Page } from "@playwright/test";

import type { PontoDeArraste } from "./suporte/arrastar";
import { AvisoDesfazer } from "./suporte/AvisoDesfazer";
import type { CampoCategoria } from "./suporte/CampoCategoria";
import { Casca } from "./suporte/Casca";
import { CELULAR, caixaDe, semRolagemHorizontal } from "./suporte/celular";
import { DialogoPreferencias } from "./suporte/DialogoPreferencias";
import { GradeHorarios } from "./suporte/GradeHorarios";
import { restaurarMassa } from "./suporte/massa";
import { PaginaAnalise } from "./suporte/PaginaAnalise";
import { PaginaCategorias } from "./suporte/PaginaCategorias";
import { PaginaEdicao } from "./suporte/PaginaEdicao";
import { PaginaLogin } from "./suporte/PaginaLogin";
import { semRolagemHorizontalNoPainel } from "./suporte/painel";
import { PopoverCriacao } from "./suporte/PopoverCriacao";
import { PopoverDetalhes } from "./suporte/PopoverDetalhes";
import { Produtividade } from "./suporte/Produtividade";
import { fixarRelogio } from "./suporte/relogio";
import { segurarEArrastar } from "./suporte/toque";

// A jornada da v3 (fase 45): a mesma semana de 04 a 10/10/2026, agora no
// celular (o Pixel 7 emulado, 412 × 839, com toque), de quem começa a usar a
// agenda com as categorias prontas. O usuário da jornada
// (`api/sql/teste/006-usuario-jornada.sql`) não tem tarefa nenhuma e tem a
// lista inicial (Carreira azul, FAR rosa, Saúde verde). O relógio começa na
// segunda, 05/10, às 08:00, e anda para terça, 06/10, às 08:00. Quase tudo é
// pelo toque (`tap`), e o arraste é o toque longo do dedo do CDP.
//
// Em Categorias, a jornada cria a subcategoria "Inglês" em Carreira. As
// tarefas:
// - "Estudar para a prova": Carreira › Concursos, seg 05/10, 14:00 – 16:30
//   (2 h 30), peso 6, pelo toque na grade do Dia; concluída pela folha dos
//   detalhes, na segunda;
// - "Dormir": Saúde › Sono, seg 05/10, 23:00 – 07:00 (8 h, atravessa a
//   meia-noite), peso 4, pela grade do Dia; concluída pelo ícone e desfeita
//   pelo aviso na segunda, e concluída na terça, pela folha da parte da manhã;
// - "Alongamento": Saúde › Atividade física, diariamente desde seg 05/10,
//   06:00 – 06:30 (30 min), peso 2, pela grade do Dia e "Mais opções";
//   concluída a de segunda, pelo ícone do Dia; a de quinta (futura) marcada
//   "Não fiz" pela folha, na Semana;
// - "Aula de inglês": Carreira › Inglês, ter 06/10, 19:00 – 20:30 (1 h 30),
//   peso 5, pela grade do Dia de terça; arrastada pelo toque longo para
//   20:00 – 21:30, na terça; pendente;
// - "Almoço com a família": FAR, qua 07/10, dia inteiro, peso 3, pela faixa
//   do Dia de quarta; pendente.
//
// O concluído e o que conta são só o que já terminou, em qualquer estado
// (design §4.1): a com hora no término (o Dormir, às 07:00 de terça), a de
// dia inteiro no fim do dia dela. Com hoje = terça, às 08:00, na semana (as
// contas estão nos passos):
//
// | Linha            | Pontos: planejado, concluído, conta | Horas: planejado, concluído, conta |
// |------------------|-------------------------------------|------------------------------------|
// | Carreira         | 11, 6, 6 → 100%                     | 4 h, 2 h 30, 2 h 30 → 100%         |
// |   Concursos      | 6, 6, 6 → 100%                      | 2 h 30, 2 h 30, 2 h 30 → 100%      |
// |   Inglês         | 5, 0, 0 → —                         | 1 h 30, 0, 0 → —                   |
// | FAR (e a geral)  | 3, 0, 0 → —                         | 0, 0, 0 → —                        |
// | Saúde            | 16, 6, 8 → 75%                      | 11 h, 8 h 30, 9 h → 94%            |
// |   Ativ. física   | 12, 2, 4 → 50%                      | 3 h, 30 min, 1 h → 50%             |
// |   Sono           | 4, 4, 4 → 100%                      | 8 h, 8 h, 8 h → 100%               |
// | Total            | 30, 12, 14 → 85% (o painel)         | 15 h, 11 h, 11 h 30 → 95%          |
//
// Saúde, em pontos: o Dormir 4 e os seis alongamentos de seg a sáb, 6 × 2 =
// 12, planejados; concluídos o Dormir e o alongamento de segunda (4 + 2);
// contam o Dormir e os alongamentos de segunda e de terça (hoje, já
// passadas as 06:30), 4 + 2 + 2 = 8; o de quinta, "Não fiz", só conta quando
// terminar. Em horas, o Dormir 480 min e cada alongamento 30: planejado
// 480 + 180 = 660 (11 h), concluído 480 + 30 = 510 (8 h 30), contam 480 +
// 2 × 30 = 540 (9 h), 94,44% → 94%. A aula (Inglês) só termina à noite. O
// almoço é de dia inteiro: entra nos pontos e fica fora das horas.
test.use(CELULAR);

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

const ESTUDAR = "Estudar para a prova";
const DORMIR = "Dormir";
const ALONGAMENTO = "Alongamento";
const INGLES = "Aula de inglês";
const ALMOCO = "Almoço com a família";

const CONCURSOS = "Carreira › Concursos";
const CARREIRA_INGLES = "Carreira › Inglês";
const SONO = "Saúde › Sono";
const ATIVIDADE_FISICA = "Saúde › Atividade física";

/** A árvore das ativas, com o Inglês criado no passo 2. */
const ARVORE_COM_INGLES = [
  "Carreira",
  "Carreira › Concursos",
  "Carreira › Faculdade",
  CARREIRA_INGLES,
  "Carreira › Trabalho",
  "FAR",
  "FAR › Aparência",
  "FAR › Habilidades sociais",
  "Saúde",
  "Saúde › Alimentação",
  ATIVIDADE_FISICA,
  SONO,
  "Saúde › Tratamento da dor",
];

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
  "Atividade física",
  "Sono",
  "Total",
];

/** Minuto do dia de uma hora: `minutos(14, 10)` = 850. */
function minutos(hora: number, minuto = 0): number {
  return hora * 60 + minuto;
}

/**
 * Onde o dedo pega um bloco do Dia para o toque longo: 4 px abaixo do topo,
 * sobre o título, longe da área de toque do ícone (handoff 44).
 */
function pegaNoTitulo(tarefa: Locator): PontoDeArraste {
  return { locator: tarefa, posicao: { x: 60, y: 4 } };
}

/** O tamanho da janela do celular. */
function janela(page: Page): { width: number; height: number } {
  const tamanho = page.viewportSize();
  if (tamanho === null) {
    throw new Error("a página não tem janela");
  }
  return tamanho;
}

/** Espera o elemento terminar de entrar (as folhas sobem animadas). */
async function esperarAnimacoes(alvo: Locator): Promise<void> {
  await alvo.evaluate((elemento) =>
    Promise.all(elemento.getAnimations().map((animacao) => animacao.finished)).then(
      () => undefined,
    ),
  );
}

/**
 * Os page objects e as conferências que os passos usam. Os métodos são
 * propriedades de seta, para cada passo poder desestruturá-los.
 */
class Jornada {
  readonly login: PaginaLogin;
  readonly casca: Casca;
  readonly grade: GradeHorarios;
  readonly criacao: PopoverCriacao;
  readonly detalhes: PopoverDetalhes;
  readonly edicao: PaginaEdicao;
  readonly aviso: AvisoDesfazer;
  readonly produtividade: Produtividade;
  readonly categorias: PaginaCategorias;
  readonly analise: PaginaAnalise;

  constructor(readonly page: Page) {
    this.login = new PaginaLogin(page);
    this.casca = new Casca(page);
    this.grade = new GradeHorarios(page);
    this.criacao = new PopoverCriacao(page);
    this.detalhes = new PopoverDetalhes(page);
    this.edicao = new PaginaEdicao(page);
    this.aviso = new AvisoDesfazer(page);
    this.produtividade = new Produtividade(page);
    this.categorias = new PaginaCategorias(page);
    this.analise = new PaginaAnalise(page);
  }

  /** As tarefas com o título na coluna de horários do dia. */
  readonly naColuna = (dia: string, titulo: string): Locator =>
    this.grade.tarefa(this.grade.coluna(dia), titulo);

  /** O % do dia no canto do cabeçalho da coluna (só antes de hoje). */
  readonly doDia = (dia: string): Locator =>
    this.produtividade.doDia(this.casca.areaPrincipal.coluna(dia));

  /** A carga planejada no canto do cabeçalho da coluna (de hoje em diante). */
  readonly planejado = (dia: string): Locator =>
    this.produtividade.planejadoDoDia(this.casca.areaPrincipal.coluna(dia));

  /** O indicador do cabeçalho: o percentual e, no `title`, "N de M pontos". */
  readonly esperarIndicador = async (percentual: string, dica: string): Promise<void> => {
    await expect(this.produtividade.indicador).toHaveText(percentual);
    await expect(this.produtividade.indicador).toHaveAttribute("title", dica);
  };

  /** Nada rola na horizontal: nem o documento nem nada dentro do painel. */
  readonly semNadaRolando = async (): Promise<void> => {
    await semRolagemHorizontal(this.page);
    await semRolagemHorizontalNoPainel(this.page);
  };

  /** Abre a gaveta (a folha pela esquerda) pelo ≡ e toca no link de uma tela. */
  readonly irPelaGaveta = async (tela: "Agenda" | "Análise" | "Categorias"): Promise<void> => {
    await this.casca.cabecalho.menuPrincipal.tap();
    await expect(this.casca.gaveta.folha).toBeVisible();
    await this.casca.gaveta.link(tela).tap();
    await expect(this.casca.gaveta.folha).toHaveCount(0);
  };

  /** Toca num gatilho de menu (o seletor do cabeçalho, o avatar) e num item dele. */
  readonly tocarNoMenu = async (gatilho: Locator, item: Locator): Promise<void> => {
    await gatilho.tap();
    await item.tap();
    await expect(this.page.getByRole("menu")).toHaveCount(0);
  };

  /** O seletor Dia / Semana do cabeçalho, pelo toque. */
  readonly escolherVisao = async (nome: "Dia" | "Semana"): Promise<void> => {
    await this.tocarNoMenu(
      this.casca.cabecalho.seletorVisao,
      this.page.getByRole("menuitemradio", { name: nome }),
    );
  };

  /** O campo de categoria pelo toque: abre, filtra por um trecho e toca na opção. */
  readonly escolherCategoria = async (
    campo: CampoCategoria,
    trecho: string,
    caminho: string,
  ): Promise<void> => {
    await campo.campo.tap();
    await campo.filtro.fill(trecho);
    await campo.opcao(caminho).tap();
    await expect(campo.lista).toHaveCount(0);
    await expect(campo.campo).toHaveText(caminho);
  };

  /**
   * A janela é uma folha pela base: aberta, encostada na base da tela e de
   * uma borda à outra.
   */
  readonly esperarFolhaNaBase = async (folha: Locator): Promise<void> => {
    await expect(folha).toHaveAttribute("data-state", "open");
    await esperarAnimacoes(folha);
    const caixa = await caixaDe(folha);
    const { width, height } = janela(this.page);
    expect(caixa.x, "a folha começa na borda esquerda").toBeCloseTo(0, 0);
    expect(caixa.width, "a folha vai de lado a lado").toBeCloseTo(width, 0);
    expect(caixa.y + caixa.height, "a folha encosta na base").toBeCloseTo(height, 0);
  };

  /** O aviso de desfazer fica na base da tela, de lado a lado (16 px das bordas). */
  readonly esperarAvisoNaBase = async (texto: string): Promise<void> => {
    await expect(this.aviso.aviso).toContainText(texto);
    const caixa = await caixaDe(this.aviso.aviso);
    const { width, height } = janela(this.page);
    expect(caixa.x, "a margem da esquerda").toBeLessThanOrEqual(16);
    expect(width - (caixa.x + caixa.width), "a margem da direita").toBeLessThanOrEqual(16);
    expect(height - (caixa.y + caixa.height), "a margem da base").toBeLessThanOrEqual(16);
  };

  /** As tarefas de um lugar da grade, pelo nome inteiro, em qualquer ordem. */
  readonly esperarTarefas = async (onde: Locator, nomes: string[]): Promise<void> => {
    await expect(this.grade.tarefasEm(onde)).toHaveCount(nomes.length);
    for (const nome of nomes) {
      await expect(this.grade.tarefaChamada(onde, nome)).toHaveCount(1);
    }
  };

  /** Preenche e salva a folha da criação aberta. */
  readonly preencherESalvar = async (tarefa: {
    titulo: string;
    termino?: string;
    peso: string;
    trecho: string;
    categoria: string;
  }): Promise<void> => {
    const { criacao } = this;
    if (tarefa.termino !== undefined) {
      await criacao.termino.fill(tarefa.termino);
    }
    await criacao.titulo.fill(tarefa.titulo);
    await criacao.peso.fill(tarefa.peso);
    await this.escolherCategoria(criacao.categoria, tarefa.trecho, tarefa.categoria);
    await criacao.salvar.tap();
    await expect(criacao.dialogo).toHaveCount(0);
  };
}

async function entrarComoJornada({ login, casca }: Jornada): Promise<void> {
  await login.entrar(USUARIO_JORNADA.email, USUARIO_JORNADA.senha);
  await casca.esperar();
}

/** Passo 1: o login, a semana de hoje no compacto e o Dia pelo número. */
async function passo1(jornada: Jornada): Promise<void> {
  const { page, login, casca, esperarIndicador, semNadaRolando } = jornada;
  await fixarRelogio(page, SEGUNDA_8H);
  await page.goto("/");
  await expect(login.botaoEntrar).toBeVisible();
  await semRolagemHorizontal(page);
  await entrarComoJornada(jornada);

  // A raiz abre a Semana (nada escolhido nas Preferências), no compacto: o
  // título curto, a gaveta fechada (fora do DOM) e os sete dias.
  await casca.esperarCaminho("/semana/2026/10/5");
  await expect(casca.cabecalho.titulo).toHaveText("out. de 2026");
  await expect(casca.cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "false");
  await expect(casca.gaveta.regiao).toHaveCount(0);
  await expect(casca.areaPrincipal.colunas).toHaveCount(7);
  await expect(casca.areaPrincipal.colunaDeHoje).toHaveAccessibleName(SEG_05);
  await esperarIndicador("—", "Nenhuma tarefa conta neste período");
  await semNadaRolando();

  await casca.areaPrincipal.numeroDoDia(SEG_05).tap();
  await casca.esperarCaminho("/dia/2026/10/5");
  await expect(casca.cabecalho.titulo).toHaveText("5 de out. de 2026");
  await expect(casca.areaPrincipal.colunas).toHaveCount(1);
  await semNadaRolando();
}

/** Passo 2: pela gaveta, Categorias: a subcategoria "Inglês" em Carreira; a volta ao Dia. */
async function passo2({ casca, categorias, irPelaGaveta, semNadaRolando }: Jornada): Promise<void> {
  await irPelaGaveta("Categorias");
  await casca.esperarCaminho("/categorias");
  await expect(casca.cabecalho.titulo).toHaveText("Categorias");
  const { dialogo } = categorias;
  await categorias.novaSubcategoria("Carreira").tap();
  await expect(dialogo.titulo).toHaveText("Nova subcategoria em Carreira");
  await dialogo.nome.fill("Inglês");
  await dialogo.salvar.tap();
  await dialogo.esperarFechar();
  await expect.poll(() => categorias.arvore()).toEqual(ARVORE_COM_INGLES);
  await semNadaRolando();

  // "Agenda" volta à última visão e data abertas: o Dia de segunda.
  await irPelaGaveta("Agenda");
  await casca.esperarCaminho("/dia/2026/10/5");
}

/** Passo 3: pelo toque na grade do Dia, duas tarefas, uma atravessando a meia-noite. */
async function passo3(jornada: Jornada): Promise<void> {
  const { grade, criacao, naColuna, esperarIndicador, esperarFolhaNaBase, preencherESalvar } =
    jornada;
  // Segunda, 14:10: o toque cria de 14:00 a 15:00, na folha pela base; o
  // término vai a 16:30.
  await grade.tocarNoHorario(SEG_05, minutos(14, 10));
  await esperarFolhaNaBase(criacao.dialogo);
  await expect(criacao.inicio).toHaveValue("14:00");
  await expect(criacao.termino).toHaveValue("15:00");
  await semRolagemHorizontal(jornada.page);
  await preencherESalvar({
    titulo: ESTUDAR,
    termino: "16:30",
    peso: "6",
    trecho: "conc",
    categoria: CONCURSOS,
  });
  const estudar = naColuna(SEG_05, ESTUDAR);
  await expect(estudar).toHaveAccessibleName(`${ESTUDAR}, 14:00`);
  expect(await grade.linhasDoTexto(estudar)).toEqual([ESTUDAR, "14:00 – 16:30"]);
  expect(await grade.minutosDaAltura(estudar, SEG_05)).toBeCloseTo(150, 0);
  // De hoje, mas só termina às 16:30: ainda não conta (são 08:00).
  await esperarIndicador("—", "Nenhuma tarefa conta neste período");

  // Segunda, 23:10, até 07:00 do dia seguinte.
  await grade.rolarAte("20:00");
  await grade.tocarNoHorario(SEG_05, minutos(23, 10));
  await esperarFolhaNaBase(criacao.dialogo);
  await expect(criacao.inicio).toHaveValue("23:00");
  await criacao.termino.fill("07:00");
  await expect(criacao.diaSeguinte).toBeVisible();
  await preencherESalvar({ titulo: DORMIR, peso: "4", trecho: "sono", categoria: SONO });
  // No Dia de segunda, só a noite (60 min); a manhã fica na terça.
  await expect(naColuna(SEG_05, DORMIR)).toHaveAccessibleName(`${DORMIR}, 23:00`);
  expect(await grade.minutosDaAltura(naColuna(SEG_05, DORMIR), SEG_05)).toBeCloseTo(60, 0);
  // Conta inteira na segunda, o dia do início, quando terminar (07:00 de
  // terça).
  await esperarIndicador("—", "Nenhuma tarefa conta neste período");
}

/** Passo 4: uma série diária pela folha e "Mais opções", na página de edição. */
async function passo4(jornada: Jornada): Promise<void> {
  const { casca, grade, criacao, edicao, naColuna, planejado } = jornada;
  await grade.rolarAte("05:00");
  await grade.tocarNoHorario(SEG_05, minutos(6, 10));
  await jornada.esperarFolhaNaBase(criacao.dialogo);
  await expect(criacao.inicio).toHaveValue("06:00");
  await criacao.termino.fill("06:30");
  await criacao.titulo.fill(ALONGAMENTO);
  await criacao.peso.fill("2");
  await jornada.escolherCategoria(criacao.categoria, "ativ", ATIVIDADE_FISICA);
  await criacao.maisOpcoes.tap();

  // A página completa traz o que foi digitado, o término e a categoria incluídos.
  await expect(edicao.pagina).toHaveAccessibleName("Nova tarefa");
  await expect(edicao.titulo).toHaveValue(ALONGAMENTO);
  await expect(edicao.data).toHaveValue("2026-10-05");
  await expect(edicao.inicio).toHaveValue("06:00");
  await expect(edicao.termino).toHaveValue("06:30");
  await expect(edicao.categoria.campo).toHaveText(ATIVIDADE_FISICA);
  await expect(edicao.peso).toHaveValue("2");
  await edicao.escolherRepeticao("Diariamente");
  await jornada.semNadaRolando();
  await edicao.salvar.tap();

  // De volta ao Dia de onde veio. Só a de segunda (06:00 – 06:30) já
  // terminou e conta: 0 de 2. A segunda é hoje e mostra a carga: 6 + 4 + 2
  // pontos, 2 h 30 + 8 h (o Dormir inteiro, no dia do início) + 30 min.
  await casca.esperarCaminho("/dia/2026/10/5");
  await expect(naColuna(SEG_05, ALONGAMENTO)).toHaveAccessibleName(`${ALONGAMENTO}, 06:00`);
  await jornada.esperarIndicador("0%", "0 de 2 pontos");
  await expect(planejado(SEG_05)).toHaveAccessibleName("Planejado do dia: 12 pts · 11 h");
}

/** Passo 5: em outros dias, pelo ‹ ›: uma pela grade (terça) e uma pela faixa (quarta). */
async function passo5(jornada: Jornada): Promise<void> {
  const { casca, grade, criacao, naColuna, planejado, esperarIndicador, esperarTarefas } =
    jornada;
  await casca.cabecalho.proximo.tap();
  await casca.esperarCaminho("/dia/2026/10/6");
  // Terça, 19:10, até 20:30, na subcategoria criada no passo 2.
  await grade.rolarAte("17:00");
  await grade.tocarNoHorario(TER_06, minutos(19, 10));
  await jornada.esperarFolhaNaBase(criacao.dialogo);
  await expect(criacao.inicio).toHaveValue("19:00");
  await jornada.preencherESalvar({
    titulo: INGLES,
    termino: "20:30",
    peso: "5",
    trecho: "ingl",
    categoria: CARREIRA_INGLES,
  });
  // Na terça, a manhã do Dormir (00:00 – 07:00, da véspera), o alongamento
  // da série e a aula. Futuras e pendentes, nada conta; a carga é a aula (5,
  // 1 h 30) e o alongamento (2, 30 min), sem a manhã do Dormir.
  await esperarTarefas(grade.coluna(TER_06), [
    `${DORMIR}, 23:00`,
    `${ALONGAMENTO}, 06:00`,
    `${INGLES}, 19:00`,
  ]);
  expect(await grade.minutosDaAltura(naColuna(TER_06, DORMIR), TER_06)).toBeCloseTo(
    minutos(7),
    0,
  );
  await esperarIndicador("—", "Nenhuma tarefa conta neste período");
  await expect(planejado(TER_06)).toHaveAccessibleName("Planejado do dia: 7 pts · 2 h");

  // Quarta, pela faixa "dia inteiro", em FAR (direto na categoria).
  await casca.cabecalho.proximo.tap();
  await casca.esperarCaminho("/dia/2026/10/7");
  await grade.tocarNaFaixa(QUA_07);
  await jornada.esperarFolhaNaBase(criacao.dialogo);
  await expect(criacao.data).toHaveValue("2026-10-07");
  await expect(criacao.diaInteiro).toBeChecked();
  await jornada.preencherESalvar({ titulo: ALMOCO, peso: "3", trecho: "far", categoria: "FAR" });
  await esperarTarefas(grade.diaInteiro(QUA_07), [ALMOCO]);
  await expect(planejado(QUA_07)).toHaveAccessibleName("Planejado do dia: 5 pts · 30 min");
  await jornada.semNadaRolando();

  await casca.cabecalho.hoje.tap();
  await casca.esperarCaminho("/dia/2026/10/5");
}

/** Passo 6: concluir pelo ícone do Dia e pela folha dos detalhes; desfazer pelo aviso na base. */
async function passo6(jornada: Jornada): Promise<void> {
  const { grade, detalhes, aviso, naColuna, esperarIndicador, esperarAvisoNaBase } = jornada;
  // O ícone do alongamento de segunda, sem abrir os detalhes.
  await grade.rolarAte("05:00");
  const alongamento = naColuna(SEG_05, ALONGAMENTO);
  await grade.alternador(alongamento).tap();
  await expect(alongamento).toHaveAccessibleName(`${ALONGAMENTO}, 06:00, concluída`);
  await expect(detalhes.dialogo).toHaveCount(0);
  await esperarAvisoNaBase("Tarefa concluída");
  // Já terminado (06:30): 2 de 2.
  await esperarIndicador("100%", "2 de 2 pontos");

  // O estudo, pela folha dos detalhes.
  const estudar = naColuna(SEG_05, ESTUDAR);
  await estudar.tap();
  await jornada.esperarFolhaNaBase(detalhes.dialogo);
  await expect(detalhes.titulo).toHaveText(ESTUDAR);
  await expect(detalhes.texto("segunda-feira, 5 de outubro · 14:00 – 16:30")).toBeVisible();
  await expect(detalhes.texto(CONCURSOS)).toBeVisible();
  await expect(detalhes.texto("Peso 6")).toBeVisible();
  await semRolagemHorizontal(jornada.page);
  await detalhes.concluir.tap();
  await expect(detalhes.dialogo).toHaveCount(0);
  await expect(estudar).toHaveAccessibleName(`${ESTUDAR}, 14:00, concluída`);
  // Concluído antes de terminar (16:30), o estudo ainda não conta: 2 de 2.
  await esperarIndicador("100%", "2 de 2 pontos");

  // O Dormir pelo ícone, por engano; "Desfazer", no aviso da base, o
  // devolve. Ele só termina às 07:00 de terça: a conta não muda.
  await grade.rolarAte("20:00");
  const dormir = naColuna(SEG_05, DORMIR);
  await grade.alternador(dormir).tap();
  await expect(dormir).toHaveAccessibleName(`${DORMIR}, 23:00, concluída`);
  await esperarIndicador("100%", "2 de 2 pontos");
  await esperarAvisoNaBase("Tarefa concluída");
  await aviso.desfazer.tap();
  await expect(aviso.aviso).toHaveCount(0);
  await expect(dormir).toHaveAccessibleName(`${DORMIR}, 23:00`);
  await esperarIndicador("100%", "2 de 2 pontos");
}

/** Passo 7: o relógio anda para terça; concluir o Dormir pela folha da parte da manhã. */
async function passo7(jornada: Jornada): Promise<void> {
  const { page, casca, grade, detalhes, naColuna, doDia, planejado, esperarIndicador } = jornada;
  await page.clock.pauseAt(TERCA_8H);
  await page.reload();
  await casca.esperar();
  // A segunda passou, e tudo dela terminou (o Dormir, às 07:00): o canto do
  // Dia mostra o % dela, 8 de 12.
  await expect(doDia(SEG_05)).toHaveText("66%");
  await expect(planejado(SEG_05)).toHaveCount(0);
  await esperarIndicador("66%", "8 de 12 pontos");

  await casca.cabecalho.hoje.tap();
  await casca.esperarCaminho("/dia/2026/10/6");
  await expect(casca.cabecalho.titulo).toHaveText("6 de out. de 2026");
  // O alongamento de terça (2, até 06:30) já terminou e conta; a aula (5,
  // das 19:00) ainda não: 0 de 2. A terça é hoje e mostra a carga inteira,
  // no Dia compacto: 7 pts · 2 h.
  await esperarIndicador("0%", "0 de 2 pontos");
  await expect(planejado(TER_06)).toHaveAccessibleName("Planejado do dia: 7 pts · 2 h");
  await expect(jornada.produtividade.parteDoPlanejado(planejado(TER_06), "2 h")).toBeVisible();

  // A manhã abre a mesma tarefa, com a data do início.
  await grade.rolarAte("01:00");
  const manha = naColuna(TER_06, DORMIR);
  await manha.tap();
  await jornada.esperarFolhaNaBase(detalhes.dialogo);
  await expect(
    detalhes.texto("segunda-feira, 5 de outubro · 23:00 – 07:00 (dia seguinte)"),
  ).toBeVisible();
  await expect(detalhes.texto(SONO)).toBeVisible();
  await detalhes.concluir.tap();
  await expect(detalhes.dialogo).toHaveCount(0);
  await expect(manha).toHaveAccessibleName(`${DORMIR}, 23:00, concluída`);
  // Conta na segunda; a terça não muda.
  await esperarIndicador("0%", "0 de 2 pontos");
}

/** Passo 8: arrastar a aula com o toque longo para outra hora. */
async function passo8(jornada: Jornada): Promise<void> {
  const { page, grade, detalhes, naColuna, esperarIndicador } = jornada;
  await grade.rolarAte("17:00");
  const aula = naColuna(TER_06, INGLES);
  await segurarEArrastar(page, pegaNoTitulo(aula), await grade.noHorario(TER_06, minutos(20)), {
    antesDeSoltar: async () => {
      await expect(grade.fantasmaDoArraste).toHaveAccessibleName(`Movendo: ${INGLES}, 20:00`);
    },
  });
  await expect(grade.fantasmaDoArraste).toHaveCount(0);
  await expect(detalhes.dialogo).toHaveCount(0);
  // Mover mantém a duração: 20:00 – 21:30.
  await expect(aula).toHaveAccessibleName(`${INGLES}, 20:00`);
  expect(await grade.linhasDoTexto(aula)).toEqual([INGLES, "20:00 – 21:30"]);
  expect(await grade.minutoDoTopo(aula, TER_06)).toBeCloseTo(minutos(20), 0);
  await jornada.esperarAvisoNaBase("Tarefa movida");
  await esperarIndicador("0%", "0 de 2 pontos");
  await jornada.semNadaRolando();
}

/** Passo 9: na Semana compacta, um "Não fiz" pela folha; os pontos dos dias que vêm e o % do que passou. */
async function passo9(jornada: Jornada): Promise<void> {
  const { casca, grade, detalhes, naColuna, doDia, planejado, esperarIndicador, esperarTarefas } =
    jornada;
  await jornada.escolherVisao("Semana");
  await casca.esperarCaminho("/semana/2026/10/6");
  await expect(casca.cabecalho.titulo).toHaveText("out. de 2026");
  // Antes do "Não fiz": a segunda inteira (12 de 12) e o alongamento de
  // terça (0 de 2; a aula ainda não terminou). 12 ÷ 14 = 85,71% → 85%.
  await esperarIndicador("85%", "12 de 14 pontos");

  // O alongamento de quinta, futuro, pelo toque no bloco estreito e "Não fiz".
  await grade.rolarAte("05:00");
  const quinta = naColuna(QUI_08, ALONGAMENTO);
  await quinta.tap();
  await jornada.esperarFolhaNaBase(detalhes.dialogo);
  await expect(detalhes.texto("quinta-feira, 8 de outubro · 06:00 – 06:30")).toBeVisible();
  await detalhes.naoFiz.tap();
  await expect(detalhes.dialogo).toHaveCount(0);
  await expect(quinta).toHaveAccessibleName(`${ALONGAMENTO}, 06:00, não feita`);
  await jornada.esperarAvisoNaBase("Tarefa marcada como não feita");
  // A futura "Não fiz" só conta quando terminar (06:30 de quinta): a conta
  // não muda.
  await esperarIndicador("85%", "12 de 14 pontos");

  await esperarTarefas(grade.coluna(DOM_04), []);
  await esperarTarefas(grade.coluna(SEG_05), [
    `${ALONGAMENTO}, 06:00, concluída`,
    `${ESTUDAR}, 14:00, concluída`,
    `${DORMIR}, 23:00, concluída`,
  ]);
  await esperarTarefas(grade.coluna(TER_06), [
    `${DORMIR}, 23:00, concluída`,
    `${ALONGAMENTO}, 06:00`,
    `${INGLES}, 20:00`,
  ]);
  await esperarTarefas(grade.coluna(QUA_07), [`${ALONGAMENTO}, 06:00`]);
  await esperarTarefas(grade.diaInteiro(QUA_07), [ALMOCO]);
  await esperarTarefas(grade.coluna(QUI_08), [`${ALONGAMENTO}, 06:00, não feita`]);
  for (const dia of [SEX_09, SAB_10]) {
    await esperarTarefas(grade.coluna(dia), [`${ALONGAMENTO}, 06:00`]);
  }
  // Na Semana compacta, os blocos não têm o ícone.
  await expect(grade.alternador(naColuna(SEX_09, ALONGAMENTO))).toHaveCount(0);

  // O canto: o % no dia que passou (a segunda, 12 de 12) e, de hoje em
  // diante, só os pontos da carga; o domingo, sem tarefa, sem nada.
  await expect(doDia(DOM_04)).toHaveCount(0);
  await expect(planejado(DOM_04)).toHaveCount(0);
  await expect(doDia(SEG_05)).toHaveText("100%");
  await expect(planejado(TER_06)).toHaveText("7 pts");
  await expect(planejado(TER_06)).toHaveAccessibleName("Planejado do dia: 7 pts · 2 h");
  await expect(planejado(QUA_07)).toHaveText("5 pts");
  await expect(planejado(QUA_07)).toHaveAccessibleName("Planejado do dia: 5 pts · 30 min");
  for (const dia of [QUI_08, SEX_09, SAB_10]) {
    await expect(planejado(dia)).toHaveText("2 pts");
    await expect(doDia(dia)).toHaveCount(0);
  }
  await jornada.semNadaRolando();
}

/** Passo 10: a gaveta da Agenda, na folha: o painel Produtividade e a pizza do planejado. */
async function passo10({ casca, produtividade }: Jornada): Promise<void> {
  await casca.cabecalho.menuPrincipal.tap();
  await expect(casca.gaveta.folha).toBeVisible();
  await expect(casca.cabecalho.menuPrincipal).toHaveAttribute("aria-expanded", "true");
  await expect(produtividade.percentualDoPainel).toHaveText("85%");
  await expect(produtividade.pontosDoPainel).toHaveText("12 de 14 pontos");
  const pizza = casca.gaveta.planejado;
  await pizza.esperarMarcas("img", PLANEJADO_DA_SEMANA);
  await expect(pizza.texto("Planejado · 4–10 out.")).toBeVisible();
  await expect(pizza.itensDaLegenda()).toHaveText(["Carreira11", "FAR3", "Saúde16"]);
}

/** Passo 11: a Análise da semana em Pontos e em Horas; o Total é o painel. */
async function passo11(jornada: Jornada): Promise<void> {
  const { casca, produtividade, analise } = jornada;
  // A gaveta está aberta (passo 10): "Análise" abre a semana exibida.
  await casca.gaveta.link("Análise").tap();
  await expect(casca.gaveta.folha).toHaveCount(0);
  await casca.esperarCaminho("/analise/semana/2026/10/6");
  await expect(casca.cabecalho.titulo).toHaveText("4 – 10 de out. de 2026");
  // No compacto, as colunas só com o nome: o período está no título.
  await expect(analise.coluna("Planejado")).toHaveAccessibleName("Planejado");
  await expect(analise.nomesDasLinhas()).toHaveText(LINHAS_DA_SEMANA);
  await analise.esperarValores("Carreira", ["11", "6", "6", "100%"]);
  await analise.esperarValores("Concursos", ["6", "6", "6", "100%"]);
  await analise.esperarValores("Inglês", ["5", "0", "0", "—"]);
  await analise.esperarValores("FAR", ["3", "0", "0", "—"]);
  await analise.esperarValores("FAR (geral)", ["3", "0", "0", "—"]);
  await analise.esperarValores("Saúde", ["16", "8", "6", "75%"]);
  await analise.esperarValores("Atividade física", ["12", "4", "2", "50%"]);
  await analise.esperarValores("Sono", ["4", "4", "4", "100%"]);
  await analise.esperarValores("Total", ["30", "14", "12", "85%"]);
  // O Total é o painel da semana: 12 de 14 pontos, 85%.
  await expect(produtividade.indicador).toHaveText("85%");
  await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute("title", "12 de 14 pontos");
  await analise.pizza("Planejado").esperarMarcas("button", PLANEJADO_DA_SEMANA);
  // Concluído 12: Carreira 6 e Saúde 6, metade cada; FAR não tem fatia.
  await analise
    .pizza("Concluído")
    .esperarMarcas("button", ["Carreira: 6 pontos, 50%", "Saúde: 6 pontos, 50%"]);
  await analise.barras.esperarMarcas("button", [
    "Carreira, seg 5: 6 pontos",
    "Saúde, seg 5: 6 pontos",
  ]);
  await jornada.semNadaRolando();

  // Em Horas (minutos): o estudo 150, o Dormir 480, a aula 90 e cada
  // alongamento 30; o almoço fica fora. Contam os que já terminaram: 660 de
  // 690 min, 95,65% → 95%.
  await analise.unidade("Horas").tap();
  await expect(analise.unidade("Horas")).toHaveAttribute("aria-checked", "true");
  await analise.esperarValores("Carreira", ["4 h", "2 h 30", "2 h 30", "100%"]);
  await analise.esperarValores("Inglês", ["1 h 30", "0 min", "0 min", "—"]);
  await analise.esperarValores("FAR", ["0 min", "0 min", "0 min", "—"]);
  await analise.esperarValores("Saúde", ["11 h", "9 h", "8 h 30", "94%"]);
  await analise.esperarValores("Atividade física", ["3 h", "1 h", "30 min", "50%"]);
  await analise.esperarValores("Sono", ["8 h", "8 h", "8 h", "100%"]);
  await analise.esperarValores("Total", ["15 h", "11 h 30", "11 h", "95%"]);
  await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute("title", "11 h de 11 h 30");
  // Planejado 900: Carreira 240 (26,67 → 27%), Saúde 660 (73,33 → 73%).
  // Concluído 660: Carreira 150 (22,73 → 23%), Saúde 510 (77,27 → 77%).
  await analise
    .pizza("Planejado")
    .esperarMarcas("button", ["Carreira: 4 h, 27%", "Saúde: 11 h, 73%"]);
  await analise
    .pizza("Concluído")
    .esperarMarcas("button", ["Carreira: 2 h 30, 23%", "Saúde: 8 h 30, 77%"]);
  await jornada.semNadaRolando();
  await analise.unidade("Pontos").tap();
  await expect(analise.unidade("Pontos")).toHaveAttribute("aria-checked", "true");
}

/** Passo 12: o Mês da Análise. */
async function passo12(jornada: Jornada): Promise<void> {
  const { page, casca, analise } = jornada;
  await jornada.tocarNoMenu(
    analise.seletorPeriodo,
    page.getByRole("menuitemradio", { name: "Mês" }),
  );
  await casca.esperarCaminho("/analise/mes/2026/10/6");
  await expect(casca.cabecalho.titulo).toHaveText("outubro de 2026");
  // Outubro: o alongamento vai de 05 a 31/10, 27 vezes: Atividade física
  // 27 × 2 = 54; Saúde 4 + 54 = 58; total 11 + 3 + 58 = 72. O que conta é o
  // da semana, porque o resto ainda não terminou.
  await analise.esperarValores("Carreira", ["11", "6", "6", "100%"]);
  await analise.esperarValores("FAR", ["3", "0", "0", "—"]);
  await analise.esperarValores("Saúde", ["58", "8", "6", "75%"]);
  await analise.esperarValores("Atividade física", ["54", "4", "2", "50%"]);
  await analise.esperarValores("Total", ["72", "14", "12", "85%"]);
  await expect(analise.celula("Total", "Cumprimento")).toHaveAttribute("title", "12 de 14 pontos");
  await analise.barras.esperarMarcas("button", [
    "Carreira, 4–10 out.: 6 pontos",
    "Saúde, 4–10 out.: 6 pontos",
  ]);
  await jornada.semNadaRolando();
}

/** Passo 13: as Preferências abrem a agenda em Dia; sair e entrar: a raiz abre o Dia. */
async function passo13(jornada: Jornada): Promise<void> {
  const { page, casca, grade, planejado, esperarIndicador, esperarTarefas } = jornada;
  const { avatar } = casca.cabecalho;
  await jornada.tocarNoMenu(avatar, page.getByRole("menuitem", { name: "Preferências" }));
  const preferencias = new DialogoPreferencias(page);
  await expect(preferencias.dialogo).toBeVisible();
  await expect(preferencias.opcao("Semana")).toBeChecked();
  await semRolagemHorizontal(page);
  await preferencias.opcao("Dia").tap();
  await expect(preferencias.opcao("Dia")).toBeChecked();
  await preferencias.salvar.tap();
  await preferencias.esperarFechar();
  // Salvar não muda a tela aberta.
  await casca.esperarCaminho("/analise/mes/2026/10/6");

  await jornada.tocarNoMenu(avatar, page.getByRole("menuitem", { name: "Sair" }));
  await expect(page).toHaveURL((url) => url.pathname === "/login");
  await entrarComoJornada(jornada);
  // A volta do login sem tela guardada é a raiz, que abre a visão escolhida
  // no dia de hoje: o Dia de terça, como a jornada o deixou.
  await casca.esperarCaminho("/dia/2026/10/6");
  await expect(casca.cabecalho.titulo).toHaveText("6 de out. de 2026");
  await esperarTarefas(grade.coluna(TER_06), [
    `${DORMIR}, 23:00, concluída`,
    `${ALONGAMENTO}, 06:00`,
    `${INGLES}, 20:00`,
  ]);
  await esperarIndicador("0%", "0 de 2 pontos");
  await expect(planejado(TER_06)).toHaveAccessibleName("Planejado do dia: 7 pts · 2 h");
  await jornada.semNadaRolando();
}

test.beforeEach(async () => {
  await restaurarMassa();
});

test.afterAll(async () => {
  await restaurarMassa();
});

test("a v3 de ponta a ponta no celular: o Dia e a Semana pelo toque, as folhas, o toque longo, a gaveta e a Análise", async ({
  page,
}) => {
  test.setTimeout(300_000);
  const jornada = new Jornada(page);

  await test.step("1. entrar; a semana de hoje no compacto; o Dia pelo número", () => passo1(jornada));
  await test.step("2. pela gaveta, Categorias: uma subcategoria nova", () => passo2(jornada));
  await test.step("3. pelo toque na grade do Dia, duas tarefas, uma atravessando a meia-noite", () => passo3(jornada));
  await test.step("4. uma série pela página de edição (\"Mais opções\")", () => passo4(jornada));
  await test.step("5. em outros dias, uma pela grade e uma pela faixa", () => passo5(jornada));
  await test.step("6. concluir pelo ícone e pela folha; desfazer pelo aviso na base", () => passo6(jornada));
  await test.step("7. o relógio anda para terça; concluir pela parte da manhã", () => passo7(jornada));
  await test.step("8. arrastar com o toque longo para outra hora", () => passo8(jornada));
  await test.step("9. a Semana compacta: um \"Não fiz\", os pontos e o %", () => passo9(jornada));
  await test.step("10. a gaveta: o painel e a pizza", () => passo10(jornada));
  await test.step("11. a Análise da semana em Pontos e em Horas", () => passo11(jornada));
  await test.step("12. o Mês da Análise", () => passo12(jornada));
  await test.step("13. as Preferências abrem em Dia; sair e entrar", () => passo13(jornada));
});
