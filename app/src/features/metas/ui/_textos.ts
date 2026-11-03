import type {
  MedidaMeta,
  MetaComProgresso,
  PeriodoMeta,
  ProgressoDaMeta,
} from "@/entities/meta";
import { META_HORAS_MAXIMAS, META_VEZES_MAXIMA } from "@/shared/config/constantes";
import {
  mesAbreviado,
  mesmoMes,
  numeroDoDia,
  partesDe,
  type DataCivil,
} from "@/shared/lib/data-civil";
import { textoDaDuracao } from "@/shared/lib/duracao";

import type { AcaoDaMeta } from "../model";

export const TEXTOS = {
  novaMeta: "Nova meta",
  editarMeta: "Editar meta",
  encerrarMeta: "Encerrar a meta?",
  excluirMeta: "Excluir a meta?",
  textoDoEncerrar: "A meta fica nas encerradas, com o histórico. Não dá para reabrir.",
  textoDoExcluir: "A meta e o histórico dela saem.",
  encerrarDesabilitado: "Uma meta desta semana se exclui.",
  valeDestaSemana: "Vale a partir desta semana.",
  vazio: "Nenhuma meta ainda.",
  nenhumaEmAndamento: "Nenhuma meta em andamento.",
  falhaCarga: "Não foi possível carregar as metas.",
  falhaGenerica: "Não foi possível salvar a meta.",
  emAndamento: "Em andamento",
  listaEmAndamento: "Metas em andamento",
  listaEncerradas: "Metas encerradas",
  todas: "Todas as tarefas",
  acoes: "Ações da meta",
  historico: "Histórico",
  categoria: "Categoria",
  medida: "Medida",
  valor: "Valor",
  periodo: "Período",
  cancelar: "Cancelar",
  salvar: "Salvar",
  encerrar: "Encerrar",
  excluir: "Excluir",
  semTarefas: "Sem tarefas",
  semNumero: "—",
} as const;

/** O nome de cada ação no ⋮. */
export const ROTULO_DA_ACAO: Readonly<Record<AcaoDaMeta, string>> = {
  editar: "Editar",
  encerrar: "Encerrar",
  excluir: "Excluir",
};

/** O nome de cada medida no formulário. */
export const NOME_DA_MEDIDA: Readonly<Record<MedidaMeta, string>> = {
  produtividade: "Produtividade",
  vezes: "Vezes",
  horas: "Horas",
};

/** O nome de cada período no formulário. */
export const NOME_DO_PERIODO: Readonly<Record<PeriodoMeta, string>> = {
  semanal: "Toda semana",
  fixo: "Período fixo",
};

/** O que avisa embaixo do valor fora da faixa da medida. */
export const AVISO_DO_VALOR: Readonly<Record<MedidaMeta, string>> = {
  produtividade: "Entre 1% e 100%.",
  vezes: `Entre 1 e ${String(META_VEZES_MAXIMA)} vezes.`,
  horas: `Entre 1 min e ${String(META_HORAS_MAXIMAS)} h.`,
};

/** O que vem depois da caixa do valor ("%", "vezes"); nas horas, as caixas já dizem. */
export const UNIDADE_DO_VALOR: Readonly<Record<"produtividade" | "vezes", string>> = {
  produtividade: "%",
  vezes: "vezes",
};

const DIGITOS = 2;

/**
 * A data leva o ano quando ele não é o de hoje, data a data (a regra do
 * painel da gaveta, design §4.3): com hoje em 2026, "de 01/11 a 31/01/2027".
 */
function foraDoAnoDeHoje(data: DataCivil, hoje: DataCivil): boolean {
  return partesDe(data).ano !== partesDe(hoje).ano;
}

/** Uma data só, "01/12", ou "01/12/2027" fora do ano de hoje. */
export function textoDaData(data: DataCivil, hoje: DataCivil): string {
  const { ano, mes, dia } = partesDe(data);
  const dois = (numero: number): string => String(numero).padStart(DIGITOS, "0");
  return foraDoAnoDeHoje(data, hoje)
    ? `${dois(dia)}/${dois(mes)}/${String(ano)}`
    : `${dois(dia)}/${dois(mes)}`;
}

/** "26 dez.", ou "26 dez. 2026" com o ano. */
function diaEMesAbreviado(data: DataCivil, comAno: boolean): string {
  const texto = `${numeroDoDia(data)} ${mesAbreviado(data)}`;
  return comAno ? `${texto} ${String(partesDe(data).ano)}` : texto;
}

/**
 * Uma semana em poucas letras, como na Análise ("4–10 out.", "27 set.–3
 * out."), com o ano na data que não é do ano de hoje: com hoje em 2027,
 * "20–26 dez. 2026" e "27 dez. 2026–2 jan."; com hoje em 2026, "27 dez.–2
 * jan. 2027". As duas pontas do mesmo ano dizem o ano uma vez só, no fim.
 */
function semanaCurta(de: DataCivil, ate: DataCivil, hoje: DataCivil): string {
  const fim = diaEMesAbreviado(ate, foraDoAnoDeHoje(ate, hoje));
  if (mesmoMes(de, ate)) {
    return `${numeroDoDia(de)}–${fim}`;
  }
  const mesmoAno = partesDe(de).ano === partesDe(ate).ano;
  return `${diaEMesAbreviado(de, !mesmoAno && foraDoAnoDeHoje(de, hoje))}–${fim}`;
}

/** "3 vezes", "1 vez". */
function vezes(quantas: number): string {
  return quantas === 1 ? "1 vez" : `${String(quantas)} vezes`;
}

/** O valor com a unidade: "80%", "3 vezes", "10 h", "8 h 30". */
export function textoDoValor(medida: MedidaMeta, valor: number): string {
  switch (medida) {
    case "produtividade":
      return `${String(valor)}%`;
    case "vezes":
      return vezes(valor);
    case "horas":
      return textoDaDuracao(valor);
  }
}

/** O número de um período: "72%", "2", "6 h 30"; sem nada que conte, "—". */
function textoDoNumero(medida: MedidaMeta, numero: number | null): string {
  if (numero === null) {
    return TEXTOS.semNumero;
  }
  switch (medida) {
    case "produtividade":
      return `${String(numero)}%`;
    case "vezes":
      return String(numero);
    case "horas":
      return textoDaDuracao(numero);
  }
}

/**
 * O que a meta pede: "3 vezes por semana", "80% de produtividade por
 * semana", "10 h por semana" (a encerrada, "· até 26/09"); na fixa, "80% · de
 * 01/11 a 31/12", com o ano na data que não é do ano de hoje ("de 01/11 a
 * 31/01/2027"). O valor é o do período atual (na semanal, o desta semana).
 */
export function textoDoPedido(meta: MetaComProgresso, hoje: DataCivil): string {
  const valor = meta.periodoAtual.valor;
  if (meta.periodo === "fixo") {
    const ate = meta.ate ?? meta.periodoAtual.ate;
    return `${textoDoValor(meta.medida, valor)} · de ${textoDaData(meta.de, hoje)} a ${textoDaData(ate, hoje)}`;
  }
  const porSemana =
    meta.medida === "produtividade"
      ? `${String(valor)}% de produtividade por semana`
      : `${textoDoValor(meta.medida, valor)} por semana`;
  return meta.ate === null ? porSemana : `${porSemana} · até ${textoDaData(meta.ate, hoje)}`;
}

/** O progresso do período no cartão: "2 de 3 vezes", "72% de 80%", "6 h 30 de 10 h". */
export function textoDoProgresso(medida: MedidaMeta, progresso: ProgressoDaMeta): string {
  return `${textoDoNumero(medida, progresso.numero)} de ${textoDoValor(medida, progresso.valor)}`;
}

/** O veredito no cartão, ou `null` em andamento (sem marca). */
export function textoDoVeredito(progresso: ProgressoDaMeta, hoje: DataCivil): string | null {
  switch (progresso.veredito) {
    case "atingida":
      return "✓ Atingida";
    case "nao_atingida":
      return "✗ Não atingida";
    case "neutra":
      return TEXTOS.semTarefas;
    case "futura":
      return `Começa em ${textoDaData(progresso.de, hoje)}`;
    case "em_andamento":
      return null;
  }
}

/**
 * A marca de uma semana do histórico, a do veredito do cartão: ✓, ✗ ou, na
 * neutra, "Sem tarefas"; `null` nas que não acabaram (o histórico só as tem
 * acabadas).
 */
export function marcaDaSemana(progresso: ProgressoDaMeta): string | null {
  switch (progresso.veredito) {
    case "atingida":
      return "✓";
    case "nao_atingida":
      return "✗";
    case "neutra":
      return TEXTOS.semTarefas;
    case "em_andamento":
    case "futura":
      return null;
  }
}

/**
 * Uma semana do histórico, depois da marca: a semana e o número contra o
 * valor que valia nela, "20–26 set. · 2 de 2", "27 set.–3 out. · 50% de 80%",
 * "4–10 out. · — de 80%" (a neutra), com o ano na data que não é do ano de
 * hoje.
 */
export function textoDaSemana(
  medida: MedidaMeta,
  progresso: ProgressoDaMeta,
  hoje: DataCivil,
): string {
  const valor =
    medida === "vezes" ? String(progresso.valor) : textoDoValor(medida, progresso.valor);
  return `${semanaCurta(progresso.de, progresso.ate, hoje)} · ${textoDoNumero(medida, progresso.numero)} de ${valor}`;
}

/** "Histórico (3 semanas)", "Histórico (1 semana)". */
export function rotuloDoHistorico(semanas: number): string {
  return semanas === 1 ? "Histórico (1 semana)" : `Histórico (${String(semanas)} semanas)`;
}

/** "Encerradas (2)". */
export function rotuloDasEncerradas(total: number): string {
  return `Encerradas (${String(total)})`;
}

/** O nome do cartão: o alvo e o que a meta pede ("Saúde › Sono · 5 vezes por semana"). */
export function nomeDoCartao(alvo: string, pedido: string): string {
  return `${alvo} · ${pedido}`;
}
