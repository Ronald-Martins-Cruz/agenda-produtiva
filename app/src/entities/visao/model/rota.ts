import { dePartes, partesDe, type DataCivil } from "@/shared/lib/data-civil";

import { ehDataExibivel } from "./limites";
import type { Visao } from "./Visao";

/** `/semana/2026/10/6`: visão, ano, mês e dia, sem zeros à esquerda. */
export function caminhoDaVisao(visao: Visao, data: DataCivil): string {
  const { ano, mes, dia } = partesDe(data);
  return `/${visao}/${ano}/${mes}/${dia}`;
}

export type SegmentosData = {
  ano?: string | undefined;
  mes?: string | undefined;
  dia?: string | undefined;
};

const SO_DIGITOS = /^\d{1,4}$/;

function numero(segmento: string | undefined): number | null {
  return segmento !== undefined && SO_DIGITOS.test(segmento)
    ? Number(segmento)
    : null;
}

/**
 * A data dos segmentos da URL, ou `null` se ela não existe (30/02, "abc") ou
 * se a tela dela sairia do intervalo do `DataCivil` (ver `ehDataExibivel`).
 */
export function dataDosSegmentos(segmentos: SegmentosData): DataCivil | null {
  const ano = numero(segmentos.ano);
  const mes = numero(segmentos.mes);
  const dia = numero(segmentos.dia);
  if (ano === null || mes === null || dia === null) {
    return null;
  }
  const data = dePartes({ ano, mes, dia });
  return data !== null && ehDataExibivel(data) ? data : null;
}
