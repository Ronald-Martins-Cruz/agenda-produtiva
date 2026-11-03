import { Ocorrencia } from "@/entities/ocorrencia";
import type { InicioTarefa } from "@/entities/tarefa";
import {
  DURACAO_PADRAO_MINUTOS,
  MINUTOS_MINIMOS_BLOCO,
} from "@/shared/config/constantes";
import { horaDosMinutos, minutosDaHora } from "@/shared/lib/hora";

const MINUTOS_NO_DIA = 24 * 60;

/** Uma ocorrência solta num lugar novo, esperando a API (ou o escopo). */
export type Movimento = { ocorrencia: Ocorrencia; destino: InicioTarefa };

/**
 * Os minutos que a ocorrência ocupa ao chegar à grade: a duração dela (a da
 * de dia inteiro, que ela guardou na faixa, fase 56), ou, vinda da faixa sem
 * duração, `DURACAO_PADRAO_MINUTOS`. É o que a API grava ao mover (handoffs
 * 21 e 53); aqui serve só para desenhar o fantasma e a atualização otimista.
 */
function duracaoNaGrade(ocorrencia: Ocorrencia): number {
  return ocorrencia.duracao ?? DURACAO_PADRAO_MINUTOS;
}

/**
 * A altura, em px, do bloco que anda sobre uma coluna de horários de
 * `alturaDaColuna` px (as 24 horas): a duração inteira da tarefa (também a
 * da que atravessa a meia-noite, pega pela noite), no mínimo
 * `MINUTOS_MINIMOS_BLOCO`, como os blocos da grade.
 */
export function alturaNaColuna(ocorrencia: Ocorrencia, alturaDaColuna: number): number {
  const minutos = Math.max(duracaoNaGrade(ocorrencia), MINUTOS_MINIMOS_BLOCO);
  return (minutos / MINUTOS_NO_DIA) * alturaDaColuna;
}

/** O término desenhado no destino: sem hora, nenhum; com hora, a hora mais a duração. */
function terminoNoDestino(ocorrencia: Ocorrencia, hora: string | null): string | null {
  if (hora === null) {
    return null;
  }
  return horaDosMinutos(
    (minutosDaHora(hora) + duracaoNaGrade(ocorrencia)) % MINUTOS_NO_DIA,
  );
}

/**
 * As ocorrências como a tela as mostra enquanto um movimento espera: a
 * movida já no destino (a atualização otimista), com a duração que a API vai
 * manter. Quando a API responde, a lista recarregada manda; o destino não é
 * conferido contra ela, porque com "todas" a regra anda a partir do início
 * da série (handoff 05).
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
          terminoNoDestino(atual, destino.hora),
          // Na faixa, a duração que ela leva (a API a guarda); na grade, nenhuma.
          destino.hora === null ? atual.duracao : null,
          atual.titulo,
          atual.descricao,
          atual.peso,
          atual.categoriaId,
          atual.concluida,
          atual.naoFeita,
          atual.minutosRealizados,
          atual.repetida,
          atual.origemBacklog,
        )
      : atual,
  );
}
