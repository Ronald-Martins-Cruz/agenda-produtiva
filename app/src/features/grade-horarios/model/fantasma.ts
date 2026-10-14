import { duracaoDoHorario, type Rascunho } from "@/entities/tarefa";
import { DURACAO_PADRAO_MINUTOS } from "@/shared/config/constantes";
import { somarDias, type DataCivil } from "@/shared/lib/data-civil";
import { minutosDaHora } from "@/shared/lib/hora";

import { intervaloDesenhado, partesDoHorario, type Intervalo } from "./horario";

/**
 * O trecho que o fantasma da criação (a tarefa com hora sendo criada) ocupa
 * na coluna de `dia`, ou `null` se ele não cai nela. Ele vai da hora do
 * rascunho até o término digitado (fase 25; o popover abre com 1 h, 15:40 →
 * 15:30 – 16:30); com o término incompleto, até `DURACAO_PADRAO_MINUTOS`
 * depois. Passando da meia-noite, continua na manhã do dia seguinte, como a
 * tarefa gravada.
 */
export function trechoDoFantasma(
  rascunho: Rascunho,
  dia: DataCivil,
): Intervalo | null {
  if (rascunho.hora === null) {
    return null;
  }
  const duracao =
    rascunho.horaFim === null
      ? DURACAO_PADRAO_MINUTOS
      : (duracaoDoHorario(rascunho.hora, rascunho.horaFim) ?? DURACAO_PADRAO_MINUTOS);
  const { noDia, naManha } = partesDoHorario(minutosDaHora(rascunho.hora), duracao);
  if (rascunho.data === dia) {
    return intervaloDesenhado(noDia);
  }
  if (naManha !== null && somarDias(rascunho.data, 1) === dia) {
    return intervaloDesenhado(naManha);
  }
  return null;
}
