import type {
  MensalRepeticao,
  Repeticao,
  TerminoRepeticao,
} from "@/entities/tarefa";
import { diaDaSemana, partesDe, type DataCivil } from "@/shared/lib/data-civil";

function mesmoMensal(a: MensalRepeticao | null, b: MensalRepeticao | null): boolean {
  if (a === null || b === null) {
    return a === b;
  }
  if (a.tipo === "diaDaSemana" && b.tipo === "diaDaSemana") {
    return a.ordinal === b.ordinal;
  }
  return a.tipo === b.tipo;
}

function mesmoTermino(a: TerminoRepeticao, b: TerminoRepeticao): boolean {
  if (a.tipo === "em" && b.tipo === "em") {
    return a.data === b.data;
  }
  if (a.tipo === "apos" && b.tipo === "apos") {
    return a.ocorrencias === b.ocorrencias;
  }
  return a.tipo === b.tipo;
}

function mesmosDias(a: readonly number[], b: readonly number[]): boolean {
  const ordenar = (dias: readonly number[]): string =>
    [...dias].sort((x, y) => x - y).join(",");
  return ordenar(a) === ordenar(b);
}

/**
 * As duas repetições são a mesma regra (ou as duas são "não se repete"). O
 * que vem da data de início (o dia do mês, o dia da semana da mensal) não
 * está na regra: quem compara na mesma data compara a regra inteira.
 */
export function mesmaRepeticao(
  a: Repeticao | null,
  b: Repeticao | null,
): boolean {
  if (a === null || b === null) {
    return a === b;
  }
  return (
    a.frequencia === b.frequencia &&
    a.intervalo === b.intervalo &&
    mesmosDias(a.diasSemana, b.diasSemana) &&
    mesmoMensal(a.mensal, b.mensal) &&
    mesmoTermino(a.termino, b.termino)
  );
}

/**
 * A `repeticao` diz a mesma coisa partindo de `a` e de `b`. O que não está na
 * regra vem da data de início: o dia do mês da mensal "no dia", o dia da
 * semana da mensal ordinal, o dia e o mês da anual. "Mensal na primeira" a
 * partir de uma terça é outra regra a partir de uma sexta.
 */
export function ancoraEquivalente(
  repeticao: Repeticao,
  a: DataCivil,
  b: DataCivil,
): boolean {
  const pa = partesDe(a);
  const pb = partesDe(b);
  switch (repeticao.frequencia) {
    case "diaria":
    case "semanal":
      return true;
    case "mensal":
      return repeticao.mensal?.tipo === "diaDaSemana"
        ? diaDaSemana(a) === diaDaSemana(b)
        : pa.dia === pb.dia;
    case "anual":
      return pa.dia === pb.dia && pa.mes === pb.mes;
  }
}
