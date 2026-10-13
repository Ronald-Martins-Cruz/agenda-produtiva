import {
  PRIMEIRO_DIA_SEMANA,
  SEMANAS_MINIMAS_MES,
} from "@/shared/config/constantes";

/**
 * Data civil `AAAA-MM-DD`, sem hora nem fuso (design §8.2). Mesma semântica do
 * `DataCivil` da API: anos de 0001 a 9999, domingo = 0. A aritmética roda
 * sobre o número do dia (dias desde 1970-01-01), sem `Date`; o único `Date`
 * daqui é o de `agora()`, que lê o relógio do navegador. Na tela, o hoje vem
 * de `useHoje()` (`@/shared/hooks`), que muda sozinho na virada do dia, e não
 * de `agora().data` lido no render.
 */
export type DataCivil = string & { readonly __marca: "DataCivil" };

export type PartesData = { ano: number; mes: number; dia: number };

const DIAS_NA_SEMANA = 7;
const MESES_NO_ANO = 12;
const ANO_MINIMO = 1;
const ANO_MAXIMO = 9999;
const FORMATO = /^(\d{4})-(\d{2})-(\d{2})$/;

export function ehBissexto(ano: number): boolean {
  return (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
}

function diasNoMes(ano: number, mes: number): number {
  const fevereiro = ehBissexto(ano) ? 29 : 28;
  const dias = [31, fevereiro, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return dias[mes - 1] ?? 0;
}

function partesValidas({ ano, mes, dia }: PartesData): boolean {
  return (
    Number.isInteger(ano) &&
    Number.isInteger(mes) &&
    Number.isInteger(dia) &&
    ano >= ANO_MINIMO &&
    ano <= ANO_MAXIMO &&
    mes >= 1 &&
    mes <= MESES_NO_ANO &&
    dia >= 1 &&
    dia <= diasNoMes(ano, mes)
  );
}

export function ehDataCivil(texto: string): texto is DataCivil {
  const partes = FORMATO.exec(texto);
  if (partes === null) {
    return false;
  }
  return partesValidas({
    ano: Number(partes[1]),
    mes: Number(partes[2]),
    dia: Number(partes[3]),
  });
}

/** Valida e marca o texto; lança `RangeError` se não for uma data civil. */
export function dataCivil(texto: string): DataCivil {
  if (!ehDataCivil(texto)) {
    throw new RangeError(`Data civil inválida: ${texto}`);
  }
  return texto;
}

function comZeros(numero: number, digitos: number): string {
  return String(numero).padStart(digitos, "0");
}

/** O primeiro e o último dia do intervalo: 0001-01-01 e 9999-12-31. */
export const DATA_MINIMA = dataCivil(`${comZeros(ANO_MINIMO, 4)}-01-01`);
export const DATA_MAXIMA = dataCivil(`${comZeros(ANO_MAXIMO, 4)}-12-31`);

/** Monta a data a partir de números; `null` se a combinação não existe (30/02). */
export function dePartes(partes: PartesData): DataCivil | null {
  if (!partesValidas(partes)) {
    return null;
  }
  return dataCivil(
    `${comZeros(partes.ano, 4)}-${comZeros(partes.mes, 2)}-${comZeros(partes.dia, 2)}`,
  );
}

export function partesDe(data: DataCivil): PartesData {
  const [ano, mes, dia] = data.split("-").map(Number);
  return { ano: ano ?? 0, mes: mes ?? 0, dia: dia ?? 0 };
}

// Algoritmo "days from civil" (H. Hinnant): conta em eras de 400 anos, com o
// ano começando em março para o dia bissexto cair no fim.
const DIAS_NA_ERA = 146097;
const DESLOCAMENTO_EPOCA = 719468;
const ANOS_NA_ERA = 400;

function paraNumeroDoDia(data: DataCivil): number {
  const { ano, mes, dia } = partesDe(data);
  const anoDeMarco = mes <= 2 ? ano - 1 : ano;
  const era = Math.floor(anoDeMarco / ANOS_NA_ERA);
  const anoDaEra = anoDeMarco - era * ANOS_NA_ERA;
  const mesDeMarco = (mes + 9) % MESES_NO_ANO;
  const diaDoAno = Math.floor((153 * mesDeMarco + 2) / 5) + dia - 1;
  const diaDaEra =
    anoDaEra * 365 +
    Math.floor(anoDaEra / 4) -
    Math.floor(anoDaEra / 100) +
    diaDoAno;
  return era * DIAS_NA_ERA + diaDaEra - DESLOCAMENTO_EPOCA;
}

function deNumeroDoDia(numero: number): DataCivil {
  const z = numero + DESLOCAMENTO_EPOCA;
  const era = Math.floor(z / DIAS_NA_ERA);
  const diaDaEra = z - era * DIAS_NA_ERA;
  const anoDaEra = Math.floor(
    (diaDaEra -
      Math.floor(diaDaEra / 1460) +
      Math.floor(diaDaEra / 36524) -
      Math.floor(diaDaEra / 146096)) /
      365,
  );
  const diaDoAno =
    diaDaEra - (365 * anoDaEra + Math.floor(anoDaEra / 4) - Math.floor(anoDaEra / 100));
  const mesDeMarco = Math.floor((5 * diaDoAno + 2) / 153);
  const dia = diaDoAno - Math.floor((153 * mesDeMarco + 2) / 5) + 1;
  const mes = mesDeMarco < 10 ? mesDeMarco + 3 : mesDeMarco - 9;
  const ano = anoDaEra + era * ANOS_NA_ERA + (mes <= 2 ? 1 : 0);
  const data = dePartes({ ano, mes, dia });
  if (data === null) {
    throw new RangeError(`Data fora do intervalo 0001 a 9999: dia ${numero}`);
  }
  return data;
}

export function somarDias(data: DataCivil, dias: number): DataCivil {
  return deNumeroDoDia(paraNumeroDoDia(data) + dias);
}

/** Positivo quando `fim` é depois de `inicio`. */
export function diasEntre(inicio: DataCivil, fim: DataCivil): number {
  return paraNumeroDoDia(fim) - paraNumeroDoDia(inicio);
}

export function comparar(a: DataCivil, b: DataCivil): -1 | 0 | 1 {
  if (a === b) {
    return 0;
  }
  return a < b ? -1 : 1;
}

/** 0 = domingo ... 6 = sábado. 1970-01-01 foi uma quinta-feira (4). */
export function diaDaSemana(data: DataCivil): number {
  const QUINTA_FEIRA = 4;
  const resto = (paraNumeroDoDia(data) + QUINTA_FEIRA) % DIAS_NA_SEMANA;
  return resto < 0 ? resto + DIAS_NA_SEMANA : resto;
}

/** O primeiro dia (domingo) da semana que contém `data`. */
export function inicioDaSemana(data: DataCivil): DataCivil {
  const recuo =
    (diaDaSemana(data) - PRIMEIRO_DIA_SEMANA + DIAS_NA_SEMANA) % DIAS_NA_SEMANA;
  return somarDias(data, -recuo);
}

/** Os 7 dias da semana que contém `data`, de domingo a sábado. */
export function semanaDe(data: DataCivil): DataCivil[] {
  const inicio = inicioDaSemana(data);
  return Array.from({ length: DIAS_NA_SEMANA }, (_, i) => somarDias(inicio, i));
}

export function primeiroDoMes(data: DataCivil): DataCivil {
  const { ano, mes } = partesDe(data);
  return dataCivil(`${comZeros(ano, 4)}-${comZeros(mes, 2)}-01`);
}

export function ultimoDoMes(data: DataCivil): DataCivil {
  const { ano, mes } = partesDe(data);
  return dataCivil(`${comZeros(ano, 4)}-${comZeros(mes, 2)}-${comZeros(diasNoMes(ano, mes), 2)}`);
}

export function mesmoMes(a: DataCivil, b: DataCivil): boolean {
  return a.slice(0, 7) === b.slice(0, 7);
}

/**
 * Soma meses mantendo o dia; se o mês de destino for mais curto, fica no
 * último dia dele (31/01 + 1 mês = 28/02 ou 29/02).
 */
export function somarMeses(data: DataCivil, meses: number): DataCivil {
  const { ano, mes, dia } = partesDe(data);
  const indice = ano * MESES_NO_ANO + (mes - 1) + meses;
  const anoDestino = Math.floor(indice / MESES_NO_ANO);
  const mesDestino = indice - anoDestino * MESES_NO_ANO + 1;
  const diaDestino = Math.min(dia, diasNoMes(anoDestino, mesDestino));
  const destino = dePartes({ ano: anoDestino, mes: mesDestino, dia: diaDestino });
  if (destino === null) {
    throw new RangeError(`Data fora do intervalo 0001 a 9999: ${data} + ${meses} meses`);
  }
  return destino;
}

/**
 * A grade do mês de `data`: semanas completas de domingo a sábado, da semana
 * do dia 1 até cobrir o último dia, com pelo menos `semanasMinimas` semanas
 * (os dias dos meses vizinhos completam). Por padrão, 5 ou 6 semanas.
 */
export function gradeDoMes(
  data: DataCivil,
  semanasMinimas: number = SEMANAS_MINIMAS_MES,
): DataCivil[][] {
  const inicio = inicioDaSemana(primeiroDoMes(data));
  const diasAteOFim = diasEntre(inicio, ultimoDoMes(data)) + 1;
  const semanas = Math.max(
    semanasMinimas,
    Math.ceil(diasAteOFim / DIAS_NA_SEMANA),
  );
  return Array.from({ length: semanas }, (_, semana) =>
    Array.from({ length: DIAS_NA_SEMANA }, (_, dia) =>
      somarDias(inicio, semana * DIAS_NA_SEMANA + dia),
    ),
  );
}

/** O instante atual do navegador como data civil e minuto do dia (0 a 1439). */
export type Agora = { data: DataCivil; minutos: number };

const MINUTOS_NA_HORA = 60;

/**
 * A data civil e o minuto do dia pelo relógio (e fuso) do navegador. É o
 * único `new Date()` do app: "hoje" e a hora atual vêm daqui.
 */
export function agora(): Agora {
  const instante = new Date();
  const data = dePartes({
    ano: instante.getFullYear(),
    mes: instante.getMonth() + 1,
    dia: instante.getDate(),
  });
  if (data === null) {
    throw new RangeError("O relógio do navegador está fora de 0001 a 9999.");
  }
  return {
    data,
    minutos: instante.getHours() * MINUTOS_NA_HORA + instante.getMinutes(),
  };
}
