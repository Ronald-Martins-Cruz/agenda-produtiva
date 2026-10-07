import type { Ocorrencia } from "@/entities/ocorrencia";

/**
 * A página de edição de uma tarefa (fase 13): `/tarefas/:id/editar`; numa
 * ocorrência de série, com `?data=<data original>`, a que identifica a
 * ocorrência (mesmo movida).
 */
export function caminhoDaEdicao(ocorrencia: Ocorrencia): string {
  const caminho = `/tarefas/${String(ocorrencia.tarefaId)}/editar`;
  if (ocorrencia.dataOriginal === null) {
    return caminho;
  }
  const consulta = new URLSearchParams({ data: ocorrencia.dataOriginal });
  return `${caminho}?${consulta.toString()}`;
}
