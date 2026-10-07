import {
  diaDaSemana,
  diaEMes,
  diaMesEAno,
  partesDe,
  type DataCivil,
} from "@/shared/lib/data-civil";

import type {
  MensalRepeticao,
  Repeticao,
  TerminoRepeticao,
} from "../model";

/** 0 = domingo ... 6 = sábado, como `diaDaSemana` e `diasSemana`. */
const DIAS_DA_SEMANA = [
  "domingo",
  "segunda-feira",
  "terça-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sábado",
] as const;
/** Domingo e sábado são masculinos: "no primeiro sábado", "na primeira terça-feira". */
const DIAS_MASCULINOS = new Set([0, 6]);
const DIAS_UTEIS = "1,2,3,4,5";

const ORDINAIS_FEMININOS = { 1: "primeira", 2: "segunda", 3: "terceira", 4: "quarta", [-1]: "última" };
const ORDINAIS_MASCULINOS = { 1: "primeiro", 2: "segundo", 3: "terceiro", 4: "quarto", [-1]: "último" };

const lista = new Intl.ListFormat("pt-BR", { type: "conjunction" });

function nomeDoDia(dia: number): string {
  return DIAS_DA_SEMANA[dia] ?? "";
}

/** "na última sexta-feira", "no primeiro sábado". */
function naPosicao(
  ordinal: Extract<MensalRepeticao, { tipo: "diaDaSemana" }>["ordinal"],
  dia: number,
): string {
  return DIAS_MASCULINOS.has(dia)
    ? `no ${ORDINAIS_MASCULINOS[ordinal]} ${nomeDoDia(dia)}`
    : `na ${ORDINAIS_FEMININOS[ordinal]} ${nomeDoDia(dia)}`;
}

/** "Semanal" ou "A cada 2 semanas". */
function cadaN(intervalo: number, sozinho: string, plural: string): string {
  return intervalo === 1 ? sozinho : `A cada ${String(intervalo)} ${plural}`;
}

function semanal(repeticao: Repeticao): string {
  const dias = repeticao.diasSemana;
  if (repeticao.intervalo === 1 && dias.join(",") === DIAS_UTEIS) {
    return "Todos os dias úteis (segunda a sexta-feira)";
  }
  const nomes = lista.format(dias.map(nomeDoDia));
  return `${cadaN(repeticao.intervalo, "Semanal", "semanas")}: cada ${nomes}`;
}

function mensal(repeticao: Repeticao, inicio: DataCivil): string {
  const prefixo = cadaN(repeticao.intervalo, "Mensal", "meses");
  const regra = repeticao.mensal;
  if (regra?.tipo === "diaDaSemana") {
    return `${prefixo} ${naPosicao(regra.ordinal, diaDaSemana(inicio))}`;
  }
  return `${prefixo} no dia ${String(partesDe(inicio).dia)}`;
}

function frequencia(repeticao: Repeticao, inicio: DataCivil): string {
  switch (repeticao.frequencia) {
    case "diaria":
      return cadaN(repeticao.intervalo, "Diariamente", "dias");
    case "semanal":
      return semanal(repeticao);
    case "mensal":
      return mensal(repeticao, inicio);
    case "anual":
      return `${cadaN(repeticao.intervalo, "Anual", "anos")} em ${diaEMes(inicio)}`;
  }
}

function termino(fim: TerminoRepeticao): string {
  switch (fim.tipo) {
    case "nunca":
      return "";
    case "em":
      return `, até ${diaMesEAno(fim.data)}`;
    case "apos":
      return fim.ocorrencias === 1
        ? ", 1 vez"
        : `, ${String(fim.ocorrencias)} vezes`;
  }
}

/**
 * A repetição em texto, como o Google a escreve nos detalhes (design §3):
 * "Diariamente", "Semanal: cada segunda-feira, quarta-feira e sexta-feira",
 * "Mensal na última sexta-feira", "Anual em 6 de outubro", "Todos os dias
 * úteis (segunda a sexta-feira)", "A cada 2 semanas: cada terça-feira", com o
 * término no fim: ", até 30 de outubro de 2026" ou ", 4 vezes".
 *
 * `inicio` é a data de início da série (a `data` de `GET /tarefas/:id`): dela
 * vêm o dia do mês e o dia da semana da mensal e o dia e o mês da anual.
 */
export function descreverRepeticao(
  repeticao: Repeticao,
  inicio: DataCivil,
): string {
  return `${frequencia(repeticao, inicio)}${termino(repeticao.termino)}`;
}
