import {
  mesAbreviado,
  mesAbreviadoEAno,
  mesEAno,
  mesmoMes,
  numeroDoDia,
  partesDe,
  type DataCivil,
} from "@/shared/lib/data-civil";

import type { Periodo } from "../model/periodo";
import {
  intervaloDaAnalise,
  type PeriodoAnalise,
} from "../model/periodoDaAnalise";

/** "2026" */
function ano(data: DataCivil): string {
  return String(partesDe(data).ano);
}

function mesmoAno(a: DataCivil, b: DataCivil): boolean {
  return partesDe(a).ano === partesDe(b).ano;
}

/**
 * O título do período da Análise no cabeçalho, no formato do Google:
 * - Semana e Personalizado: "4 – 10 de out. de 2026", "27 de set. – 3 de
 *   out. de 2026", "28 de dez. de 2025 – 3 de jan. de 2026" e, num dia só,
 *   "6 de out. de 2026";
 * - Mês: "outubro de 2026";
 * - Ano: "2026".
 */
export function tituloDaAnalise(periodo: PeriodoAnalise): string {
  switch (periodo.tipo) {
    case "mes":
      return mesEAno(periodo.data);
    case "ano":
      return ano(periodo.data);
    case "semana":
    case "personalizado":
      return tituloDoIntervalo(intervaloDaAnalise(periodo));
  }
}

function tituloDoIntervalo({ inicio, fim }: Periodo): string {
  const ultimo = `${numeroDoDia(fim)} de ${mesAbreviadoEAno(fim)}`;
  if (inicio === fim) {
    return ultimo;
  }
  if (mesmoMes(inicio, fim)) {
    return `${numeroDoDia(inicio)} – ${ultimo}`;
  }
  if (mesmoAno(inicio, fim)) {
    return `${numeroDoDia(inicio)} de ${mesAbreviado(inicio)} – ${ultimo}`;
  }
  return `${numeroDoDia(inicio)} de ${mesAbreviadoEAno(inicio)} – ${ultimo}`;
}

/**
 * O período em poucas letras, para o rótulo de cada número da Análise
 * ("Planejado · 4–10 out."):
 * - Semana e Personalizado: "4–10 out.", "27 set.–3 out.", "28 dez. 2025–3
 *   jan. 2026" e, num dia só, "6 out.";
 * - Mês: "out. 2026";
 * - Ano: "2026".
 */
export function periodoCurtoDaAnalise(periodo: PeriodoAnalise): string {
  switch (periodo.tipo) {
    case "mes":
      return `${mesAbreviado(periodo.data)} ${ano(periodo.data)}`;
    case "ano":
      return ano(periodo.data);
    case "semana":
    case "personalizado":
      return intervaloCurto(intervaloDaAnalise(periodo));
  }
}

function intervaloCurto({ inicio, fim }: Periodo): string {
  const diaEMes = (data: DataCivil): string =>
    `${numeroDoDia(data)} ${mesAbreviado(data)}`;
  if (inicio === fim) {
    return diaEMes(fim);
  }
  if (mesmoMes(inicio, fim)) {
    return `${numeroDoDia(inicio)}–${diaEMes(fim)}`;
  }
  if (mesmoAno(inicio, fim)) {
    return `${diaEMes(inicio)}–${diaEMes(fim)}`;
  }
  return `${diaEMes(inicio)} ${ano(inicio)}–${diaEMes(fim)} ${ano(fim)}`;
}
