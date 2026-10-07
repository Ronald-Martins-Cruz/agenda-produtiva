import {
  MINUTOS_ACIMA_NA_ROLAGEM,
  MINUTOS_BLOCO_TAREFA,
  MINUTOS_TRECHO_CLIQUE,
} from "@/shared/config/constantes";

export const HORAS_NO_DIA = 24;
export const MINUTOS_NA_HORA = 60;
export const MINUTOS_NO_DIA = HORAS_NO_DIA * MINUTOS_NA_HORA;

/** Um trecho do dia em minutos, semiaberto: de `inicio` até antes de `fim`. */
export type Intervalo = { inicio: number; fim: number };

/**
 * O trecho que o bloco de uma tarefa ocupa na grade: altura fixa a partir da
 * hora dela, cortada à meia-noite (a tarefa das 23:45 fica com um bloco mais
 * curto, mas no lugar certo).
 */
export function intervaloDoBloco(minutos: number): Intervalo {
  return {
    inicio: minutos,
    fim: Math.min(minutos + MINUTOS_BLOCO_TAREFA, MINUTOS_NO_DIA),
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
