import type { Ocorrencia } from "@/entities/ocorrencia";
import { textoDoHorario } from "@/entities/tarefa";
import {
  dataPorExtenso,
  diaDaSemanaDiaEMes,
  partesDe,
  type DataCivil,
} from "@/shared/lib/data-civil";

/**
 * A data e o horário no formato do Google: "terça-feira, 6 de outubro ·
 * 14:00 – 16:30"; "quarta-feira, 24 de junho · 23:00 – 07:00 (dia seguinte)"
 * quando atravessa a meia-noite (`textoDoHorario`). A data é a do início,
 * também quando os detalhes foram abertos pela parte da manhã. Com o ano só
 * quando não é o de hoje ("terça-feira, 5 de janeiro de 2027"); sem hora, só
 * a data.
 */
export function textoDaData(ocorrencia: Ocorrencia, hoje: DataCivil): string {
  const mesmoAno = partesDe(ocorrencia.data).ano === partesDe(hoje).ano;
  const dia = mesmoAno
    ? diaDaSemanaDiaEMes(ocorrencia.data)
    : dataPorExtenso(ocorrencia.data);
  return ocorrencia.hora === null
    ? dia
    : `${dia} · ${textoDoHorario(ocorrencia.hora, ocorrencia.horaFim)}`;
}
