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

// ---------------------------------------------------------------------------
// Aritmetica de dia inteiro (fase 03). O motor de repeticao anda sobre o numero
// do dia, nao sobre strings: converter string a cada dia deixou a expansao de
// 300 series em PERIODO_MAXIMO_DIAS de 20 a 60 vezes mais lenta (fase 01, D).

/** Partes de um dia absoluto de que uma regra de repeticao precisa. */
type PartesDoDia = {
  ano: number;
  mes: number;
  diaDoMes: number;
  /** 0 = domingo ... 6 = sabado. */
  diaDaSemana: number;
  /** Qual ocorrencia daquele dia da semana no mes: 1 a 5. */
  ordinalNoMes: number;
  /** Nenhuma outra ocorrencia desse dia da semana depois, no mesmo mes. */
  ultimaNoMes: boolean;
  diasNoMes: number;
};

// Conversao puramente aritmetica no calendario gregoriano proleptico (algoritmos
// `days_from_civil` e `civil_from_days` de Howard Hinnant). A contagem corre em
// "eras" de 400 anos que comecam em 1o de marco, para o 29/02 cair no fim do ano.
const DIAS_POR_ERA = 146_097;
/** Dias de 01/03/0000 ate 01/01/1970. */
const DIAS_ATE_1970 = 719_468;
/** 01/01/1970 (dia 0) foi quinta-feira. */
const DIA_DA_SEMANA_DO_DIA_ZERO = 4;

function diaDeAnoMesDia(ano: number, mes: number, dia: number): number {
  const anoDesdeMarco = mes <= 2 ? ano - 1 : ano;
  const era = Math.floor(anoDesdeMarco / 400);
  const anoDaEra = anoDesdeMarco - era * 400;
  const mesDesdeMarco = (mes + 9) % 12;
  const diaDoAno = Math.floor((153 * mesDesdeMarco + 2) / 5) + dia - 1;
  const diaDaEra =
    anoDaEra * 365 + Math.floor(anoDaEra / 4) - Math.floor(anoDaEra / 100) + diaDoAno;
  return era * DIAS_POR_ERA + diaDaEra - DIAS_ATE_1970;
}

function anoMesDiaDe(diaAbs: number): Partes {
  const desdeAEra0 = diaAbs + DIAS_ATE_1970;
  const era = Math.floor(desdeAEra0 / DIAS_POR_ERA);
  const diaDaEra = desdeAEra0 - era * DIAS_POR_ERA;
  const anoDaEra = Math.floor(
    (diaDaEra -
      Math.floor(diaDaEra / 1460) +
      Math.floor(diaDaEra / 36_524) -
      Math.floor(diaDaEra / (DIAS_POR_ERA - 1))) /
      365,
  );
  const diaDoAno =
    diaDaEra - (365 * anoDaEra + Math.floor(anoDaEra / 4) - Math.floor(anoDaEra / 100));
  const mesDesdeMarco = Math.floor((5 * diaDoAno + 2) / 153);
  const dia = diaDoAno - Math.floor((153 * mesDesdeMarco + 2) / 5) + 1;
  const mes = mesDesdeMarco < 10 ? mesDesdeMarco + 3 : mesDesdeMarco - 9;
  const ano = anoDaEra + era * 400 + (mes <= 2 ? 1 : 0);
  return { ano, mes, dia };
}

/** Dias desde 01/01/1970 (dia 0); negativo antes dele. */
export function diaAbsoluto(data: DataCivil): number {
  const { ano, mes, dia } = partes(data);
  return diaDeAnoMesDia(ano, mes, dia);
}

/**
 * Memo de `dataDoDiaAbsoluto`. Montar e validar a string custa mais que gerar a
 * ocorrencia, e a expansao de muitas series repete os mesmos dias (300 series
 * em PERIODO_MAXIMO_DIAS: ~85 ms so de conversao, sem o memo). O teto so evita
 * crescer sem limite num processo longo (100 mil dias sao ~270 anos).
 */
const datasDosDias = new Map<number, DataCivil>();
const DATAS_GUARDADAS_MAXIMO = 100_000;

/** A data do dia absoluto. `RangeError` fora de 0001-01-01..9999-12-31. */
export function dataDoDiaAbsoluto(dia: number): DataCivil {
  const guardada = datasDosDias.get(dia);
  if (guardada !== undefined) return guardada;
  if (!Number.isInteger(dia)) {
    throw new RangeError(`Dia absoluto invalido: ${dia}`);
  }
  const p = anoMesDiaDe(dia);
  const ano = String(p.ano).padStart(4, "0");
  const mes = String(p.mes).padStart(2, "0");
  const diaMes = String(p.dia).padStart(2, "0");
  const data = dataCivil(`${ano}-${mes}-${diaMes}`);
  if (datasDosDias.size >= DATAS_GUARDADAS_MAXIMO) datasDosDias.clear();
  datasDosDias.set(dia, data);
  return data;
}

/**
 * O dia absoluto de ano/mes/dia, ou `null` se esse dia nao existe no mes (31 de
 * abril, 29/02 fora de ano bissexto). O ano nao e limitado: a aritmetica vale no
 * calendario proleptico inteiro, e quem volta para string e `dataDoDiaAbsoluto`.
 */
export function diaAbsolutoDe(ano: number, mes: number, dia: number): number | null {
  if (!Number.isInteger(ano) || !Number.isInteger(mes) || !Number.isInteger(dia)) {
    return null;
  }
  if (mes < 1 || mes > 12 || dia < 1 || dia > diasNoMes(ano, mes)) return null;
  return diaDeAnoMesDia(ano, mes, dia);
}

/** As partes do dia absoluto, sem passar por string nem por `Date`. */
export function partesDoDiaAbsoluto(dia: number): PartesDoDia {
  const p = anoMesDiaDe(dia);
  const total = diasNoMes(p.ano, p.mes);
  return {
    ano: p.ano,
    mes: p.mes,
    diaDoMes: p.dia,
    diaDaSemana: (((dia + DIA_DA_SEMANA_DO_DIA_ZERO) % 7) + 7) % 7,
    ordinalNoMes: Math.floor((p.dia - 1) / 7) + 1,
    ultimaNoMes: p.dia + 7 > total,
    diasNoMes: total,
  };
}
