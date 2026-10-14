import type { Ocorrencia } from "@/entities/ocorrencia";
import { somarDias, type DataCivil } from "@/shared/lib/data-civil";

import { disporLadoALado, type Disposicao } from "./colunas";
import { intervaloDesenhado, partesDoHorario, type Intervalo } from "./horario";

/**
 * O que o bloco desenha: a tarefa inteira; ou, na que atravessa a meia-noite,
 * a noite (do início às 24:00, na coluna do dia dela) ou a manhã (de 00:00 ao
 * término, na coluna do dia seguinte).
 */
export type ParteDoBloco = "inteira" | "noite" | "manha";

/** Uma tarefa com hora já posicionada na coluna do dia (o trecho desenhado). */
export type Bloco = Intervalo &
  Disposicao & { ocorrencia: Ocorrencia; parte: ParteDoBloco };

/** As tarefas de um dia: as sem hora (faixa) e as com hora (blocos). */
export type TarefasDoDia = {
  semHora: readonly Ocorrencia[];
  blocos: readonly Bloco[];
};

type BlocoSemDisposicao = Omit<Bloco, keyof Disposicao>;

/**
 * Separa as ocorrências por dia, mantendo a ordem da API, e dispõe os blocos
 * de cada dia lado a lado (`disporLadoALado`), pelo trecho desenhado. A que
 * atravessa a meia-noite vira dois blocos, a noite no dia dela e a manhã no
 * dia seguinte; a da véspera (handoff 21) só tem a manhã num dia da tela. Os
 * dias que não estão na tela são ignorados por quem lê o mapa.
 */
export function separarPorDia(
  ocorrencias: readonly Ocorrencia[],
): ReadonlyMap<DataCivil, TarefasDoDia> {
  const semHora = new Map<DataCivil, Ocorrencia[]>();
  const comHora = new Map<DataCivil, BlocoSemDisposicao[]>();
  const juntar = <T>(mapa: Map<DataCivil, T[]>, dia: DataCivil, item: T): void => {
    const lista = mapa.get(dia) ?? [];
    lista.push(item);
    mapa.set(dia, lista);
  };

  for (const ocorrencia of ocorrencias) {
    const inicio = ocorrencia.minutos;
    if (inicio === null) {
      juntar(semHora, ocorrencia.data, ocorrencia);
      continue;
    }
    const { noDia, naManha } = partesDoHorario(inicio, ocorrencia.duracao ?? 0);
    juntar(comHora, ocorrencia.data, {
      ...intervaloDesenhado(noDia),
      ocorrencia,
      parte: naManha === null ? "inteira" : "noite",
    });
    if (naManha !== null) {
      juntar(comHora, somarDias(ocorrencia.data, 1), {
        ...intervaloDesenhado(naManha),
        ocorrencia,
        parte: "manha",
      });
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
