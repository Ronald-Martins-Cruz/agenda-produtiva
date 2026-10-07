import type { DataCivil } from "@/shared/lib/data-civil";

import type { Repeticao } from "./Repeticao";

/**
 * Os campos que um `PATCH /tarefas/:id` muda (fase 13). Vai **só o que o
 * usuário mudou** (emenda da fase 05): a API mede o deslocamento da série a
 * partir da `dataOriginal`, então `data` vai só quando a data mudou, e
 * `repeticao` só quando a regra mudou (`null` tira a repetição). `hora: null`
 * é "dia inteiro". Sem campo nenhum, não há o que salvar.
 */
export type MudancasTarefa = {
  titulo?: string;
  descricao?: string;
  data?: DataCivil;
  hora?: string | null;
  peso?: number;
  repeticao?: Repeticao | null;
};
