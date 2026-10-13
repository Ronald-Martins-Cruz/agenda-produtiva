import { PRIMEIRO_DIA_SEMANA } from "../../config/constantes.js";
import {
  type DataCivil,
  comparar,
  dataDoDiaAbsoluto,
  diaAbsoluto,
  diaAbsolutoDe,
  partesDoDiaAbsoluto,
  somarDias,
} from "../data-civil/DataCivil.js";
import { type Repeticao } from "./ValidadorRepeticao.js";

/**
 * Motor de datas da repeticao (design 3, semantica do RFC 5545). Puro: sem
 * banco, sem relogio. As datas `AAAA-MM-DD` ficam so na entrada e na saida; por
 * dentro, tudo anda sobre o numero do dia (`diaAbsoluto`), uma ocorrencia por
 * vez, sem visitar os dias que nao casam.
 *
 * A data de inicio e a primeira ocorrencia (ver `normalizarInicio`). Ela fixa o
 * que a regra estruturada nao carrega: o dia do mes da mensal "diaDoMes", o dia
 * da semana da mensal ordinal, o dia e o mes da anual, a semana (domingo a
 * sabado) de onde a semanal conta o intervalo e o mes de onde a mensal conta.
 */

const DIAS_POR_SEMANA = 7;
const MESES_POR_ANO = 12;
const DIAS_NO_MES_MAIS_LONGO = 31;
/** Ordinais da mensal alem do -1 ("ultima"); um 5o dia da semana e sempre o ultimo. */
const ORDINAIS = [1, 2, 3, 4] as const;

type Termino = Repeticao["termino"];

function modulo(valor: number, divisor: number): number {
  return ((valor % divisor) + divisor) % divisor;
}

/** Quantos dias depois do comeco da semana (`PRIMEIRO_DIA_SEMANA`) cai o dia. */
function posicaoNaSemana(diaDaSemana: number): number {
  return modulo(diaDaSemana - PRIMEIRO_DIA_SEMANA, DIAS_POR_SEMANA);
}

function primeiroDoMes(ano: number, mes: number): number {
  const dia = diaAbsolutoDe(ano, mes, 1);
  if (dia === null) throw new RangeError(`Mes invalido: ${ano}-${mes}`);
  return dia;
}

/** O dia do mes que comeca em `primeiro` com o ordinal pedido (1 a 4, ou -1). */
function diaPorOrdinal(primeiro: number, diaDaSemana: number, ordinal: number): number {
  const mes = partesDoDiaAbsoluto(primeiro);
  if (ordinal > 0) {
    const ate = modulo(diaDaSemana - mes.diaDaSemana, DIAS_POR_SEMANA);
    return primeiro + ate + DIAS_POR_SEMANA * (ordinal - 1);
  }
  const ultimo = primeiro + mes.diasNoMes - 1;
  const semanaDoUltimo = modulo(mes.diaDaSemana + mes.diasNoMes - 1, DIAS_POR_SEMANA);
  return ultimo - modulo(semanaDoUltimo - diaDaSemana, DIAS_POR_SEMANA);
}

/**
 * Visita, em ordem, os dias que casam com a regra em `[inicio, fim]`, ignorando
 * o termino, ate `visitar` devolver `false`.
 */
function gerar(
  repeticao: Repeticao,
  inicio: number,
  fim: number,
  visitar: (dia: number) => boolean,
): void {
  switch (repeticao.frequencia) {
    case "diaria": {
      for (let dia = inicio; dia <= fim; dia += repeticao.intervalo) {
        if (!visitar(dia)) return;
      }
      return;
    }
    case "semanal": {
      const comecoDaSemana = inicio - posicaoNaSemana(partesDoDiaAbsoluto(inicio).diaDaSemana);
      const posicoes = repeticao.diasSemana.map(posicaoNaSemana).sort((a, b) => a - b);
      const passo = DIAS_POR_SEMANA * repeticao.intervalo;
      for (let semana = comecoDaSemana; semana <= fim; semana += passo) {
        for (const posicao of posicoes) {
          const dia = semana + posicao;
          if (dia < inicio) continue;
          if (dia > fim || !visitar(dia)) return;
        }
      }
      return;
    }
    case "mensal": {
      const base = partesDoDiaAbsoluto(inicio);
      const mensal = repeticao.mensal;
      for (let meses = base.ano * MESES_POR_ANO + base.mes - 1; ; meses += repeticao.intervalo) {
        const ano = Math.floor(meses / MESES_POR_ANO);
        const mes = meses - ano * MESES_POR_ANO + 1;
        const primeiro = primeiroDoMes(ano, mes);
        if (primeiro > fim) return;
        const dia =
          mensal.tipo === "diaDoMes"
            ? diaAbsolutoDe(ano, mes, base.diaDoMes)
            : diaPorOrdinal(primeiro, base.diaDaSemana, mensal.ordinal);
        if (dia === null || dia < inicio) continue;
        if (dia > fim || !visitar(dia)) return;
      }
    }
    case "anual": {
      const base = partesDoDiaAbsoluto(inicio);
      for (let ano = base.ano; ; ano += repeticao.intervalo) {
        if (primeiroDoMes(ano, base.mes) > fim) return;
        const dia = diaAbsolutoDe(ano, base.mes, base.diaDoMes);
        if (dia === null) continue;
        if (dia > fim || !visitar(dia)) return;
      }
    }
  }
}

/**
 * As ocorrencias da serie em `[inicio, limite]`, no maximo `maximo` delas. O
 * termino vale: o COUNT conta desde o inicio e o UNTIL e inclusivo.
 */
function ocorrencias(
  repeticao: Repeticao,
  inicio: number,
  limite: number,
  maximo = Number.POSITIVE_INFINITY,
): number[] {
  const termino = repeticao.termino;
  const fim = termino.tipo === "em" ? Math.min(limite, diaAbsoluto(termino.data)) : limite;
  const teto = termino.tipo === "apos" ? Math.min(maximo, termino.ocorrencias) : maximo;
  const saida: number[] = [];
  if (teto < 1 || fim < inicio) return saida;
  gerar(repeticao, inicio, fim, (dia) => {
    saida.push(dia);
    return saida.length < teto;
  });
  return saida;
}

/**
 * A primeira data >= `data` que casa com a regra, contando a semana e o mes a
 * partir da propria `data` (design 3: a data passa a ser a primeira posterior
 * que casa). O termino e ignorado: quem salva confere se ela cabe nele.
 */
export function normalizarInicio(repeticao: Repeticao, data: DataCivil): DataCivil {
  const inicio = diaAbsoluto(data);
  const semTermino: Repeticao = { ...repeticao, termino: { tipo: "nunca" } };
  // A proxima ocorrencia esta no maximo um periodo inteiro depois do periodo da data.
  const limite = inicio + DIAS_NO_MES_MAIS_LONGO * (repeticao.intervalo + 1);
  const [primeira] = ocorrencias(semTermino, inicio, limite, 1);
  if (primeira === undefined) {
    throw new RangeError(`A repeticao nao tem ocorrencia a partir de ${data}`);
  }
  return dataDoDiaAbsoluto(primeira);
}

/**
 * A primeira data >= `limite` da serie que passa por `ancora` (uma data que
 * casa com a regra contada a partir dela), estendida para tras: os mesmos dias
 * da semana, dia do mes ou dia e mes, e a mesma fase do "a cada N". Como
 * `ancora` serve, o resultado nunca passa dela.
 */
function primeiraDesde(repeticao: Repeticao, ancora: number, limite: number): number {
  if (limite >= ancora) return ancora;
  const base = partesDoDiaAbsoluto(ancora);
  switch (repeticao.frequencia) {
    case "diaria":
      return ancora - repeticao.intervalo * Math.floor((ancora - limite) / repeticao.intervalo);
    case "semanal": {
      const comecoDaSemana = (dia: number) =>
        dia - posicaoNaSemana(partesDoDiaAbsoluto(dia).diaDaSemana);
      const posicoes = repeticao.diasSemana.map(posicaoNaSemana).sort((a, b) => a - b);
      const passo = DIAS_POR_SEMANA * repeticao.intervalo;
      const semanaDaAncora = comecoDaSemana(ancora);
      const semanas = Math.floor((semanaDaAncora - comecoDaSemana(limite)) / passo);
      for (let semana = semanaDaAncora - semanas * passo; ; semana += passo) {
        const dia = posicoes.map((posicao) => semana + posicao).find((d) => d >= limite);
        if (dia !== undefined) return dia;
      }
    }
    case "mensal": {
      const mensal = repeticao.mensal;
      const mesDaAncora = base.ano * MESES_POR_ANO + base.mes - 1;
      const doLimite = partesDoDiaAbsoluto(limite);
      const mesDoLimite = doLimite.ano * MESES_POR_ANO + doLimite.mes - 1;
      const passos = Math.floor((mesDaAncora - mesDoLimite) / repeticao.intervalo);
      for (let meses = mesDaAncora - passos * repeticao.intervalo; ; meses += repeticao.intervalo) {
        const ano = Math.floor(meses / MESES_POR_ANO);
        const mes = meses - ano * MESES_POR_ANO + 1;
        const dia =
          mensal.tipo === "diaDoMes"
            ? diaAbsolutoDe(ano, mes, base.diaDoMes)
            : diaPorOrdinal(primeiroDoMes(ano, mes), base.diaDaSemana, mensal.ordinal);
        if (dia !== null && dia >= limite) return dia;
      }
    }
    case "anual": {
      const anoDoLimite = partesDoDiaAbsoluto(limite).ano;
      const passos = Math.floor((base.ano - anoDoLimite) / repeticao.intervalo);
      for (let ano = base.ano - passos * repeticao.intervalo; ; ano += repeticao.intervalo) {
        const dia = diaAbsolutoDe(ano, base.mes, base.diaDoMes);
        if (dia !== null && dia >= limite) return dia;
      }
    }
  }
}

/**
 * A serie de "todas" ancorada numa ocorrencia (design 3.1, fase 18). A
 * `ancora` e a data nova da ocorrencia; se ela nao casa com a regra, vale a
 * primeira data seguinte que casa (como no `normalizarInicio`): e a ancora
 * efetiva. Dela saem o que a regra nao guarda (o dia do mes, o dia da semana
 * da mensal ordinal, o dia e o mes da anual) e a fase do "a cada N". O inicio
 * e a primeira data dessa serie, estendida para tras, que nao fica antes de
 * `limite` (o inicio antigo andado d dias). A regra volta igual: o inicio tem
 * o mesmo dia do mes, dia da semana, dia e mes e fase que a ancora efetiva,
 * entao, gravada com ele, ela ja fixa o que vem da data. O termino e
 * ignorado: quem grava confere se sobra ocorrencia desde o inicio (o COUNT
 * conta a partir dele). Espera `limite` <= `ancora`; com o limite depois, o
 * inicio e a ancora efetiva.
 */
export function inicioAncorado(
  repeticao: Repeticao,
  ancora: DataCivil,
  limite: DataCivil,
): { repeticao: Repeticao; inicio: DataCivil; ancora: DataCivil } {
  const efetiva = normalizarInicio(repeticao, ancora);
  const inicio = primeiraDesde(repeticao, diaAbsoluto(efetiva), diaAbsoluto(limite));
  return { repeticao: { ...repeticao }, inicio: dataDoDiaAbsoluto(inicio), ancora: efetiva };
}

/** As ocorrencias da serie que comeca em `inicio`, em ordem, dentro de `[de, ate]`. */
export function expandir(
  repeticao: Repeticao,
  inicio: DataCivil,
  de: DataCivil,
  ate: DataCivil,
): DataCivil[] {
  const primeiroDia = diaAbsoluto(de);
  const saida: DataCivil[] = [];
  for (const dia of ocorrencias(repeticao, diaAbsoluto(inicio), diaAbsoluto(ate))) {
    if (dia >= primeiroDia) saida.push(dataDoDiaAbsoluto(dia));
  }
  return saida;
}

export function ocorrenciaExiste(repeticao: Repeticao, inicio: DataCivil, data: DataCivil): boolean {
  const alvo = diaAbsoluto(data);
  return ocorrencias(repeticao, diaAbsoluto(inicio), alvo).at(-1) === alvo;
}

/**
 * A regra que termina na vespera de `data` ("esta e as seguintes", excluir as
 * seguintes). Com COUNT, vira `em` na ultima ocorrencia antes de `data`. `null`
 * quando nenhuma ocorrencia sobra (`data` e o inicio, ou vem antes dele).
 */
export function truncarAntes(
  repeticao: Repeticao,
  inicio: DataCivil,
  data: DataCivil,
): Repeticao | null {
  const anteriores = ocorrencias(repeticao, diaAbsoluto(inicio), diaAbsoluto(data) - 1);
  const ultima = anteriores.at(-1);
  if (ultima === undefined) return null;

  const vespera = somarDias(data, -1);
  switch (repeticao.termino.tipo) {
    case "apos":
      return { ...repeticao, termino: { tipo: "em", data: dataDoDiaAbsoluto(ultima) } };
    case "em":
      if (comparar(repeticao.termino.data, vespera) <= 0) return { ...repeticao };
      return { ...repeticao, termino: { tipo: "em", data: vespera } };
    case "nunca":
      return { ...repeticao, termino: { tipo: "em", data: vespera } };
  }
}

/**
 * A regra da serie nova que comeca em `data`, uma ocorrencia da serie original.
 * Com COUNT, conta as ocorrencias que ainda faltavam; o `em` se mantem. `null`
 * quando nenhuma ocorrencia sobra.
 */
export function restanteApos(
  repeticao: Repeticao,
  inicio: DataCivil,
  data: DataCivil,
): Repeticao | null {
  switch (repeticao.termino.tipo) {
    case "nunca":
      return { ...repeticao };
    case "em":
      return comparar(repeticao.termino.data, data) < 0 ? null : { ...repeticao };
    case "apos": {
      const anteriores = ocorrencias(repeticao, diaAbsoluto(inicio), diaAbsoluto(data) - 1);
      const faltam = repeticao.termino.ocorrencias - anteriores.length;
      if (faltam < 1) return null;
      return { ...repeticao, termino: { tipo: "apos", ocorrencias: faltam } };
    }
  }
}

/**
 * A serie andando `dias` (mover com "todas", design 3.1): o inicio e o `em`
 * andam `dias`; os dias da semana da semanal andam `dias` mod 7; a mensal
 * ordinal toma o ordinal do novo inicio (o dia da semana ja vem dele); a mensal
 * no dia do mes e a anual seguem o novo inicio.
 */
export function deslocar(
  repeticao: Repeticao,
  inicio: DataCivil,
  dias: number,
): { repeticao: Repeticao; inicio: DataCivil } {
  const novoInicio = somarDias(inicio, dias);
  const termino: Termino =
    repeticao.termino.tipo === "em"
      ? { tipo: "em", data: somarDias(repeticao.termino.data, dias) }
      : repeticao.termino;

  switch (repeticao.frequencia) {
    case "diaria":
    case "anual":
      return { repeticao: { ...repeticao, termino }, inicio: novoInicio };
    case "semanal": {
      const diasSemana = repeticao.diasSemana
        .map((dia) => modulo(dia + dias, DIAS_POR_SEMANA))
        .sort((a, b) => a - b);
      return { repeticao: { ...repeticao, diasSemana, termino }, inicio: novoInicio };
    }
    case "mensal": {
      if (repeticao.mensal.tipo === "diaDoMes") {
        return { repeticao: { ...repeticao, termino }, inicio: novoInicio };
      }
      const novo = partesDoDiaAbsoluto(diaAbsoluto(novoInicio));
      const continuaUltima = repeticao.mensal.ordinal === -1 && novo.ultimaNoMes;
      const ordinal = continuaUltima ? -1 : (ORDINAIS.find((o) => o === novo.ordinalNoMes) ?? -1);
      return {
        repeticao: { ...repeticao, mensal: { tipo: "diaDaSemana", ordinal }, termino },
        inicio: novoInicio,
      };
    }
  }
}
