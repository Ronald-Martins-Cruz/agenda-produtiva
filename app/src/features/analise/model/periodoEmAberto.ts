import type { Analise } from "@/entities/analise";
import { intervaloDaAnalise, type PeriodoAnalise } from "@/entities/visao";
import { comparar, type DataCivil } from "@/shared/lib/data-civil";

/**
 * Diz se o período ainda não terminou — porque a data final é hoje ou futura,
 * ou porque alguma tarefa do último dia (que atravessa a meia-noite) ainda
 * está em andamento e ficou fora do que conta. Nesse caso, o planejado do
 * período e o que já terminou podem divergir, e a tabela mostra os dois.
 */
export function periodoEmAberto(
  periodo: PeriodoAnalise,
  hoje: DataCivil,
  analise: Analise,
): boolean {
  const { fim } = intervaloDaAnalise(periodo);
  return (
    comparar(fim, hoje) >= 0 ||
    analise.total.pontos.planejado !== analise.total.pontos.contam
  );
}
