import type { DataCivil } from "@/shared/lib/data-civil";

import type { Repeticao } from "./Repeticao";

/**
 * O escopo de uma alteração numa ocorrência de série (design §3.1): "Esta
 * tarefa", "Esta e as seguintes" ou "Todas as tarefas". O app só pergunta e
 * manda à API; a regra de cada escopo mora lá.
 */
export type Escopo = "esta" | "seguintes" | "todas";

/** Os três escopos, na ordem em que o diálogo os oferece. */
export const ESCOPOS: readonly Escopo[] = ["esta", "seguintes", "todas"];

/** O que o diálogo de escopo devolve: o escopo escolhido ou "cancelado". */
export type RespostaEscopo = Escopo | "cancelado";

/** Onde uma tarefa começa: o dia e a hora ("HH:mm"), ou `null` (dia inteiro). */
export type InicioTarefa = { data: DataCivil; hora: string | null };

/**
 * A tarefa que está sendo criada, como as grades a desenham (o bloco
 * fantasma, design §5.5): onde ela vai ficar, até quando (`horaFim`, o
 * término digitado, ou `null` sem hora ou enquanto ele está incompleto) e o
 * título digitado até agora.
 */
export type Rascunho = InicioTarefa & { horaFim: string | null; titulo: string };

/**
 * O corpo de `POST /tarefas`: uma avulsa, ou uma série com a `repeticao`
 * (fase 13, a página completa). `horaFim` é o término, que vai sempre que há
 * hora (fase 25); sem hora, `null`. `duracaoMinutos` é a duração da de dia
 * inteiro (fase 56), `null` sem ela e com hora. `categoriaId` é obrigatória
 * (fase 27).
 */
export type DadosNovaTarefa = InicioTarefa & {
  horaFim: string | null;
  duracaoMinutos: number | null;
  titulo: string;
  descricao: string;
  peso: number;
  categoriaId: number;
  repeticao?: Repeticao | null;
};

/** A ocorrência de série que uma conclusão ou exclusão endereça. */
export type AlvoOcorrencia = { tarefaId: number; dataOriginal: DataCivil | null };
