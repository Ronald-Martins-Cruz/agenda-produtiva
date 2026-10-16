import type { ReactNode } from "react";

import type { AoAlternarSituacao } from "./AoAlternarSituacao";
import { useAlternarSituacao } from "./_useAlternarSituacao";

type PropsAlternarSituacao = {
  /** As grades, que recebem o clique no ícone das tarefas. */
  children: (aoAlternar: AoAlternarSituacao) => ReactNode;
};

/**
 * Alternar a situação de uma tarefa pelo ícone dela nas grades (ajuste da
 * v2.1), sem abrir os detalhes: a pendente vai a concluída, a concluída a
 * "Não fiz" e a "Não fiz" de volta a pendente. Envolve a grade da visão e
 * lhe dá o clique. Precisa estar dentro do `ProvedorOcorrencias` e do
 * `ProvedorAlteracoes`.
 */
export function AlternarSituacao({ children }: PropsAlternarSituacao) {
  return <>{children(useAlternarSituacao())}</>;
}
