import { partesDe, type DataCivil } from "./DataCivil";

/**
 * Textos de data em pt-BR, tirados do `Intl`. A data civil vira um instante
 * em UTC só aqui dentro, e é formatada também em UTC, para o fuso do
 * navegador nunca mudar o dia.
 */
const IDIOMA = "pt-BR";

function formatador(
  opcoes: Intl.DateTimeFormatOptions,
): (data: DataCivil) => string {
  const intl = new Intl.DateTimeFormat(IDIOMA, { ...opcoes, timeZone: "UTC" });
  return (data) => {
    const { ano, mes, dia } = partesDe(data);
    const instante = new Date(0);
    instante.setUTCFullYear(ano, mes - 1, dia);
    return intl.format(instante);
  };
}

/** "outubro de 2026" */
export const mesEAno = formatador({ month: "long", year: "numeric" });
/** "out." */
export const mesAbreviado = formatador({ month: "short" });
/** "out. de 2026" */
export const mesAbreviadoEAno = formatador({ month: "short", year: "numeric" });
/** "6 de outubro de 2026" */
export const diaMesEAno = formatador({
  day: "numeric",
  month: "long",
  year: "numeric",
});
/** "terça-feira, 6 de outubro de 2026" */
export const dataPorExtenso = formatador({ dateStyle: "full" });
/** "6 de outubro" (sem o ano) */
export const diaEMes = formatador({ day: "numeric", month: "long" });
/** "terça-feira, 6 de outubro" (sem o ano) */
export const diaDaSemanaDiaEMes = formatador({
  weekday: "long",
  day: "numeric",
  month: "long",
});
/** "ter." */
export const diaDaSemanaAbreviado = formatador({ weekday: "short" });
/** "terça-feira" */
export const diaDaSemanaPorExtenso = formatador({ weekday: "long" });
/** "T" */
export const inicialDoDiaDaSemana = formatador({ weekday: "narrow" });

/** "6" */
export function numeroDoDia(data: DataCivil): string {
  return String(partesDe(data).dia);
}
