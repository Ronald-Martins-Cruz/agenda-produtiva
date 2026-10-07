import { Ocorrencia } from "@/entities/ocorrencia";
import type { InicioTarefa } from "@/entities/tarefa";

/** Uma ocorrência solta num lugar novo, esperando a API (ou o escopo). */
export type Movimento = { ocorrencia: Ocorrencia; destino: InicioTarefa };

/**
 * As ocorrências como a tela as mostra enquanto um movimento espera: a
 * movida já no destino (a atualização otimista). Quando a API responde, a
 * lista recarregada manda; o destino não é conferido contra ela, porque com
 * "todas" a regra anda a partir do início da série (handoff 05).
 */
export function comMovimento(
  ocorrencias: readonly Ocorrencia[],
  movimento: Movimento | null,
): readonly Ocorrencia[] {
  if (movimento === null) {
    return ocorrencias;
  }
  const { ocorrencia, destino } = movimento;
  return ocorrencias.map((atual) =>
    atual.chave === ocorrencia.chave
      ? new Ocorrencia(
          atual.tarefaId,
          atual.dataOriginal,
          destino.data,
          destino.hora,
          atual.titulo,
          atual.descricao,
          atual.peso,
          atual.concluida,
          atual.repetida,
        )
      : atual,
  );
}
