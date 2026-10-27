import type { Ocorrencia } from "@/entities/ocorrencia";
import { somarDias, type DataCivil } from "@/shared/lib/data-civil";

import { disporLadoALado, type Disposicao } from "./colunas";
import { gruposQueSeJuntam } from "./grupos";
import { intervaloDesenhado, partesDoHorario, type Intervalo } from "./horario";

/**
 * O que o bloco desenha: a tarefa inteira; ou, na que atravessa a meia-noite,
 * a noite (do início às 24:00, na coluna do dia dela) ou a manhã (de 00:00 ao
 * término, na coluna do dia seguinte).
 */
export type ParteDoBloco = "inteira" | "noite" | "manha";

/** Uma tarefa com hora na coluna do dia (o trecho desenhado). */
type DeTarefa = Intervalo & {
  tipo: "tarefa";
  ocorrencia: Ocorrencia;
  parte: ParteDoBloco;
};

/**
 * Um grupo de tarefas que viram um bloco só (ajuste da v2.1,
 * `gruposQueSeJuntam`), na ordem do início, desenhado do início da primeira
 * ao fim do desenho que vai mais longe. `hora` é o início da primeira, e
 * `horaFim`, o término da que termina por último.
 */
type Agrupado = Intervalo & {
  tipo: "grupo";
  ocorrencias: readonly [Ocorrencia, ...Ocorrencia[]];
  hora: string | null;
  horaFim: string | null;
};

/** Uma tarefa com hora já posicionada na coluna do dia. */
export type BlocoDeTarefa = DeTarefa & Disposicao;

/** O bloco agrupado já posicionado na coluna do dia. */
export type BlocoAgrupado = Agrupado & Disposicao;

/** O que a coluna do dia desenha: uma tarefa ou um grupo delas. */
export type Bloco = BlocoDeTarefa | BlocoAgrupado;

/** As tarefas de um dia: as sem hora (faixa) e as com hora (blocos). */
export type TarefasDoDia = {
  semHora: readonly Ocorrencia[];
  blocos: readonly Bloco[];
};

/**
 * Uma categoria pelo id, como `buscar` de `useCategorias` a devolve: na
 * subcategoria, com o `paiId` da categoria; `null` se ela não chegou.
 */
export type BuscarCategoria = (id: number) => { paiId: number | null } | null;

/** O trecho de uma tarefa na coluna do dia, antes de se juntar e de se dispor. */
type Trecho = Intervalo & {
  fimDoHorario: number;
  ocorrencia: Ocorrencia;
  parte: ParteDoBloco;
};

/** O trecho que termina por último, pelo término de verdade. */
function ultimoATerminar(trechos: readonly Trecho[]): Trecho | undefined {
  return trechos.reduce<Trecho | undefined>(
    (ultimo, trecho) =>
      ultimo === undefined || trecho.fimDoHorario > ultimo.fimDoHorario
        ? trecho
        : ultimo,
    undefined,
  );
}

/**
 * Junta os trechos de um dia em blocos (`gruposQueSeJuntam`): pela categoria
 * de topo (a da subcategoria é a do pai, por `buscar`; enquanto as
 * categorias não chegam, a do próprio id). As partes da que atravessa a
 * meia-noite não se juntam. Um grupo de um trecho só é o bloco da tarefa.
 */
function juntar(
  trechos: readonly Trecho[],
  buscar: BuscarCategoria,
): (DeTarefa | Agrupado)[] {
  const grupos = gruposQueSeJuntam(
    trechos.map((trecho) => ({
      ...trecho,
      categoria:
        buscar(trecho.ocorrencia.categoriaId)?.paiId ?? trecho.ocorrencia.categoriaId,
      juntavel: trecho.parte === "inteira",
    })),
  );
  return grupos.flatMap((indices): (DeTarefa | Agrupado)[] => {
    const doGrupo = indices.flatMap((indice) => trechos[indice] ?? []);
    const [primeiro, ...outros] = doGrupo;
    if (primeiro === undefined) {
      return [];
    }
    if (outros.length === 0) {
      const { inicio, fim, ocorrencia, parte } = primeiro;
      return [{ tipo: "tarefa", inicio, fim, ocorrencia, parte }];
    }
    return [
      {
        tipo: "grupo",
        inicio: primeiro.inicio,
        fim: Math.max(...doGrupo.map((trecho) => trecho.fim)),
        ocorrencias: [primeiro.ocorrencia, ...outros.map((trecho) => trecho.ocorrencia)],
        hora: primeiro.ocorrencia.hora,
        horaFim: ultimoATerminar(doGrupo)?.ocorrencia.horaFim ?? null,
      },
    ];
  });
}

/**
 * Separa as ocorrências por dia, mantendo a ordem da API, junta as que viram
 * um bloco só (`juntar`) e dispõe os blocos de cada dia lado a lado
 * (`disporLadoALado`), pelo trecho desenhado. A que atravessa a meia-noite
 * vira dois blocos, a noite no dia dela e a manhã no dia seguinte; a da
 * véspera (handoff 21) só tem a manhã num dia da tela. Os dias que não estão
 * na tela são ignorados por quem lê o mapa.
 */
export function separarPorDia(
  ocorrencias: readonly Ocorrencia[],
  buscar: BuscarCategoria,
): ReadonlyMap<DataCivil, TarefasDoDia> {
  const semHora = new Map<DataCivil, Ocorrencia[]>();
  const comHora = new Map<DataCivil, Trecho[]>();
  const guardar = <T>(mapa: Map<DataCivil, T[]>, dia: DataCivil, item: T): void => {
    const lista = mapa.get(dia) ?? [];
    lista.push(item);
    mapa.set(dia, lista);
  };

  for (const ocorrencia of ocorrencias) {
    const inicio = ocorrencia.minutos;
    if (inicio === null) {
      guardar(semHora, ocorrencia.data, ocorrencia);
      continue;
    }
    const { noDia, naManha } = partesDoHorario(inicio, ocorrencia.duracao ?? 0);
    guardar(comHora, ocorrencia.data, {
      ...intervaloDesenhado(noDia),
      fimDoHorario: noDia.fim,
      ocorrencia,
      parte: naManha === null ? "inteira" : "noite",
    });
    if (naManha !== null) {
      guardar(comHora, somarDias(ocorrencia.data, 1), {
        ...intervaloDesenhado(naManha),
        fimDoHorario: naManha.fim,
        ocorrencia,
        parte: "manha",
      });
    }
  }

  const porDia = new Map<DataCivil, TarefasDoDia>();
  for (const dia of new Set([...semHora.keys(), ...comHora.keys()])) {
    porDia.set(dia, {
      semHora: semHora.get(dia) ?? [],
      blocos: disporLadoALado(juntar(comHora.get(dia) ?? [], buscar)),
    });
  }
  return porDia;
}
