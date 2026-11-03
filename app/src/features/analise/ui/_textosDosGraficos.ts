import type { FatiaDaAnalise, TipoDeFatia } from "@/entities/analise";
import { periodoCurtoDaAnalise, type Visao } from "@/entities/visao";
import {
  diaDaSemanaAbreviado,
  mesAbreviado,
  numeroDoDia,
  partesDe,
  type DataCivil,
} from "@/shared/lib/data-civil";
import { textoDaDuracao } from "@/shared/lib/duracao";
import { pontosComUmaCasa } from "@/shared/lib/pontos";

import { parteDoTotal, type Unidade } from "../model";

/** "por dia", "por semana", "por mês" no rótulo das barras. */
export const NOME_DA_FATIA: Record<TipoDeFatia, string> = {
  dia: "dia",
  semana: "semana",
  mes: "mês",
};

/**
 * "1 ponto", "40 pontos", "4,1 pontos" (uma casa, para baixo, fase 58); em
 * horas, a duração ("2 h 15").
 */
export function textoDaMedida(valor: number, unidade: Unidade): string {
  if (unidade === "horas") {
    return textoDaDuracao(valor);
  }
  const pontos = pontosComUmaCasa(valor);
  return pontos === "1" ? "1 ponto" : `${pontos} pontos`;
}

/**
 * O nome de uma fatia da pizza, que é também o tooltip: o nome, o valor e a
 * parte da pizza ("Saúde: 40 pontos, 35%"; "Saúde: 2 h 15, 16%").
 */
export function rotuloDaFatia(
  nome: string,
  valor: number,
  total: number,
  unidade: Unidade,
): string {
  const parte = parteDoTotal(valor, total);
  return `${nome}: ${textoDaMedida(valor, unidade)}, ${String(parte)}%`;
}

/**
 * O nome de um segmento das barras, que é também o tooltip: a categoria, a
 * fatia e o valor, sem a parte ("Carreira, dom 4: 20 pontos"). A parte
 * pediria somar a coluna, e o app não soma.
 */
export function rotuloDoSegmento(
  nome: string,
  coluna: string,
  valor: number,
  unidade: Unidade,
): string {
  return `${nome}, ${coluna}: ${textoDaMedida(valor, unidade)}`;
}

/** "dom 4" (sem o ponto da abreviatura). */
function diaDaFatia(data: DataCivil): string {
  return `${diaDaSemanaAbreviado(data).replace(/\.$/, "")} ${numeroDoDia(data)}`;
}

/**
 * O rótulo de uma coluna das barras, pelo tipo da fatia: "dom 4" no dia,
 * "4–10 out." na semana (cortada nas bordas do período: "1–3 out."), "out."
 * no mês, e "out. 2026" quando o período passa por mais de um ano.
 */
export function rotuloDaColuna(
  fatia: FatiaDaAnalise,
  tipo: TipoDeFatia,
  variosAnos: boolean,
): string {
  switch (tipo) {
    case "dia":
      return diaDaFatia(fatia.de);
    case "semana":
      return periodoCurtoDaAnalise({
        tipo: "personalizado",
        de: fatia.de,
        ate: fatia.ate,
      });
    case "mes":
      return variosAnos
        ? `${mesAbreviado(fatia.de)} ${String(partesDe(fatia.de).ano)}`
        : mesAbreviado(fatia.de);
  }
}

/** O período de `de` a `ate` passa por mais de um ano. */
export function passaDeUmAno(de: DataCivil, ate: DataCivil): boolean {
  return partesDe(de).ano !== partesDe(ate).ano;
}

/** A marca do eixo vertical das barras: "12" em pontos, "2 h" em horas. */
export function marcaDoEixo(valor: number, unidade: Unidade): string {
  return unidade === "horas" ? `${String(valor)} h` : String(valor);
}

/** O texto da pizza sem nada (o total dela é zero na unidade). */
export function vazioDaPizza(
  coluna: "planejado" | "concluido",
  unidade: Unidade,
): string {
  if (coluna === "planejado") {
    return unidade === "horas"
      ? "Nenhuma tarefa com horário neste período."
      : "Nenhuma tarefa neste período.";
  }
  return unidade === "horas"
    ? "Nenhuma tarefa com horário concluída neste período."
    : "Nada concluído neste período.";
}

/**
 * O período da agenda em poucas letras, para o rótulo da pizza da gaveta:
 * "6 out." no Dia, "4–10 out." na Semana (os mesmos da Análise).
 */
export function periodoCurtoDaVisao(visao: Visao, data: DataCivil): string {
  switch (visao) {
    case "dia":
      return periodoCurtoDaAnalise({ tipo: "personalizado", de: data, ate: data });
    case "semana":
      return periodoCurtoDaAnalise({ tipo: "semana", data });
  }
}
