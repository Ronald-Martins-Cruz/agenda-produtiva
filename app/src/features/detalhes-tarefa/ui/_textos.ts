import type { Ocorrencia } from "@/entities/ocorrencia";
import { textoDoHorario } from "@/entities/tarefa";
import {
  dataPorExtenso,
  diaDaSemanaDiaEMes,
  partesDe,
  type DataCivil,
} from "@/shared/lib/data-civil";
import { textoDaDuracao } from "@/shared/lib/duracao";

/**
 * A data e o horário no formato do Google: "terça-feira, 6 de outubro ·
 * 14:00 – 16:30"; "quarta-feira, 24 de junho · 23:00 – 07:00 (dia seguinte)"
 * quando atravessa a meia-noite (`textoDoHorario`). A data é a do início,
 * também quando os detalhes foram abertos pela parte da manhã. Com o ano só
 * quando não é o de hoje ("terça-feira, 5 de janeiro de 2027"). Sem hora, a
 * data e a duração da de dia inteiro, no formato da Análise ("terça-feira, 6
 * de outubro · 2 h", fase 56), ou só a data, sem duração.
 */
export function textoDaData(ocorrencia: Ocorrencia, hoje: DataCivil): string {
  const mesmoAno = partesDe(ocorrencia.data).ano === partesDe(hoje).ano;
  const dia = mesmoAno
    ? diaDaSemanaDiaEMes(ocorrencia.data)
    : dataPorExtenso(ocorrencia.data);
  if (ocorrencia.hora !== null) {
    return `${dia} · ${textoDoHorario(ocorrencia.hora, ocorrencia.horaFim)}`;
  }
  return ocorrencia.duracaoMinutos === null
    ? dia
    : `${dia} · ${textoDaDuracao(ocorrencia.duracaoMinutos)}`;
}
