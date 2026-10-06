/**
 * Data civil `AAAA-MM-DD` como string validada (design 8.2). A aritmetica usa
 * `Date.UTC`/`setUTCFullYear`, nunca `Date` local, entao o fuso do processo
 * nao altera nenhum resultado.
 */
export type DataCivil = string & { readonly __marca: "DataCivil" };

const MS_POR_DIA = 86_400_000;
const PADRAO_DATA = /^(\d{4})-(\d{2})-(\d{2})$/;
const PADRAO_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const DIAS_POR_MES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

export function ehBissexto(ano: number): boolean {
  return (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
}

function diasNoMes(ano: number, mes: number): number {
  if (mes === 2 && ehBissexto(ano)) return 29;
  return DIAS_POR_MES[mes - 1] ?? 0;
}

type Partes = { ano: number; mes: number; dia: number };

function lerPartes(texto: string): Partes | null {
  const m = PADRAO_DATA.exec(texto);
  if (!m) return null;
  const ano = Number(m[1]);
  const mes = Number(m[2]);
  const dia = Number(m[3]);
  if (ano < 1 || mes < 1 || mes > 12) return null;
  if (dia < 1 || dia > diasNoMes(ano, mes)) return null;
  return { ano, mes, dia };
}

export function ehDataCivil(texto: string): texto is DataCivil {
  return lerPartes(texto) !== null;
}

export function dataCivil(texto: string): DataCivil {
  if (!ehDataCivil(texto)) {
    throw new RangeError(`Data civil invalida: ${JSON.stringify(texto)}`);
  }
  return texto;
}

export function ehHoraValida(texto: string): boolean {
  return PADRAO_HORA.test(texto);
}

function partes(data: DataCivil): Partes {
  const p = lerPartes(data);
  if (!p) throw new RangeError(`Data civil invalida: ${data}`);
  return p;
}

function paraDiaAbsoluto(p: Partes): number {
  // setUTCFullYear evita o mapeamento de anos 0..99 para 1900..1999 do Date.UTC.
  const d = new Date(Date.UTC(2000, 0, 1));
  d.setUTCFullYear(p.ano, p.mes - 1, p.dia);
  return Math.round(d.getTime() / MS_POR_DIA);
}

function deDiaAbsoluto(dia: number): DataCivil {
  const d = new Date(dia * MS_POR_DIA);
  const ano = String(d.getUTCFullYear()).padStart(4, "0");
  const mes = String(d.getUTCMonth() + 1).padStart(2, "0");
  const diaMes = String(d.getUTCDate()).padStart(2, "0");
  return dataCivil(`${ano}-${mes}-${diaMes}`);
}

export function somarDias(data: DataCivil, dias: number): DataCivil {
  return deDiaAbsoluto(paraDiaAbsoluto(partes(data)) + dias);
}

/** Dias de `inicio` ate `fim`: positivo quando `fim` e posterior. */
export function diasEntre(inicio: DataCivil, fim: DataCivil): number {
  return paraDiaAbsoluto(partes(fim)) - paraDiaAbsoluto(partes(inicio));
}

export function comparar(a: DataCivil, b: DataCivil): -1 | 0 | 1 {
  // O formato de largura fixa faz a ordem lexicografica ser a cronologica.
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/** 0 = domingo ... 6 = sabado. */
export function diaDaSemana(data: DataCivil): number {
  // 01/01/1970 (dia absoluto 0) foi quinta-feira (4).
  const dia = paraDiaAbsoluto(partes(data));
  return (((dia + 4) % 7) + 7) % 7;
}

/** O domingo da semana de `data`. */
export function inicioDaSemana(data: DataCivil): DataCivil {
  return somarDias(data, -diaDaSemana(data));
}

export function primeiroDoMes(data: DataCivil): DataCivil {
  return dataCivil(`${data.slice(0, 8)}01`);
}

export function ultimoDoMes(data: DataCivil): DataCivil {
  const { ano, mes } = partes(data);
  const ultimo = String(diasNoMes(ano, mes)).padStart(2, "0");
  return dataCivil(`${data.slice(0, 8)}${ultimo}`);
}

/** Qual ocorrencia daquele dia da semana no mes: 1 a 5. */
export function ordinalNoMes(data: DataCivil): number {
  return Math.floor((partes(data).dia - 1) / 7) + 1;
}

/** `true` se nao ha outra ocorrencia desse dia da semana depois, no mesmo mes. */
export function ehUltimaNoMes(data: DataCivil): boolean {
  const { ano, mes, dia } = partes(data);
  return dia + 7 > diasNoMes(ano, mes);
}
