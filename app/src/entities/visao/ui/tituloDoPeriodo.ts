import {
  diaMesEAno,
  mesAbreviado,
  mesAbreviadoEAno,
  mesEAno,
  mesmoMes,
  numeroDoDia,
  partesDe,
  type DataCivil,
} from "@/shared/lib/data-civil";

import { periodoDaVisao } from "../model/periodo";
import type { Visao } from "../model/Visao";

/**
 * O título do período no formato do Google:
 * - Dia: "6 de outubro de 2026";
 * - Semana dentro de um mês: "outubro de 2026";
 * - Semana entre dois meses: "set. – out. de 2026";
 * - Semana entre dois anos: "dez. de 2026 – jan. de 2027".
 */
export function tituloDoPeriodo(visao: Visao, data: DataCivil): string {
  switch (visao) {
    case "dia":
      return diaMesEAno(data);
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

/**
 * O título do período no cabeçalho compacto (o celular), com o mês
 * abreviado:
 * - Dia: "6 de out. de 2026";
 * - Semana dentro de um mês: "out. de 2026";
 * - Semana entre dois meses ou dois anos: como o longo ("set. – out. de
 *   2026", "dez. de 2026 – jan. de 2027").
 */
export function tituloCurtoDoPeriodo(visao: Visao, data: DataCivil): string {
  switch (visao) {
    case "dia":
      return `${numeroDoDia(data)} de ${mesAbreviadoEAno(data)}`;
    case "semana":
      return tituloCurtoDaSemana(data);
  }
}

function tituloCurtoDaSemana(data: DataCivil): string {
  const { inicio, fim } = periodoDaVisao("semana", data);
  return mesmoMes(inicio, fim) ? mesAbreviadoEAno(inicio) : tituloDaSemana(data);
}
