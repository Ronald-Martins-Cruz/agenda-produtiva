import type { DataCivil } from "@/shared/lib/data-civil";

import type { Repeticao } from "./Repeticao";

/**
 * Os campos que um `PATCH /tarefas/:id` muda (fase 13). Vai **só o que o
 * usuário mudou** (emenda da fase 05): a API mede o deslocamento da série a
 * partir da `dataOriginal`, então `data` vai só quando a data mudou, e
 * `repeticao` só quando a regra mudou (`null` tira a repetição). `hora: null`
 * é "dia inteiro". A `hora` e o `horaFim` (o término) vão juntos quando
 * qualquer um dos dois mudou (fase 25, handoff 21): só o término, com "Esta e
 * as seguintes" ou "Todas", juntaria a hora da série ao término da
 * ocorrência. A `duracaoMinutos` (a da de dia inteiro, fase 56) vai com
 * eles: a hora, o término e a duração vão os três juntos quando qualquer um
 * mudou, para a hora da série não se juntar à duração (handoff 53). A
 * `categoriaId` vai só quando mudou (fase 27): com "Esta e as
 * seguintes" e "Todas", a que não vai é a da série. Sem campo nenhum, não há
 * o que salvar.
 */
export type MudancasTarefa = {
  titulo?: string;
  descricao?: string;
  data?: DataCivil;
  hora?: string | null;
  horaFim?: string | null;
  duracaoMinutos?: number | null;
  peso?: number;
  categoriaId?: number;
  repeticao?: Repeticao | null;
};
