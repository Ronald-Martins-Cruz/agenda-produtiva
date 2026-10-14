import {
  MINUTOS_ACIMA_NA_ROLAGEM,
  MINUTOS_MINIMOS_BLOCO,
  MINUTOS_TRECHO_CLIQUE,
} from "@/shared/config/constantes";

export const HORAS_NO_DIA = 24;
export const MINUTOS_NA_HORA = 60;
export const MINUTOS_NO_DIA = HORAS_NO_DIA * MINUTOS_NA_HORA;

/** Um trecho do dia em minutos, semiaberto: de `inicio` até antes de `fim`. */
export type Intervalo = { inicio: number; fim: number };

/**
 * Onde um horário cai na grade: a parte no dia do início e, se ele atravessa
 * a meia-noite, a manhã do dia seguinte (de 00:00 ao término), como no
 * Google. O que termina à meia-noite em ponto fica inteiro no dia do início.
 */
export type PartesDoHorario = { noDia: Intervalo; naManha: Intervalo | null };

/** As partes de um horário que começa no minuto `inicio` e dura `duracao` minutos. */
export function partesDoHorario(inicio: number, duracao: number): PartesDoHorario {
  const fim = inicio + duracao;
  if (fim <= MINUTOS_NO_DIA) {
    return { noDia: { inicio, fim }, naManha: null };
  }
  return {
    noDia: { inicio, fim: MINUTOS_NO_DIA },
    naManha: { inicio: 0, fim: fim - MINUTOS_NO_DIA },
  };
}

/**
 * O trecho que o bloco ocupa na grade: o do horário, mas nunca mais baixo
 * que `MINUTOS_MINIMOS_BLOCO`, para caber o título; e cortado à meia-noite
 * (a tarefa das 23:45 fica com um bloco mais curto, mas no lugar certo). É
 * também o que conta no lado a lado (`disporLadoALado`).
 */
export function intervaloDesenhado({ inicio, fim }: Intervalo): Intervalo {
  return {
    inicio,
    fim: Math.min(Math.max(fim, inicio + MINUTOS_MINIMOS_BLOCO), MINUTOS_NO_DIA),
  };
}

/**
 * Onde a grade começa rolada: a hora atual um pouco abaixo do topo, como no
 * Google. `alturaTotal` é a altura das 24 horas, em px.
 */
export function rolagemInicial(minutosAgora: number, alturaTotal: number): number {
  const minutosNoTopo = Math.max(0, minutosAgora - MINUTOS_ACIMA_NA_ROLAGEM);
  return (minutosNoTopo / MINUTOS_NO_DIA) * alturaTotal;
}

/**
 * O minuto do dia sob um ponto da coluna, a `y` px do topo dela (a coluna tem
 * `altura` px para as 24 horas), entre 0 e 1439.
 */
export function minutoNaColuna(y: number, altura: number): number {
  const minuto = Math.floor((y / altura) * MINUTOS_NO_DIA);
  return Math.min(Math.max(minuto, 0), MINUTOS_NO_DIA - 1);
}

/**
 * O começo do trecho de `MINUTOS_TRECHO_CLIQUE` que contém `minutos`: o
 * clique num horário vazio cria a tarefa ali, como no Google (15:40 → 15:30).
 */
export function inicioDoTrecho(minutos: number): number {
  return Math.floor(minutos / MINUTOS_TRECHO_CLIQUE) * MINUTOS_TRECHO_CLIQUE;
}
