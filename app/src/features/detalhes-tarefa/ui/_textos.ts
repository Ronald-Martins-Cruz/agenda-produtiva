import type { Ocorrencia } from "@/entities/ocorrencia";
import {
  dataPorExtenso,
  diaDaSemanaDiaEMes,
  partesDe,
  type DataCivil,
} from "@/shared/lib/data-civil";

/**
 * A data e a hora no formato do Google: "terça-feira, 6 de outubro · 14:00";
 * com o ano só quando não é o de hoje ("terça-feira, 5 de janeiro de 2027");
 * sem hora, só a data.
 */
export function textoDaData(ocorrencia: Ocorrencia, hoje: DataCivil): string {
  const mesmoAno = partesDe(ocorrencia.data).ano === partesDe(hoje).ano;
  const dia = mesmoAno
    ? diaDaSemanaDiaEMes(ocorrencia.data)
    : dataPorExtenso(ocorrencia.data);
  return ocorrencia.hora === null ? dia : `${dia} · ${ocorrencia.hora}`;
}
