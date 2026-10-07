import type { InicioTarefa } from "@/entities/tarefa";
import { PASSO_ARRASTE_MINUTOS } from "@/shared/config/constantes";
import type { DataCivil } from "@/shared/lib/data-civil";
import { horaDosMinutos } from "@/shared/lib/hora";

const MINUTOS_NO_DIA = 24 * 60;
const PASSOS_NO_DIA = MINUTOS_NO_DIA / PASSO_ARRASTE_MINUTOS;

/**
 * Onde uma tarefa pode ser solta (design §5.8): a coluna de horários de um
 * dia ("grade"), a célula da faixa "dia inteiro" ("faixa") ou a célula do Mês
 * ("mes").
 */
export type TipoAlvo = "grade" | "faixa" | "mes";

export type AlvoArraste = { tipo: TipoAlvo; data: DataCivil };

/**
 * As medidas no momento de soltar, em px da janela: onde está o ponteiro, a
 * que distância do topo da tarefa ele a pegou e onde está o alvo. A coluna
 * de horários vale 24 horas da altura dela.
 */
export type MedidasDoArraste = {
  ponteiroY: number;
  /** A distância do ponteiro ao topo da tarefa, no `pointerdown`. */
  pega: number;
  topoDoAlvo: number;
  alturaDoAlvo: number;
};

/**
 * O minuto em que a tarefa fica na coluna de horários, num passo de
 * `PASSO_ARRASTE_MINUTOS`, entre 00:00 e o último passo do dia:
 * - vinda da grade (tem hora), o passo mais perto do topo do bloco
 *   arrastado. É absoluto, medido contra a coluna de destino, e por isso
 *   resiste à rolagem e põe no passo uma tarefa fora dele (10:07);
 * - vinda da faixa (sem hora), o passo sob o ponteiro.
 */
function minutosNaGrade(origem: InicioTarefa, medidas: MedidasDoArraste): number {
  const pxPorPasso = medidas.alturaDoAlvo / PASSOS_NO_DIA;
  const passos =
    origem.hora === null
      ? Math.floor((medidas.ponteiroY - medidas.topoDoAlvo) / pxPorPasso)
      : Math.round(
          (medidas.ponteiroY - medidas.pega - medidas.topoDoAlvo) / pxPorPasso,
        );
  const minutos = passos * PASSO_ARRASTE_MINUTOS;
  return Math.min(Math.max(minutos, 0), MINUTOS_NO_DIA - PASSO_ARRASTE_MINUTOS);
}

/**
 * Para onde vai a tarefa que estava em `origem` e foi solta em `alvo`
 * (design §5.8): na grade, o dia da coluna e a hora do passo; na faixa, o dia
 * sem hora; no Mês, o dia, mantendo a hora.
 */
export function destinoDoArraste(
  origem: InicioTarefa,
  alvo: AlvoArraste,
  medidas: MedidasDoArraste,
): InicioTarefa {
  switch (alvo.tipo) {
    case "faixa":
      return { data: alvo.data, hora: null };
    case "mes":
      return { data: alvo.data, hora: origem.hora };
    case "grade":
      return {
        data: alvo.data,
        hora: horaDosMinutos(minutosNaGrade(origem, medidas)),
      };
  }
}

/** Soltar no mesmo dia e na mesma hora não muda nada (nem chama a API). */
export function mesmoLugar(origem: InicioTarefa, destino: InicioTarefa): boolean {
  return origem.data === destino.data && origem.hora === destino.hora;
}

/** O que muda ao mover: o corpo do `PATCH`. */
export type MudancasDoMovimento = { data?: DataCivil; hora?: string | null };

/**
 * O corpo do `PATCH` de mover: só o que mudou. A `data` vai só quando o dia
 * muda, porque a API anda a série por `data − dataOriginal` (handoff 05).
 */
export function mudancasDoMovimento(
  origem: InicioTarefa,
  destino: InicioTarefa,
): MudancasDoMovimento {
  return {
    ...(origem.data === destino.data ? {} : { data: destino.data }),
    ...(origem.hora === destino.hora ? {} : { hora: destino.hora }),
  };
}
