import {
  diaMesEAno,
  mesAbreviado,
  mesAbreviadoEAno,
  mesEAno,
  mesmoMes,
  partesDe,
  type DataCivil,
} from "@/shared/lib/data-civil";

import { periodoDaVisao } from "../model/periodo";
import type { Visao } from "../model/Visao";

/**
 * O título do período no formato do Google:
 * - Dia: "6 de outubro de 2026";
 * - Mês, e Semana dentro de um mês: "outubro de 2026";
 * - Semana entre dois meses: "set. – out. de 2026";
 * - Semana entre dois anos: "dez. de 2026 – jan. de 2027".
 */
export function tituloDoPeriodo(visao: Visao, data: DataCivil): string {
  switch (visao) {
    case "dia":
      return diaMesEAno(data);
    case "mes":
      return mesEAno(data);
    case "semana":
      return tituloDaSemana(data);
  }
}

function tituloDaSemana(data: DataCivil): string {
  const { inicio, fim } = periodoDaVisao("semana", data);
  if (mesmoMes(inicio, fim)) {
    return mesEAno(inicio);
  }
  if (partesDe(inicio).ano === partesDe(fim).ano) {
    return `${mesAbreviado(inicio)} – ${mesAbreviadoEAno(fim)}`;
  }
  return `${mesAbreviadoEAno(inicio)} – ${mesAbreviadoEAno(fim)}`;
}
