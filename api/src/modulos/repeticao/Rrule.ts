import { PRIMEIRO_DIA_SEMANA } from "../../config/constantes.js";
import { type DataCivil, diaAbsoluto, partesDoDiaAbsoluto } from "../data-civil/DataCivil.js";
import { esquemaRepeticao, type Repeticao } from "./ValidadorRepeticao.js";

/**
 * A repeticao gravada como RRULE (RFC 5545), num subconjunto fechado:
 * `FREQ`, `INTERVAL`, `BYDAY` (sem ordinal na semanal; `1TU`..`4TU` e `-1TU` na
 * mensal), `BYMONTHDAY` (mensal), `COUNT`, `UNTIL` (data, `AAAAMMDD`) e
 * `WKST=SU`. O dia do `BYMONTHDAY`, o dia da semana do `BYDAY` mensal e o dia e
 * o mes da anual vem da data de inicio, e por isso `paraRrule` a recebe.
 */

/** Indice = dia da semana (0 = domingo), como em `diaDaSemana`. */
const CODIGOS_DIA = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"] as const;

type Frequencia = Repeticao["frequencia"];

const FREQUENCIAS = {
  diaria: "DAILY",
  semanal: "WEEKLY",
  mensal: "MONTHLY",
  anual: "YEARLY",
} as const satisfies Record<Frequencia, string>;

const FREQUENCIA_DO_CODIGO = new Map<string, Frequencia>([
  ["DAILY", "diaria"],
  ["WEEKLY", "semanal"],
  ["MONTHLY", "mensal"],
  ["YEARLY", "anual"],
]);

const CHAVES = new Set(["FREQ", "INTERVAL", "BYDAY", "BYMONTHDAY", "COUNT", "UNTIL", "WKST"]);
const PARTE = /^([A-Z]+)=([A-Z0-9,+-]+)$/;
const NUMERO = /^\d+$/;
const DIA_MENSAL = /^(-1|[1-4])([A-Z]{2})$/;
const UNTIL_DATA = /^(\d{4})(\d{2})(\d{2})$/;
/** O maior BYMONTHDAY possivel: o dia mesmo vem do inicio da serie. */
const ULTIMO_DIA_DO_MES = 31;

function codigoDoDia(dia: number): string {
  const codigo = CODIGOS_DIA[dia];
  if (codigo === undefined) throw new RangeError(`Dia da semana invalido: ${dia}`);
  return codigo;
}

const WKST = codigoDoDia(PRIMEIRO_DIA_SEMANA);

export function paraRrule(repeticao: Repeticao, inicio: DataCivil): string {
  const partes = [`FREQ=${FREQUENCIAS[repeticao.frequencia]}`, `INTERVAL=${repeticao.intervalo}`];

  switch (repeticao.frequencia) {
    case "semanal": {
      const dias = [...repeticao.diasSemana].sort((a, b) => a - b);
      partes.push(`BYDAY=${dias.map(codigoDoDia).join(",")}`);
      break;
    }
    case "mensal": {
      const dia = partesDoDiaAbsoluto(diaAbsoluto(inicio));
      partes.push(
        repeticao.mensal.tipo === "diaDoMes"
          ? `BYMONTHDAY=${dia.diaDoMes}`
          : `BYDAY=${repeticao.mensal.ordinal}${codigoDoDia(dia.diaDaSemana)}`,
      );
      break;
    }
    case "diaria":
    case "anual":
      break;
  }

  switch (repeticao.termino.tipo) {
    case "apos":
      partes.push(`COUNT=${repeticao.termino.ocorrencias}`);
      break;
    case "em":
      partes.push(`UNTIL=${repeticao.termino.data.replaceAll("-", "")}`);
      break;
    case "nunca":
      break;
  }

  partes.push(`WKST=${WKST}`);
  return partes.join(";");
}

/**
 * Le uma RRULE do subconjunto. As partes podem vir em qualquer ordem e o
 * `INTERVAL` omitido vale 1; qualquer outra coisa lanca `RangeError`.
 */
export function deRrule(texto: string): Repeticao {
  const fora = (motivo: string): never => {
    throw new RangeError(`RRULE fora do subconjunto: ${motivo} (${JSON.stringify(texto)})`);
  };

  const valores = new Map<string, string>();
  for (const parte of texto.split(";")) {
    const casamento = PARTE.exec(parte);
    const chave = casamento?.[1];
    const valor = casamento?.[2];
    if (chave === undefined || valor === undefined) return fora(`parte invalida "${parte}"`);
    if (!CHAVES.has(chave)) return fora(`parte desconhecida ${chave}`);
    if (valores.has(chave)) return fora(`parte repetida ${chave}`);
    valores.set(chave, valor);
  }

  if (valores.get("WKST") !== WKST) fora(`WKST deve ser ${WKST}`);

  const frequencia = FREQUENCIA_DO_CODIGO.get(valores.get("FREQ") ?? "");
  if (frequencia === undefined) return fora("FREQ deve ser DAILY, WEEKLY, MONTHLY ou YEARLY");

  const lerNumero = (chave: string): number | undefined => {
    const valor = valores.get(chave);
    if (valor === undefined) return undefined;
    if (!NUMERO.test(valor)) return fora(`${chave} deve ser um numero`);
    return Number(valor);
  };

  const byday = valores.get("BYDAY");
  const bymonthday = lerNumero("BYMONTHDAY");
  if (frequencia !== "mensal" && bymonthday !== undefined) fora("BYMONTHDAY so na mensal");
  if ((frequencia === "diaria" || frequencia === "anual") && byday !== undefined) {
    fora("BYDAY so na semanal e na mensal");
  }

  const candidata: Record<string, unknown> = {
    frequencia,
    intervalo: lerNumero("INTERVAL") ?? 1,
  };

  if (frequencia === "semanal") {
    if (byday === undefined) return fora("a semanal precisa de BYDAY");
    candidata.diasSemana = byday
      .split(",")
      .map((codigo) => {
        const dia = CODIGOS_DIA.findIndex((c) => c === codigo);
        return dia < 0 ? fora(`dia da semana invalido "${codigo}"`) : dia;
      })
      .sort((a, b) => a - b);
  }

  if (frequencia === "mensal") {
    if ((byday === undefined) === (bymonthday === undefined)) {
      fora("a mensal precisa de BYDAY ou de BYMONTHDAY, e so de um deles");
    }
    if (bymonthday !== undefined) {
      if (bymonthday < 1 || bymonthday > ULTIMO_DIA_DO_MES) fora("BYMONTHDAY deve ser de 1 a 31");
      candidata.mensal = { tipo: "diaDoMes" };
    } else {
      const casamento = DIA_MENSAL.exec(byday ?? "");
      const codigo = casamento?.[2];
      if (codigo === undefined || !CODIGOS_DIA.some((c) => c === codigo)) {
        return fora("BYDAY da mensal deve ser 1 a 4 ou -1 seguido de um dia");
      }
      candidata.mensal = { tipo: "diaDaSemana", ordinal: Number(casamento?.[1]) };
    }
  }

  const count = lerNumero("COUNT");
  const until = valores.get("UNTIL");
  if (count !== undefined && until !== undefined) fora("COUNT e UNTIL sao exclusivos");
  if (count !== undefined) {
    candidata.termino = { tipo: "apos", ocorrencias: count };
  } else if (until !== undefined) {
    const data = UNTIL_DATA.exec(until);
    if (!data) return fora("UNTIL deve ser uma data AAAAMMDD");
    candidata.termino = { tipo: "em", data: `${data[1]}-${data[2]}-${data[3]}` };
  } else {
    candidata.termino = { tipo: "nunca" };
  }

  const resultado = esquemaRepeticao.safeParse(candidata);
  if (!resultado.success) {
    return fora(resultado.error.issues.map((issue) => issue.message).join("; "));
  }
  return resultado.data;
}
