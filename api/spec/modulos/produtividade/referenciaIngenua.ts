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

type OcorrenciaIngenua = { data: string; peso: number; concluida: boolean; naoFeita: boolean };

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
      });
      continue;
    }
    const inicio = indiceDe(tarefa.data);
    for (const dataOriginal of expandirIngenuo(tarefa.repeticao, inicio, inicio, indiceDe(limite))) {
      const excecao = cenario.excecoes.find(
        (e) => e.tarefaId === tarefa.id && e.dataOriginal === dataOriginal,
      );
      if (excecao?.excluida) continue;
      saida.push({
        data: excecao?.edicao?.data ?? dataOriginal,
        peso: excecao?.edicao?.peso ?? tarefa.peso,
        concluida: excecao?.concluida ?? false,
        naoFeita: excecao?.naoFeita ?? false,
      });
    }
  }
  return saida;
}

function somar(ocorrencias: OcorrenciaIngenua[]): ProdutividadeIngenua {
  // 3. Concluidas que contam / todas as que contam.
  const pontosTotais = ocorrencias.reduce((soma, o) => soma + o.peso, 0);
  const pontosConcluidos = ocorrencias
    .filter((o) => o.concluida)
    .reduce((soma, o) => soma + o.peso, 0);
  // 4. Nada conta: "—".
  if (pontosTotais === 0) return { pontosConcluidos, pontosTotais, percentual: null };
  // 5. Inteiro, para baixo: o maior p com p / 100 <= concluidos / totais.
  let percentual = 0;
  while ((percentual + 1) * pontosTotais <= 100 * pontosConcluidos) percentual += 1;
  return { pontosConcluidos, pontosTotais, percentual };
}

/** `limite` cobre as datas originais que uma movida pode trazer para o periodo. */
export function produtividadeIngenua(
  cenario: CenarioGravado,
  de: string,
  ate: string,
  hoje: string,
  limite: string,
): ProdutividadeIngenua {
  // 1. Ocorrencias do periodo, pela data efetiva.
  const doPeriodo = ocorrenciasDoCenario(cenario, limite).filter(
    (o) => de <= o.data && o.data <= ate,
  );
  // 2. Contam as de data ate hoje e as futuras ja concluidas ou "Nao fiz".
  return somar(doPeriodo.filter((o) => o.data <= hoje || o.concluida || o.naoFeita));
}

/** Fase 33: quantas ocorrencias futuras do periodo estao marcadas "Nao fiz". */
export function futurasNaoFeitas(
  cenario: CenarioGravado,
  de: string,
  ate: string,
  hoje: string,
  limite: string,
): number {
  return ocorrenciasDoCenario(cenario, limite).filter(
    (o) => de <= o.data && o.data <= ate && o.data > hoje && o.naoFeita,
  ).length;
}

export function diasIngenuos(
  cenario: CenarioGravado,
  de: string,
  ate: string,
  hoje: string,
  limite: string,
): (ProdutividadeIngenua & { data: string })[] {
  const porData = new Map<string, OcorrenciaIngenua[]>();
  for (const o of ocorrenciasDoCenario(cenario, limite)) {
    porData.set(o.data, [...(porData.get(o.data) ?? []), o]);
  }
  const saida: (ProdutividadeIngenua & { data: string })[] = [];
  // Um dia por vez, de `de` a `ate`, ate hoje: todas as do dia contam.
  for (let i = indiceDe(de); i <= indiceDe(ate); i++) {
    const data = textoDe(i);
    if (data > hoje) break;
    const doDia = porData.get(data) ?? [];
    if (doDia.length > 0) saida.push({ data, ...somar(doDia) });
  }
  return saida;
}
