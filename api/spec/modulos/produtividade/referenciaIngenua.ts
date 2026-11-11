import { type Repeticao } from "../../../src/modulos/repeticao/ValidadorRepeticao.js";
import { type ExcecaoGerada, type TarefaGerada } from "./massaGerada.js";

/**
 * Referencia ingenua da produtividade, so no spec. A expansao e a do spec do
 * motor (fase 03, `MotorRepeticao.spec.ts`), copiada sem mudar a logica: um
 * calendario proprio, dia a dia, e um predicado que decide se cada data casa
 * com a regra, contando do inicio. Se a de la mudar, mude esta tambem.
 */

type DiaIngenuo = {
  indice: number;
  texto: string;
  ano: number;
  mes: number;
  dia: number;
  semana: number;
  ordinal: number;
  ultima: boolean;
};

function diasNoMesIngenuo(ano: number, mes: number): number {
  const bissexto = (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
  const tabela = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return mes === 2 && bissexto ? 29 : (tabela[mes - 1] ?? 0);
}

/** De 01/01/2000 (sabado) a 31/12/2045. */
function criarCalendarioIngenuo(): DiaIngenuo[] {
  const p = (n: number, w: number) => String(n).padStart(w, "0");
  const dias: DiaIngenuo[] = [];
  let ano = 2000;
  let mes = 1;
  let dia = 1;
  let semana = 6;
  while (ano <= 2045) {
    const total = diasNoMesIngenuo(ano, mes);
    dias.push({
      indice: dias.length,
      texto: `${p(ano, 4)}-${p(mes, 2)}-${p(dia, 2)}`,
      ano,
      mes,
      dia,
      semana,
      ordinal: Math.floor((dia - 1) / 7) + 1,
      ultima: dia + 7 > total,
    });
    semana = (semana + 1) % 7;
    if (dia < total) dia += 1;
    else if (mes < 12) [mes, dia] = [mes + 1, 1];
    else [ano, mes, dia] = [ano + 1, 1, 1];
  }
  return dias;
}

const calendario = criarCalendarioIngenuo();
const indicePorTexto = new Map(calendario.map((x) => [x.texto, x.indice]));

function diaIngenuo(indice: number): DiaIngenuo {
  const dia = calendario[indice];
  if (!dia) throw new Error(`indice fora do calendario ingenuo: ${String(indice)}`);
  return dia;
}

export function indiceDe(texto: string): number {
  const indice = indicePorTexto.get(texto);
  if (indice === undefined) throw new Error(`data fora do calendario ingenuo: ${texto}`);
  return indice;
}

export function textoDe(indice: number): string {
  return diaIngenuo(indice).texto;
}

function casaIngenuo(r: Repeticao, inicio: DiaIngenuo, x: DiaIngenuo): boolean {
  switch (r.frequencia) {
    case "diaria":
      return (x.indice - inicio.indice) % r.intervalo === 0;
    case "semanal": {
      const domingoDoInicio = inicio.indice - inicio.semana;
      const semanas = Math.floor((x.indice - domingoDoInicio) / 7);
      return r.diasSemana.includes(x.semana) && semanas % r.intervalo === 0;
    }
    case "mensal": {
      const meses = (x.ano - inicio.ano) * 12 + x.mes - inicio.mes;
      if (meses % r.intervalo !== 0) return false;
      if (r.mensal.tipo === "diaDoMes") return x.dia === inicio.dia;
      const ordinalCasa = r.mensal.ordinal === -1 ? x.ultima : x.ordinal === r.mensal.ordinal;
      return x.semana === inicio.semana && ordinalCasa;
    }
    case "anual":
      return x.mes === inicio.mes && x.dia === inicio.dia && (x.ano - inicio.ano) % r.intervalo === 0;
  }
}

/** Todas as ocorrencias em [de, ate], andando um dia por vez desde o inicio. */
export function expandirIngenuo(r: Repeticao, inicio: number, de: number, ate: number): string[] {
  const saida: string[] = [];
  let contadas = 0;
  for (let i = inicio; i <= ate; i++) {
    const x = diaIngenuo(i);
    if (r.termino.tipo === "em" && x.texto > r.termino.data) break;
    if (!casaIngenuo(r, diaIngenuo(inicio), x)) continue;
    contadas += 1;
    if (r.termino.tipo === "apos" && contadas > r.termino.ocorrencias) break;
    if (i >= de) saida.push(x.texto);
  }
  return saida;
}

// ---------------------------------------------------------------------------
// A produtividade ao pe da letra do design 4.1.

type OcorrenciaIngenua = {
  data: string;
  peso: number;
  concluida: boolean;
  /** Fase 33: para a conta, a "Nao fiz" e uma nao concluida; fica para a cobertura. */
  naoFeita: boolean;
  /** Fase 55: os minutos planejados (nulo sem duracao) e os realizados (nulo = o planejado). */
  planejado: number | null;
  realizado: number | null;
  /** Quando termina, em minutos corridos desde o comeco do calendario ingenuo. */
  fim: number;
};

const MINUTOS_NO_DIA = 1440;
/** O termino padrao da massa gerada: a hora mais 30 min. */
const DURACAO_GERADA = 30;

type HorarioIngenuo = {
  hora: string | null;
  horaFim?: string | null;
  duracaoMinutos?: number | null;
};

const emMinutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

/**
 * Fase 55: o planejado ao pe da letra, um minuto por vez do inicio ao termino
 * (sem termino, os 30 min da massa), ou a duracao da de dia inteiro.
 */
function planejadoIngenuo(horario: HorarioIngenuo): number | null {
  if (horario.hora === null) return horario.duracaoMinutos ?? null;
  if (!horario.horaFim) return DURACAO_GERADA;
  const fim = emMinutos(horario.horaFim);
  let atual = emMinutos(horario.hora);
  let minutos = 0;
  do {
    atual = (atual + 1) % MINUTOS_NO_DIA;
    minutos += 1;
  } while (atual !== fim);
  return minutos;
}

/**
 * Quando a ocorrencia termina, em minutos corridos: a com hora, no inicio
 * mais a duracao do inicio ao termino (passando da meia-noite, se for o
 * caso); a sem hora, com ou sem duracao, no fim do dia dela.
 */
function fimIngenuo(data: string, horario: HorarioIngenuo): number {
  const comeco = indiceDe(data) * MINUTOS_NO_DIA;
  if (horario.hora === null) return comeco + MINUTOS_NO_DIA;
  const doInicioAoTermino = planejadoIngenuo({ hora: horario.hora, horaFim: horario.horaFim ?? null });
  return comeco + emMinutos(horario.hora) + (doInicioAoTermino ?? 0);
}

/** O agora do navegador (o dia e a hora), em minutos corridos, como o `fim`. */
export function agoraIngenuo(hoje: string, hora: string): number {
  return indiceDe(hoje) * MINUTOS_NO_DIA + emMinutos(hora);
}

/**
 * Fase 55: os milesimos de ponto que a concluida soma: o peso x o feito (o
 * realizado, no maximo o planejado) / o planejado, em inteiros exatos
 * (`BigInt`), para baixo. Sem duracao ou sem tempo informado, o peso inteiro.
 */
export function milesimosIngenuos(peso: number, planejado: number | null, realizado: number | null): number {
  const inteiro = 1000 * peso;
  if (planejado === null || realizado === null) return inteiro;
  const feito = realizado < planejado ? realizado : planejado;
  return Number((BigInt(inteiro) * BigInt(feito)) / BigInt(planejado));
}

type ProdutividadeIngenua = {
  pontosConcluidos: number;
  pontosTotais: number;
  percentual: number | null;
};

export type CenarioGravado = { tarefas: TarefaGerada[]; excecoes: ExcecaoGerada[] };

/**
 * Todas as ocorrencias do cenario com data original ate `limite`, ja com as
 * excecoes: a excluida some; a editada vale com a data e o peso novos; a
 * conclusao e o "Nao fiz" sao os da linha (ou os da avulsa). Uma
 * linha cuja data original nao e da serie (orfa) nao corresponde a nenhuma
 * ocorrencia e por isso nao entra.
 */
function ocorrenciasDoCenario(cenario: CenarioGravado, limite: string): OcorrenciaIngenua[] {
  const saida: OcorrenciaIngenua[] = [];
  for (const tarefa of cenario.tarefas) {
    if (tarefa.repeticao === null) {
      saida.push({
        data: tarefa.data,
        peso: tarefa.peso,
        concluida: tarefa.concluida,
        naoFeita: tarefa.naoFeita ?? false,
        planejado: planejadoIngenuo(tarefa),
        realizado: tarefa.minutosRealizados ?? null,
        fim: fimIngenuo(tarefa.data, tarefa),
      });
      continue;
    }
    const inicio = indiceDe(tarefa.data);
    for (const dataOriginal of expandirIngenuo(tarefa.repeticao, inicio, inicio, indiceDe(limite))) {
      const excecao = cenario.excecoes.find(
        (e) => e.tarefaId === tarefa.id && e.dataOriginal === dataOriginal,
      );
      if (excecao?.excluida) continue;
      const data = excecao?.edicao?.data ?? dataOriginal;
      saida.push({
        data,
        peso: excecao?.edicao?.peso ?? tarefa.peso,
        concluida: excecao?.concluida ?? false,
        naoFeita: excecao?.naoFeita ?? false,
        planejado: planejadoIngenuo(excecao?.edicao ?? tarefa),
        realizado: excecao?.minutosRealizados ?? null,
        fim: fimIngenuo(data, excecao?.edicao ?? tarefa),
      });
    }
  }
  return saida;
}

function somar(ocorrencias: OcorrenciaIngenua[]): ProdutividadeIngenua {
  // 3. Concluidas que contam / todas as que contam, em milesimos (fase 55): a
  // concluida soma o proporcional ao tempo realizado, com teto no peso.
  const totais = ocorrencias.reduce((soma, o) => soma + 1000 * o.peso, 0);
  const concluidos = ocorrencias
    .filter((o) => o.concluida)
    .reduce((soma, o) => soma + milesimosIngenuos(o.peso, o.planejado, o.realizado), 0);
  const pontosConcluidos = concluidos / 1000;
  const pontosTotais = totais / 1000;
  // 4. Nada conta: "—".
  if (totais === 0) return { pontosConcluidos, pontosTotais, percentual: null };
  // 5. Inteiro, para baixo: o maior p com p / 100 <= concluidos / totais.
  let percentual = 0;
  while ((percentual + 1) * totais <= 100 * concluidos) percentual += 1;
  return { pontosConcluidos, pontosTotais, percentual };
}

/**
 * Fase 55: quantas concluidas do periodo foram feitas em menos e em mais
 * tempo que o planejado.
 */
export function feitasEmOutroTempo(
  cenario: CenarioGravado,
  de: string,
  ate: string,
  limite: string,
): { menos: number; mais: number } {
  const comTempo = ocorrenciasDoCenario(cenario, limite).filter(
    (o) => de <= o.data && o.data <= ate && o.concluida && o.planejado !== null && o.realizado !== null,
  );
  return {
    menos: comTempo.filter((o) => (o.realizado ?? 0) < (o.planejado ?? 0)).length,
    mais: comTempo.filter((o) => (o.realizado ?? 0) > (o.planejado ?? 0)).length,
  };
}

/** `limite` cobre as datas originais que uma movida pode trazer para o periodo. */
export function produtividadeIngenua(
  cenario: CenarioGravado,
  de: string,
  ate: string,
  hoje: string,
  hora: string,
  limite: string,
): ProdutividadeIngenua {
  // 1. Ocorrencias do periodo, pela data efetiva.
  const doPeriodo = ocorrenciasDoCenario(cenario, limite).filter(
    (o) => de <= o.data && o.data <= ate,
  );
  // 2. Contam as que ja terminaram no agora, em qualquer estado (pendente,
  // concluida ou "Nao fiz").
  const agora = agoraIngenuo(hoje, hora);
  return somar(doPeriodo.filter((o) => o.fim <= agora));
}

/**
 * Fase 33: quantas ocorrencias do periodo marcadas "Nao fiz" ja terminaram no
 * agora (e contam) e quantas ainda nao (e nao contam, como a pendente).
 */
export function naoFeitasNoPeriodo(
  cenario: CenarioGravado,
  de: string,
  ate: string,
  hoje: string,
  hora: string,
  limite: string,
): { terminadas: number; porTerminar: number } {
  const agora = agoraIngenuo(hoje, hora);
  const naoFeitas = ocorrenciasDoCenario(cenario, limite).filter(
    (o) => de <= o.data && o.data <= ate && o.naoFeita,
  );
  return {
    terminadas: naoFeitas.filter((o) => o.fim <= agora).length,
    porTerminar: naoFeitas.filter((o) => o.fim > agora).length,
  };
}

/** Quantas ocorrencias do periodo terminam exatamente no agora (e por isso ja contam). */
export function terminamNoAgora(
  cenario: CenarioGravado,
  de: string,
  ate: string,
  hoje: string,
  hora: string,
  limite: string,
): number {
  const agora = agoraIngenuo(hoje, hora);
  return ocorrenciasDoCenario(cenario, limite).filter(
    (o) => de <= o.data && o.data <= ate && o.fim === agora,
  ).length;
}

export function diasIngenuos(
  cenario: CenarioGravado,
  de: string,
  ate: string,
  hoje: string,
  hora: string,
  limite: string,
): (ProdutividadeIngenua & { data: string })[] {
  const agora = agoraIngenuo(hoje, hora);
  const porData = new Map<string, OcorrenciaIngenua[]>();
  for (const o of ocorrenciasDoCenario(cenario, limite)) {
    porData.set(o.data, [...(porData.get(o.data) ?? []), o]);
  }
  const saida: (ProdutividadeIngenua & { data: string })[] = [];
  // Um dia por vez, de `de` a `ate`: em cada um, as do dia que ja terminaram.
  for (let i = indiceDe(de); i <= indiceDe(ate); i++) {
    const data = textoDe(i);
    const doDia = (porData.get(data) ?? []).filter((o) => o.fim <= agora);
    if (doDia.length > 0) saida.push({ data, ...somar(doDia) });
  }
  return saida;
}
