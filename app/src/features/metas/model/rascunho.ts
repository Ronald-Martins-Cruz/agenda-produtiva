import type {
  DadosNovaMeta,
  MedidaMeta,
  MetaComProgresso,
  MudancasMeta,
  PeriodoMeta,
} from "@/entities/meta";
import { camposDoPeriodo, validarPeriodo, type EntradaDoPeriodo } from "@/entities/visao";

import { valorDaMeta, valorDigitado, VALOR_VAZIO, type ValorDigitado } from "./valorDigitado";

/** O alvo escolhido no formulário: todas as tarefas, ou uma categoria ou subcategoria. */
export type AlvoEscolhido = { tipo: "todas" } | { tipo: "categoria"; id: number };

/** O formulário da Nova meta, como está na tela. */
export type RascunhoNovaMeta = {
  /** Nada escolhido ainda: não salva. */
  alvo: AlvoEscolhido | null;
  medida: MedidaMeta;
  valor: ValorDigitado;
  periodo: PeriodoMeta;
  /** O "De" e o "Até" do período fixo, como foram escritos (dd/mm/aaaa). */
  de: string;
  ate: string;
};

/** O formulário abre com a produtividade, toda semana, sem alvo nem valor. */
export const RASCUNHO_INICIAL: RascunhoNovaMeta = {
  alvo: null,
  medida: "produtividade",
  valor: VALOR_VAZIO,
  periodo: "semanal",
  de: "",
  ate: "",
};

/** O que o "De" e o "Até" dizem (a validação do Personalizado da Análise). */
export function periodoDigitado(de: string, ate: string): EntradaDoPeriodo {
  return validarPeriodo(de, ate);
}

/**
 * O corpo do `POST /metas` que o formulário pede, ou `null` enquanto algo
 * não vale (sem alvo, o valor fora da faixa da medida, o período fixo
 * incompleto ou com erro): "Salvar" fica desabilitado.
 */
export function pedidoDaNovaMeta(rascunho: RascunhoNovaMeta): DadosNovaMeta | null {
  const valor = valorDaMeta(rascunho.medida, rascunho.valor);
  if (rascunho.alvo === null || valor === null) {
    return null;
  }
  const categoriaId = rascunho.alvo.tipo === "todas" ? null : rascunho.alvo.id;
  if (rascunho.periodo === "semanal") {
    return { categoriaId, medida: rascunho.medida, periodo: "semanal", valor };
  }
  const periodo = periodoDigitado(rascunho.de, rascunho.ate);
  if (periodo.tipo !== "valida") {
    return null;
  }
  return {
    categoriaId,
    medida: rascunho.medida,
    periodo: "fixo",
    valor,
    de: periodo.de,
    ate: periodo.ate,
  };
}

/** O formulário de editar: o valor e, na fixa, as datas. */
export type RascunhoEdicao = { valor: ValorDigitado; de: string; ate: string };

/** O formulário de editar abre com o valor do período atual e, na fixa, o período dela. */
export function rascunhoDaEdicao(meta: MetaComProgresso): RascunhoEdicao {
  const periodo =
    meta.ate === null ? { de: "", ate: "" } : camposDoPeriodo(meta.de, meta.ate);
  return { valor: valorDigitado(meta.medida, meta.periodoAtual.valor), ...periodo };
}

/**
 * O corpo do `PATCH /metas/:id`, ou `null` enquanto algo não vale ou nada
 * mudou ("Salvar" desabilitado). Na semanal, só o valor (vale desta semana em
 * diante); na fixa, o valor e as datas, que valem para a meta inteira.
 */
export function mudancasDaEdicao(
  meta: MetaComProgresso,
  rascunho: RascunhoEdicao,
): MudancasMeta | null {
  const valor = valorDaMeta(meta.medida, rascunho.valor);
  if (valor === null) {
    return null;
  }
  if (meta.periodo === "semanal") {
    return valor === meta.periodoAtual.valor ? null : { valor };
  }
  const periodo = periodoDigitado(rascunho.de, rascunho.ate);
  if (periodo.tipo !== "valida") {
    return null;
  }
  const mudou =
    valor !== meta.periodoAtual.valor || periodo.de !== meta.de || periodo.ate !== meta.ate;
  return mudou ? { valor, de: periodo.de, ate: periodo.ate } : null;
}
