import type { Rascunho } from "@/entities/tarefa";
import { DURACAO_PADRAO_MINUTOS } from "@/shared/config/constantes";
import { somarDias, type DataCivil } from "@/shared/lib/data-civil";
import { minutosDaHora } from "@/shared/lib/hora";

import { intervaloDesenhado, partesDoHorario, type Intervalo } from "./horario";

/**
 * O trecho que o fantasma da criação (a tarefa com hora sendo criada) ocupa
 * na coluna de `dia`, ou `null` se ele não cai nela. Ele vai da hora do
 * rascunho até `DURACAO_PADRAO_MINUTOS` depois, que é o que a API grava sem
 * término (15:40 → 15:30 – 16:30); passando da meia-noite, continua na manhã
 * do dia seguinte, como a tarefa gravada.
 *
 * A duração mora só aqui: a fase 25 a troca pela do término digitado.
 */
export function trechoDoFantasma(
  rascunho: Rascunho,
  dia: DataCivil,
): Intervalo | null {
  if (rascunho.hora === null) {
    return null;
  }
  const { noDia, naManha } = partesDoHorario(
    minutosDaHora(rascunho.hora),
    DURACAO_PADRAO_MINUTOS,
  );
  if (rascunho.data === dia) {
    return intervaloDesenhado(noDia);
  }
  if (naManha !== null && somarDias(rascunho.data, 1) === dia) {
    return intervaloDesenhado(naManha);
  }
  return null;
}
