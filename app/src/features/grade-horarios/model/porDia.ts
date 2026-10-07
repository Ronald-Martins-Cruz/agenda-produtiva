import type { Ocorrencia } from "@/entities/ocorrencia";
import type { DataCivil } from "@/shared/lib/data-civil";

import { disporLadoALado, type Disposicao } from "./colunas";
import { intervaloDoBloco, type Intervalo } from "./horario";

/** Uma tarefa com hora já posicionada na coluna do dia. */
export type Bloco = Intervalo & Disposicao & { ocorrencia: Ocorrencia };

/** As tarefas de um dia: as sem hora (faixa) e as com hora (blocos). */
export type TarefasDoDia = {
  semHora: readonly Ocorrencia[];
  blocos: readonly Bloco[];
};

/**
 * Separa as ocorrências por dia, mantendo a ordem da API, e dispõe os blocos
 * de cada dia lado a lado (`disporLadoALado`).
 */
export function separarPorDia(
  ocorrencias: readonly Ocorrencia[],
): ReadonlyMap<DataCivil, TarefasDoDia> {
  const semHora = new Map<DataCivil, Ocorrencia[]>();
  const comHora = new Map<DataCivil, (Intervalo & { ocorrencia: Ocorrencia })[]>();

  for (const ocorrencia of ocorrencias) {
    const minutos = ocorrencia.minutos;
    if (minutos === null) {
      const lista = semHora.get(ocorrencia.data) ?? [];
      lista.push(ocorrencia);
      semHora.set(ocorrencia.data, lista);
    } else {
      const lista = comHora.get(ocorrencia.data) ?? [];
      lista.push({ ...intervaloDoBloco(minutos), ocorrencia });
      comHora.set(ocorrencia.data, lista);
    }
  }

  const porDia = new Map<DataCivil, TarefasDoDia>();
  for (const dia of new Set([...semHora.keys(), ...comHora.keys()])) {
    porDia.set(dia, {
      semHora: semHora.get(dia) ?? [],
      blocos: disporLadoALado(comHora.get(dia) ?? []),
    });
  }
  return porDia;
}
