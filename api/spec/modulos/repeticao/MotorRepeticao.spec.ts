import { describe, expect, it } from "vitest";
import { PERIODO_MAXIMO_DIAS } from "../../../src/config/constantes.js";
import { type DataCivil, dataCivil, somarDias } from "../../../src/modulos/data-civil/DataCivil.js";
import {
  deslocar,
  expandir,
  inicioAncorado,
  normalizarInicio,
  ocorrenciaExiste,
  restanteApos,
  truncarAntes,
} from "../../../src/modulos/repeticao/MotorRepeticao.js";
import { paraRrule } from "../../../src/modulos/repeticao/Rrule.js";
import { type Repeticao } from "../../../src/modulos/repeticao/ValidadorRepeticao.js";

const d = (texto: string): DataCivil => dataCivil(texto);
const lista = (...textos: string[]): DataCivil[] => textos.map(d);
const nunca = { tipo: "nunca" } as const;

// ---------------------------------------------------------------------------
// Regras dos exemplos (design 3). 06/10/2026 e uma terca-feira.

const diaria: Repeticao = { frequencia: "diaria", intervalo: 1, termino: nunca };
const cadaTerca: Repeticao = { frequencia: "semanal", intervalo: 1, diasSemana: [2], termino: nunca };
const primeiraTerca: Repeticao = {
  frequencia: "mensal",
  intervalo: 1,
  mensal: { tipo: "diaDaSemana", ordinal: 1 },
  termino: nunca,
};
const ultimaDoMes: Repeticao = {
  frequencia: "mensal",
  intervalo: 1,
  mensal: { tipo: "diaDaSemana", ordinal: -1 },
  termino: nunca,
};
const noDiaDoMes: Repeticao = {
  frequencia: "mensal",
  intervalo: 1,
  mensal: { tipo: "diaDoMes" },
  termino: nunca,
};
const anual: Repeticao = { frequencia: "anual", intervalo: 1, termino: nunca };
const diasUteis: Repeticao = {
  frequencia: "semanal",
  intervalo: 1,
  diasSemana: [1, 2, 3, 4, 5],
  termino: nunca,
};
const segundaEQuarta: Repeticao = {
  frequencia: "semanal",
  intervalo: 1,
  diasSemana: [1, 3],
  termino: nunca,
};
const segundaEQuartaCada2: Repeticao = { ...segundaEQuarta, intervalo: 2 };
const tercaCincoVezes: Repeticao = { ...cadaTerca, termino: { tipo: "apos", ocorrencias: 5 } };
const tercaAte27: Repeticao = { ...cadaTerca, termino: { tipo: "em", data: d("2026-10-27") } };

// ---------------------------------------------------------------------------
// Referencia ingenua, so no spec: um calendario proprio, dia a dia, e um
// predicado que decide se cada data casa com a regra, contando do inicio.

function criarPrng(semente: number): () => number {
  let estado = semente >>> 0;
  return () => {
    // mulberry32
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type DiaIngenuo = {
  indice: number;
  texto: string;
  ano: number;
  mes: number;
  dia: number;
  semana: number;
  ordinal: number;
  ultima: boolean;
};

function diasNoMesIngenuo(ano: number, mes: number): number {
  const bissexto = (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
  const tabela = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return mes === 2 && bissexto ? 29 : (tabela[mes - 1] ?? 0);
}

/** De 01/01/2000 (sabado) a 31/12/2045. */
function criarCalendarioIngenuo(): DiaIngenuo[] {
  const p = (n: number, w: number) => String(n).padStart(w, "0");
  const dias: DiaIngenuo[] = [];
  let ano = 2000;
  let mes = 1;
  let dia = 1;
  let semana = 6;
  while (ano <= 2045) {
    const total = diasNoMesIngenuo(ano, mes);
    dias.push({
      indice: dias.length,
      texto: `${p(ano, 4)}-${p(mes, 2)}-${p(dia, 2)}`,
      ano,
      mes,
      dia,
      semana,
      ordinal: Math.floor((dia - 1) / 7) + 1,
      ultima: dia + 7 > total,
    });
    semana = (semana + 1) % 7;
    if (dia < total) dia += 1;
    else if (mes < 12) [mes, dia] = [mes + 1, 1];
    else [ano, mes, dia] = [ano + 1, 1, 1];
  }
  return dias;
}

const calendario = criarCalendarioIngenuo();

function diaIngenuo(indice: number): DiaIngenuo {
  const dia = calendario[indice];
  if (!dia) throw new Error(`indice fora do calendario ingenuo: ${indice}`);
  return dia;
}

function casaIngenuo(r: Repeticao, inicio: DiaIngenuo, x: DiaIngenuo): boolean {
  switch (r.frequencia) {
    case "diaria":
      return (x.indice - inicio.indice) % r.intervalo === 0;
    case "semanal": {
      const domingoDoInicio = inicio.indice - inicio.semana;
      const semanas = Math.floor((x.indice - domingoDoInicio) / 7);
      return r.diasSemana.includes(x.semana) && semanas % r.intervalo === 0;
    }
    case "mensal": {
      const meses = (x.ano - inicio.ano) * 12 + x.mes - inicio.mes;
      if (meses % r.intervalo !== 0) return false;
      if (r.mensal.tipo === "diaDoMes") return x.dia === inicio.dia;
      const ordinalCasa = r.mensal.ordinal === -1 ? x.ultima : x.ordinal === r.mensal.ordinal;
      return x.semana === inicio.semana && ordinalCasa;
    }
    case "anual":
      return x.mes === inicio.mes && x.dia === inicio.dia && (x.ano - inicio.ano) % r.intervalo === 0;
  }
}

/** Todas as ocorrencias em [de, ate], andando um dia por vez desde o inicio. */
function expandirIngenuo(r: Repeticao, inicio: number, de: number, ate: number): string[] {
  const saida: string[] = [];
  let contadas = 0;
  for (let i = inicio; i <= ate; i++) {
    const x = diaIngenuo(i);
    if (r.termino.tipo === "em" && x.texto > r.termino.data) break;
    if (!casaIngenuo(r, diaIngenuo(inicio), x)) continue;
    contadas += 1;
    if (r.termino.tipo === "apos" && contadas > r.termino.ocorrencias) break;
    if (i >= de) saida.push(x.texto);
  }
  return saida;
}

const indicePorTexto = new Map(calendario.map((x) => [x.texto, x.indice]));

function indiceDe(texto: string): number {
  const indice = indicePorTexto.get(texto);
  if (indice === undefined) throw new Error(`data fora do calendario ingenuo: ${texto}`);
  return indice;
}

/**
 * Frequencia e intervalo, sem termino. Pesos: diaria 20 %, semanal 20 %, mensal
 * no dia do mes 10 %, mensal ordinal 30 % (40 % delas na "ultima") e anual 20 %.
 */
function sortearFrequencia(sorteio: () => number): Repeticao {
  const inteiro = (a: number, b: number) => a + Math.floor(sorteio() * (b - a + 1));
  const s = sorteio();
  const intervalo = s < 0.7 ? inteiro(1, 3) : s < 0.9 ? inteiro(4, 12) : inteiro(13, 99);
  const tipo = inteiro(0, 9);

  if (tipo <= 1) return { frequencia: "diaria", intervalo, termino: nunca };
  if (tipo <= 3) {
    const dias = [0, 1, 2, 3, 4, 5, 6].filter(() => sorteio() < 0.3);
    if (dias.length === 0) dias.push(inteiro(0, 6));
    if (sorteio() < 0.5) dias.reverse();
    return { frequencia: "semanal", intervalo, diasSemana: dias, termino: nunca };
  }
  if (tipo === 4) {
    return { frequencia: "mensal", intervalo, mensal: { tipo: "diaDoMes" }, termino: nunca };
  }
  if (tipo <= 7) {
    const ordinais = [1, 2, 3, 4] as const;
    const ordinal = sorteio() < 0.4 ? -1 : (ordinais[inteiro(0, 3)] ?? 1);
    return {
      frequencia: "mensal",
      intervalo,
      mensal: { tipo: "diaDaSemana", ordinal },
      termino: nunca,
    };
  }
  return { frequencia: "anual", intervalo, termino: nunca };
}

/**
 * Termino: nunca 30 %, em data 35 % e apos N 35 %. Em mais da metade dos "em",
 * a data e uma ocorrencia de verdade, para o UNTIL inclusivo ser posto a prova.
 */
function sortearTermino(
  sorteio: () => number,
  regra: Repeticao,
  inicio: number,
): Repeticao["termino"] {
  const inteiro = (a: number, b: number) => a + Math.floor(sorteio() * (b - a + 1));
  const t = sorteio();
  if (t < 0.3) return nunca;
  if (t < 0.65) {
    if (sorteio() < 0.6) {
      const ocorrencias = expandirIngenuo(regra, inicio, inicio, inicio + 3000);
      const alvo = ocorrencias[inteiro(0, Math.min(ocorrencias.length, 200) - 1)];
      if (alvo !== undefined) return { tipo: "em", data: d(alvo) };
    }
    return { tipo: "em", data: d(diaIngenuo(inicio + inteiro(-30, 3000)).texto) };
  }
  return { tipo: "apos", ocorrencias: sorteio() < 0.7 ? inteiro(1, 30) : inteiro(31, 999) };
}

function sortearRegra(sorteio: () => number, inicio: number): Repeticao {
  const dia = diaIngenuo(inicio);
  // Metade das series que comecam em 29/02 e anual: o caso que so cai em ano bissexto.
  const regra: Repeticao =
    dia.mes === 2 && dia.dia === 29 && sorteio() < 0.5
      ? { frequencia: "anual", intervalo: 1 + Math.floor(sorteio() * 3), termino: nunca }
      : sortearFrequencia(sorteio);
  return { ...regra, termino: sortearTermino(sorteio, regra, inicio) };
}

/**
 * Inicio sorteado entre 2003 e 2032. Em 40 % das vezes cai num dia de borda do
 * mesmo ano: 29/02 do proximo ano bissexto (40 % delas), dia 31 (30 %), dia 30
 * (15 %) ou 28/02 (15 %).
 */
function sortearInicio(sorteio: () => number): number {
  const indice = 365 * 3 + Math.floor(sorteio() * 365 * 30);
  if (sorteio() < 0.6) return indice;

  const ano = diaIngenuo(indice).ano;
  const mes = (meses: number[]) =>
    String(meses[Math.floor(sorteio() * meses.length)] ?? 1).padStart(2, "0");
  const s = sorteio();
  // Entre 2003 e 2032 o proximo multiplo de 4 e sempre bissexto.
  if (s < 0.4) return indiceDe(`${ano + ((4 - (ano % 4)) % 4)}-02-29`);
  if (s < 0.7) return indiceDe(`${ano}-${mes([1, 3, 5, 7, 8, 10, 12])}-31`);
  if (s < 0.85) return indiceDe(`${ano}-${mes([1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])}-30`);
  return indiceDe(`${ano}-02-28`);
}

/** O ultimo dia da serie (o `em`, ou a N-esima ocorrencia), se cair no calendario. */
function fimIngenuo(repeticao: Repeticao, inicio: number): number | null {
  switch (repeticao.termino.tipo) {
    case "nunca":
      return null;
    case "em":
      return indiceDe(repeticao.termino.data);
    case "apos": {
      const todas = expandirIngenuo(repeticao, inicio, inicio, calendario.length - 1);
      const ultima = todas.at(-1);
      return todas.length === repeticao.termino.ocorrencias && ultima ? indiceDe(ultima) : null;
    }
  }
}

/** Onde as duas listas comecam a divergir, para a mensagem de falha. */
function primeiraDiferenca(esperado: string[], obtido: string[]): string {
  let i = 0;
  while (i < esperado.length && esperado[i] === obtido[i]) i++;
  return (
    `${esperado.length} esperadas, ${obtido.length} obtidas; na posicao ${i}: ` +
    `esperado ${JSON.stringify(esperado[i] ?? null)}, obtido ${JSON.stringify(obtido[i] ?? null)}`
  );
}

const REGRAS_ALEATORIAS = 300;
const SEMENTE = 20261006;

// ---------------------------------------------------------------------------
// Referencia ingenua do inicio ancorado ("todas", fase 18), so no spec.

/**
 * A* e a primeira data desde a ancora que casa com a regra contada a partir
 * dela. S' e a menor data X entre o limite e A* cuja serie, comecando em X,
 * tem a mesma RRULE da que comeca em A*, tem X como ocorrencia e passa por A*.
 * O termino nao conta.
 */
function inicioAncoradoIngenuo(
  repeticao: Repeticao,
  ancora: number,
  limite: number,
): { inicio: string; ancora: string } | null {
  const r: Repeticao = { ...repeticao, termino: nunca };
  let efetiva = ancora;
  while (!casaIngenuo(r, diaIngenuo(ancora), diaIngenuo(efetiva))) efetiva += 1;
  const fim = diaIngenuo(efetiva);
  const rrule = paraRrule(r, d(fim.texto));
  for (let x = limite; x <= efetiva; x++) {
    const dia = diaIngenuo(x);
    if (
      casaIngenuo(r, dia, dia) &&
      casaIngenuo(r, dia, fim) &&
      paraRrule(r, d(dia.texto)) === rrule
    ) {
      return { inicio: dia.texto, ancora: fim.texto };
    }
  }
  return null;
}

/** Regras das quatro frequencias com intervalo de 1 a 4 e termino qualquer. */
function sortearRegraAncorada(sorteio: () => number, ancora: number): Repeticao {
  const inteiro = (a: number, b: number) => a + Math.floor(sorteio() * (b - a + 1));
  const intervalo = inteiro(1, 4);
  const tipo = inteiro(0, 9);
  let regra: Repeticao;
  if (tipo <= 1) {
    regra = { frequencia: "diaria", intervalo, termino: nunca };
  } else if (tipo <= 3) {
    const dias = [0, 1, 2, 3, 4, 5, 6].filter(() => sorteio() < 0.3);
    if (dias.length === 0) dias.push(inteiro(0, 6));
    regra = { frequencia: "semanal", intervalo, diasSemana: dias, termino: nunca };
  } else if (tipo <= 4) {
    regra = { frequencia: "mensal", intervalo, mensal: { tipo: "diaDoMes" }, termino: nunca };
  } else if (tipo <= 7) {
    const ordinais = [1, 2, 3, 4, -1] as const;
    const ordinal = ordinais[inteiro(0, 4)] ?? 1;
    regra = { frequencia: "mensal", intervalo, mensal: { tipo: "diaDaSemana", ordinal }, termino: nunca };
  } else {
    regra = { frequencia: "anual", intervalo, termino: nunca };
  }
  return { ...regra, termino: sortearTermino(sorteio, regra, ancora) };
}

// ---------------------------------------------------------------------------
// Custo: ~300 series misturadas, como em spikes/expansao/medir.mts.

/** Alvo de 300 ms do design 9 (PERIODO_MAXIMO_DIAS) para 300 series. */
const CUSTO_MAXIMO_MS = 300;

type Serie = { repeticao: Repeticao; inicio: DataCivil };

function criarSeriesDeCusto(primeiroDia: DataCivil): Serie[] {
  const sorteio = criarPrng(SEMENTE);
  const inteiro = (a: number, b: number) => a + Math.floor(sorteio() * (b - a + 1));
  const series: Serie[] = [];
  for (let i = 0; i < 300; i++) {
    const inicio = somarDias(primeiroDia, -inteiro(0, 365));
    const s = sorteio();
    const termino: Repeticao["termino"] =
      s < 0.6
        ? nunca
        : s < 0.8
          ? { tipo: "em", data: somarDias(inicio, inteiro(30, 4000)) }
          : { tipo: "apos", ocorrencias: inteiro(10, 999) };
    const tipo = i % 3;
    let repeticao: Repeticao;
    if (tipo === 0) {
      repeticao = { frequencia: "diaria", intervalo: inteiro(1, 3), termino };
    } else if (tipo === 1) {
      const dias = [...new Set(Array.from({ length: inteiro(1, 5) }, () => inteiro(0, 6)))];
      repeticao = { frequencia: "semanal", intervalo: inteiro(1, 2), diasSemana: dias, termino };
    } else {
      const ordinais = [1, 2, 3, 4, -1] as const;
      const mensal =
        i % 2 === 0
          ? ({ tipo: "diaDoMes" } as const)
          : ({ tipo: "diaDaSemana", ordinal: ordinais[i % 5] ?? 1 } as const);
      repeticao = { frequencia: "mensal", intervalo: inteiro(1, 2), mensal, termino };
    }
    // A data de inicio e a primeira ocorrencia (design 3).
    series.push({ repeticao, inicio: normalizarInicio(repeticao, inicio) });
  }
  return series;
}

// ---------------------------------------------------------------------------

describe("MotorRepeticao", () => {
  describe("normalizarInicio", () => {
    it("mantem a data quando ela ja casa com a regra", () => {
      expect(normalizarInicio(diaria, d("2026-10-06"))).toBe("2026-10-06");
      expect(normalizarInicio(cadaTerca, d("2026-10-06"))).toBe("2026-10-06");
      expect(normalizarInicio(noDiaDoMes, d("2026-01-31"))).toBe("2026-01-31");
      expect(normalizarInicio(anual, d("2024-02-29"))).toBe("2024-02-29");
    });

    it("terca com semanal as segundas e quartas passa para a quarta", () => {
      expect(normalizarInicio(segundaEQuarta, d("2026-10-06"))).toBe("2026-10-07");
    });

    it("na ultima terca, uma data no comeco do mes passa para a ultima", () => {
      expect(normalizarInicio(ultimaDoMes, d("2026-10-06"))).toBe("2026-10-27");
    });

    it("na primeira terca, a segunda terca passa para a primeira do mes seguinte", () => {
      expect(normalizarInicio(primeiraTerca, d("2026-10-13"))).toBe("2026-11-03");
      expect(normalizarInicio({ ...primeiraTerca, intervalo: 2 }, d("2026-10-13"))).toBe(
        "2026-12-01",
      );
    });

    it("a cada 2 semanas, um sabado passa para a semana que conta, nao para a seguinte", () => {
      // A semana de 04 a 10/10 conta (a do inicio) e ja passou; a proxima e a de 18/10.
      expect(normalizarInicio(segundaEQuartaCada2, d("2026-10-10"))).toBe("2026-10-19");
    });

    it("ignora o termino", () => {
      const ate06: Repeticao = { ...segundaEQuarta, termino: { tipo: "em", data: d("2026-10-06") } };
      expect(normalizarInicio(ate06, d("2026-10-06"))).toBe("2026-10-07");
    });
  });

  describe("expandir", () => {
    it("diariamente", () => {
      expect(expandir(diaria, d("2026-10-06"), d("2026-10-06"), d("2026-10-12"))).toEqual(
        lista(
          "2026-10-06",
          "2026-10-07",
          "2026-10-08",
          "2026-10-09",
          "2026-10-10",
          "2026-10-11",
          "2026-10-12",
        ),
      );
    });

    it("semanal: cada terca-feira, sem nada antes do inicio", () => {
      expect(expandir(cadaTerca, d("2026-10-06"), d("2026-09-01"), d("2026-10-31"))).toEqual(
        lista("2026-10-06", "2026-10-13", "2026-10-20", "2026-10-27"),
      );
    });

    it("mensal na primeira terca-feira", () => {
      expect(expandir(primeiraTerca, d("2026-10-06"), d("2026-10-01"), d("2027-01-31"))).toEqual(
        lista("2026-10-06", "2026-11-03", "2026-12-01", "2027-01-05"),
      );
    });

    it("mensal na ultima terca-feira", () => {
      expect(expandir(ultimaDoMes, d("2026-10-27"), d("2026-10-01"), d("2027-01-31"))).toEqual(
        lista("2026-10-27", "2026-11-24", "2026-12-29", "2027-01-26"),
      );
    });

    it("mensal no dia 6", () => {
      expect(expandir(noDiaDoMes, d("2026-10-06"), d("2026-10-01"), d("2027-01-31"))).toEqual(
        lista("2026-10-06", "2026-11-06", "2026-12-06", "2027-01-06"),
      );
    });

    it("anual em 6 de outubro", () => {
      expect(expandir(anual, d("2026-10-06"), d("2026-01-01"), d("2029-12-31"))).toEqual(
        lista("2026-10-06", "2027-10-06", "2028-10-06", "2029-10-06"),
      );
    });

    it("todos os dias uteis", () => {
      expect(expandir(diasUteis, d("2026-10-06"), d("2026-10-06"), d("2026-10-18"))).toEqual(
        lista(
          "2026-10-06",
          "2026-10-07",
          "2026-10-08",
          "2026-10-09",
          "2026-10-12",
          "2026-10-13",
          "2026-10-14",
          "2026-10-15",
          "2026-10-16",
        ),
      );
    });

    it("mensal no dia 31 pula os meses sem dia 31", () => {
      expect(expandir(noDiaDoMes, d("2026-01-31"), d("2026-01-01"), d("2026-12-31"))).toEqual(
        lista(
          "2026-01-31",
          "2026-03-31",
          "2026-05-31",
          "2026-07-31",
          "2026-08-31",
          "2026-10-31",
          "2026-12-31",
        ),
      );
    });

    it("anual em 29/02 so cai nos anos bissextos", () => {
      expect(expandir(anual, d("2024-02-29"), d("2024-01-01"), d("2032-12-31"))).toEqual(
        lista("2024-02-29", "2028-02-29", "2032-02-29"),
      );
    });

    it("ultima sexta-feira, em meses de 5 e de 4 sextas", () => {
      // Outubro/2026 e janeiro/2027 tem 5 sextas; novembro e dezembro, 4.
      expect(expandir(ultimaDoMes, d("2026-10-30"), d("2026-10-01"), d("2027-01-31"))).toEqual(
        lista("2026-10-30", "2026-11-27", "2026-12-25", "2027-01-29"),
      );
    });

    it("a cada 2 semanas as segundas e quartas, comecando numa quarta", () => {
      expect(
        expandir(segundaEQuartaCada2, d("2026-10-07"), d("2026-10-04"), d("2026-11-21")),
      ).toEqual(
        lista("2026-10-07", "2026-10-19", "2026-10-21", "2026-11-02", "2026-11-04", "2026-11-16", "2026-11-18"),
      );
    });

    it("COUNT=5 consultado a partir da 3a ocorrencia conta desde o inicio", () => {
      expect(
        expandir(tercaCincoVezes, d("2026-10-06"), d("2026-10-20"), d("2026-12-31")),
      ).toEqual(lista("2026-10-20", "2026-10-27", "2026-11-03"));
    });

    it("UNTIL igual a uma ocorrencia inclui essa ocorrencia", () => {
      expect(expandir(tercaAte27, d("2026-10-06"), d("2026-10-01"), d("2026-12-31"))).toEqual(
        lista("2026-10-06", "2026-10-13", "2026-10-20", "2026-10-27"),
      );
    });

    it("intervalo invertido ou depois do termino nao tem ocorrencias", () => {
      expect(expandir(diaria, d("2026-10-06"), d("2026-10-12"), d("2026-10-06"))).toEqual([]);
      expect(expandir(tercaAte27, d("2026-10-06"), d("2026-10-28"), d("2026-12-31"))).toEqual([]);
    });

    it(`confere com a referencia ingenua em ${REGRAS_ALEATORIAS} regras aleatorias`, () => {
      const sorteio = criarPrng(SEMENTE);
      const inteiro = (a: number, b: number) => a + Math.floor(sorteio() * (b - a + 1));
      let comparadas = 0;
      let ocorrencias = 0;
      const divergencias: string[] = [];

      for (let n = 0; n < REGRAS_ALEATORIAS; n++) {
        const inicio = sortearInicio(sorteio);
        const repeticao = sortearRegra(sorteio, inicio);
        const fim = fimIngenuo(repeticao, inicio);
        for (let k = 0; k < 3; k++) {
          // O terceiro intervalo, quando a serie tem fim, passa por cima dele.
          let de: number;
          let ate: number;
          if (k === 2 && fim !== null) {
            de = Math.max(0, fim - inteiro(0, 400));
            ate = Math.min(calendario.length - 1, fim + inteiro(0, 400));
          } else {
            de = inicio + inteiro(-400, 3000);
            ate = de + inteiro(0, 900);
          }
          const contexto = JSON.stringify({
            repeticao,
            inicio: diaIngenuo(inicio).texto,
            de: diaIngenuo(de).texto,
            ate: diaIngenuo(ate).texto,
          });
          const esperado = expandirIngenuo(repeticao, inicio, de, ate);
          const obtido = expandir(
            repeticao,
            d(diaIngenuo(inicio).texto),
            d(diaIngenuo(de).texto),
            d(diaIngenuo(ate).texto),
          );
          if (JSON.stringify(obtido) !== JSON.stringify(esperado)) {
            divergencias.push(`${contexto}: ${primeiraDiferenca(esperado, obtido)}`);
          }
          comparadas += 1;
          ocorrencias += esperado.length;
        }
      }

      expect(
        divergencias.slice(0, 5),
        `${divergencias.length} de ${comparadas} comparacoes divergem da referencia`,
      ).toEqual([]);
      expect(comparadas).toBe(REGRAS_ALEATORIAS * 3);
      // Sem ocorrencias suficientes a comparacao nao provaria nada.
      expect(ocorrencias).toBeGreaterThan(10_000);
    });

    it(
      `${REGRAS_ALEATORIAS} series misturadas em PERIODO_MAXIMO_DIAS levam menos de ${CUSTO_MAXIMO_MS} ms`,
      () => {
        const de = d("2021-01-01");
        const ate = somarDias(de, PERIODO_MAXIMO_DIAS - 1);
        const series = criarSeriesDeCusto(de);
        const rodar = (): number => {
          let total = 0;
          for (const s of series) total += expandir(s.repeticao, s.inicio, de, ate).length;
          return total;
        };

        // Uma rodada de aquecimento e o melhor de tres, para nao medir ruido
        // (o spike da fase 01 tomou a mediana de 7 depois de 2 de aquecimento).
        const frio = performance.now();
        const ocorrencias = rodar();
        const tempos: number[] = [performance.now() - frio];
        for (let i = 0; i < 3; i++) {
          const t0 = performance.now();
          rodar();
          tempos.push(performance.now() - t0);
        }
        const melhor = Math.min(...tempos.slice(1));

        console.info(
          `custo: ${series.length} series, ${ocorrencias} ocorrencias, ` +
            `${PERIODO_MAXIMO_DIAS} dias: aquecimento ${tempos[0]?.toFixed(1)} ms, ` +
            `depois ${tempos.slice(1).map((t) => t.toFixed(1)).join(" / ")} ms`,
        );
        expect(ocorrencias).toBeGreaterThan(200_000);
        expect(melhor).toBeLessThan(CUSTO_MAXIMO_MS);
      },
      60_000,
    );
  });

  describe("ocorrenciaExiste", () => {
    it("reconhece as ocorrencias e so elas", () => {
      expect(ocorrenciaExiste(tercaCincoVezes, d("2026-10-06"), d("2026-10-06"))).toBe(true);
      expect(ocorrenciaExiste(tercaCincoVezes, d("2026-10-06"), d("2026-11-03"))).toBe(true);
      expect(ocorrenciaExiste(tercaCincoVezes, d("2026-10-06"), d("2026-10-14"))).toBe(false);
      expect(ocorrenciaExiste(cadaTerca, d("2026-10-06"), d("2026-09-29"))).toBe(false);
    });

    it("respeita o COUNT e o UNTIL", () => {
      expect(ocorrenciaExiste(tercaCincoVezes, d("2026-10-06"), d("2026-11-10"))).toBe(false);
      expect(ocorrenciaExiste(tercaAte27, d("2026-10-06"), d("2026-10-27"))).toBe(true);
      expect(ocorrenciaExiste(tercaAte27, d("2026-10-06"), d("2026-11-03"))).toBe(false);
    });

    it("o dia 31 nao existe em abril", () => {
      expect(ocorrenciaExiste(noDiaDoMes, d("2026-01-31"), d("2026-04-30"))).toBe(false);
      expect(ocorrenciaExiste(noDiaDoMes, d("2026-01-31"), d("2026-05-31"))).toBe(true);
    });

    it("confere com a referencia ingenua em regras aleatorias", () => {
      const sorteio = criarPrng(SEMENTE + 1);
      const inteiro = (a: number, b: number) => a + Math.floor(sorteio() * (b - a + 1));
      for (let n = 0; n < REGRAS_ALEATORIAS; n++) {
        const inicio = sortearInicio(sorteio);
        const repeticao = sortearRegra(sorteio, inicio);
        const ocorrencias = expandirIngenuo(repeticao, inicio, inicio, inicio + 1500);
        // Metade das datas e ocorrencia, metade e um dia qualquer.
        const datas = [
          ...ocorrencias.filter(() => sorteio() < 0.05),
          ...Array.from({ length: 5 }, () => diaIngenuo(inicio + inteiro(-10, 1500)).texto),
        ];
        for (const data of datas) {
          expect(
            ocorrenciaExiste(repeticao, d(diaIngenuo(inicio).texto), d(data)),
            JSON.stringify({ repeticao, inicio: diaIngenuo(inicio).texto, data }),
          ).toBe(ocorrencias.includes(data));
        }
      }
    });
  });

  describe("truncarAntes", () => {
    it("com COUNT vira em, na ultima data valida antes da data", () => {
      expect(truncarAntes(tercaCincoVezes, d("2026-10-06"), d("2026-10-27"))).toEqual({
        ...cadaTerca,
        termino: { tipo: "em", data: "2026-10-20" },
      });
      expect(truncarAntes(tercaCincoVezes, d("2026-10-06"), d("2026-10-21"))).toEqual({
        ...cadaTerca,
        termino: { tipo: "em", data: "2026-10-20" },
      });
      // Depois do fim, a ultima e a 5a ocorrencia.
      expect(truncarAntes(tercaCincoVezes, d("2026-10-06"), d("2026-11-10"))).toEqual({
        ...cadaTerca,
        termino: { tipo: "em", data: "2026-11-03" },
      });
    });

    it("sem termino, ou com termino depois, termina na vespera", () => {
      expect(truncarAntes(cadaTerca, d("2026-10-06"), d("2026-10-27"))).toEqual({
        ...cadaTerca,
        termino: { tipo: "em", data: "2026-10-26" },
      });
      const ate31: Repeticao = { ...cadaTerca, termino: { tipo: "em", data: d("2026-12-31") } };
      expect(truncarAntes(ate31, d("2026-10-06"), d("2026-10-27"))).toEqual({
        ...cadaTerca,
        termino: { tipo: "em", data: "2026-10-26" },
      });
    });

    it("um termino que ja vem antes nao muda", () => {
      const ate13: Repeticao = { ...cadaTerca, termino: { tipo: "em", data: d("2026-10-13") } };
      expect(truncarAntes(ate13, d("2026-10-06"), d("2026-10-27"))).toEqual(ate13);
    });

    it("no inicio, ou antes dele, nenhuma ocorrencia sobra", () => {
      expect(truncarAntes(tercaCincoVezes, d("2026-10-06"), d("2026-10-06"))).toBeNull();
      expect(truncarAntes(cadaTerca, d("2026-10-06"), d("2026-10-01"))).toBeNull();
    });
  });

  describe("restanteApos", () => {
    it("com COUNT, conta as ocorrencias que ainda faltavam", () => {
      expect(restanteApos(tercaCincoVezes, d("2026-10-06"), d("2026-10-20"))).toEqual({
        ...cadaTerca,
        termino: { tipo: "apos", ocorrencias: 3 },
      });
      expect(restanteApos(tercaCincoVezes, d("2026-10-06"), d("2026-11-03"))).toEqual({
        ...cadaTerca,
        termino: { tipo: "apos", ocorrencias: 1 },
      });
      expect(restanteApos(tercaCincoVezes, d("2026-10-06"), d("2026-10-06"))).toEqual(
        tercaCincoVezes,
      );
    });

    it("o em e o nunca se mantem", () => {
      expect(restanteApos(tercaAte27, d("2026-10-06"), d("2026-10-20"))).toEqual(tercaAte27);
      expect(restanteApos(cadaTerca, d("2026-10-06"), d("2026-10-20"))).toEqual(cadaTerca);
    });

    it("depois do fim da serie, nenhuma ocorrencia sobra", () => {
      expect(restanteApos(tercaCincoVezes, d("2026-10-06"), d("2026-11-10"))).toBeNull();
      expect(restanteApos(tercaAte27, d("2026-10-06"), d("2026-11-03"))).toBeNull();
    });

    it("junto com truncarAntes, parte a serie sem perder nem repetir ocorrencia (referencia ingenua)", () => {
      const sorteio = criarPrng(SEMENTE + 2);
      const inteiro = (a: number, b: number) => a + Math.floor(sorteio() * (b - a + 1));
      let partidas = 0;
      for (let n = 0; n < REGRAS_ALEATORIAS; n++) {
        const inicio = sortearInicio(sorteio);
        const repeticao = sortearRegra(sorteio, inicio);
        const ocorrencias = expandirIngenuo(repeticao, inicio, inicio, inicio + 3000);
        const corte = ocorrencias[inteiro(0, ocorrencias.length - 1)];
        if (corte === undefined) continue;
        const indiceCorte = calendario.findIndex((x) => x.texto === corte);
        const ini = d(diaIngenuo(inicio).texto);
        const contexto = JSON.stringify({ repeticao, inicio: ini, corte });

        const antes = truncarAntes(repeticao, ini, d(corte));
        const esperadoAntes = expandirIngenuo(repeticao, inicio, inicio, indiceCorte - 1);
        if (esperadoAntes.length === 0) {
          expect(antes, contexto).toBeNull();
        } else {
          expect(antes, contexto).not.toBeNull();
          if (antes) {
            expect(expandir(antes, ini, ini, d(diaIngenuo(inicio + 3400).texto)), contexto).toEqual(
              esperadoAntes,
            );
          }
        }

        const depois = restanteApos(repeticao, ini, d(corte));
        expect(depois, contexto).not.toBeNull();
        if (depois) {
          const fim = indiceCorte + 1500;
          expect(expandir(depois, d(corte), d(corte), d(diaIngenuo(fim).texto)), contexto).toEqual(
            expandirIngenuo(repeticao, inicio, indiceCorte, fim),
          );
        }
        partidas += 1;
      }
      expect(partidas).toBeGreaterThan(REGRAS_ALEATORIAS / 2);
    });
  });

  describe("deslocar", () => {
    const segundaEQuartaAPartirDe05: [Repeticao, DataCivil] = [segundaEQuarta, d("2026-10-05")];

    it("semanal (seg, qua) por +2 vira (qua, sex)", () => {
      expect(deslocar(...segundaEQuartaAPartirDe05, 2)).toEqual({
        repeticao: { ...segundaEQuarta, diasSemana: [3, 5] },
        inicio: "2026-10-07",
      });
    });

    it("semanal (seg, qua) por -1 vira (dom, ter)", () => {
      expect(deslocar(...segundaEQuartaAPartirDe05, -1)).toEqual({
        repeticao: { ...segundaEQuarta, diasSemana: [0, 2] },
        inicio: "2026-10-04",
      });
    });

    it("semanal que passa do sabado volta ao domingo, em ordem", () => {
      const sextaESabado: Repeticao = { ...segundaEQuarta, diasSemana: [5, 6] };
      expect(deslocar(sextaESabado, d("2026-10-09"), 2)).toEqual({
        repeticao: { ...segundaEQuarta, diasSemana: [0, 1] },
        inicio: "2026-10-11",
      });
    });

    it("semanal que volta do domingo vai ao sabado, tambem por mais de uma semana", () => {
      const domingoEQuarta: Repeticao = { ...segundaEQuarta, diasSemana: [0, 3] };
      expect(deslocar(domingoEQuarta, d("2026-10-04"), -1)).toEqual({
        repeticao: { ...segundaEQuarta, diasSemana: [2, 6] },
        inicio: "2026-10-03",
      });
      expect(deslocar(domingoEQuarta, d("2026-10-04"), -8)).toEqual({
        repeticao: { ...segundaEQuarta, diasSemana: [2, 6] },
        inicio: "2026-09-26",
      });
    });

    it("mensal no dia do mes, anual e diaria so mudam o inicio", () => {
      expect(deslocar(noDiaDoMes, d("2026-10-06"), 3)).toEqual({
        repeticao: noDiaDoMes,
        inicio: "2026-10-09",
      });
      expect(deslocar(anual, d("2026-10-06"), 30)).toEqual({ repeticao: anual, inicio: "2026-11-05" });
      expect(deslocar(tercaCincoVezes, d("2026-10-06"), 7)).toEqual({
        repeticao: tercaCincoVezes,
        inicio: "2026-10-13",
      });
    });

    it("mensal ordinal recalcula o ordinal do novo inicio", () => {
      // Primeira terca (06/10) + 1 = primeira quarta.
      expect(deslocar(primeiraTerca, d("2026-10-06"), 1)).toEqual({
        repeticao: primeiraTerca,
        inicio: "2026-10-07",
      });
      // Primeira terca + 21 = 27/10, a quarta terca (e ultima): fica "quarta".
      expect(deslocar(primeiraTerca, d("2026-10-06"), 21)).toEqual({
        repeticao: { ...primeiraTerca, mensal: { tipo: "diaDaSemana", ordinal: 4 } },
        inicio: "2026-10-27",
      });
      // Primeira terca + 24 = 30/10, a quinta sexta: so pode ser "ultima".
      expect(deslocar(primeiraTerca, d("2026-10-06"), 24)).toEqual({
        repeticao: { ...primeiraTerca, mensal: { tipo: "diaDaSemana", ordinal: -1 } },
        inicio: "2026-10-30",
      });
      // Ultima terca (27/10) - 7 = 20/10, a terceira, que nao e a ultima.
      expect(deslocar(ultimaDoMes, d("2026-10-27"), -7)).toEqual({
        repeticao: { ...ultimaDoMes, mensal: { tipo: "diaDaSemana", ordinal: 3 } },
        inicio: "2026-10-20",
      });
      // Ultima sexta (30/10) - 3 = 27/10, ultima terca: continua "ultima".
      expect(deslocar(ultimaDoMes, d("2026-10-30"), -3)).toEqual({
        repeticao: ultimaDoMes,
        inicio: "2026-10-27",
      });
    });

    it("o em anda junto", () => {
      expect(deslocar(tercaAte27, d("2026-10-06"), 2)).toEqual({
        repeticao: { ...tercaAte27, diasSemana: [4], termino: { tipo: "em", data: "2026-10-29" } },
        inicio: "2026-10-08",
      });
    });
  });

  // Fase 18: "todas" ancora a regra na ocorrencia (a ancora) e volta ate o
  // limite (o inicio antigo andado d dias).
  describe("inicioAncorado", () => {
    const ancorado = (r: Repeticao, ancora: string, limite: string) =>
      inicioAncorado(r, d(ancora), d(limite));

    it("anual, mensal no dia e mensal ordinal pedidas na de 06/10 de uma diaria desde 01/10 comecam em 06/10", () => {
      for (const r of [anual, noDiaDoMes, primeiraTerca]) {
        expect(ancorado(r, "2026-10-06", "2026-10-01")).toEqual({
          repeticao: r,
          inicio: "2026-10-06",
          ancora: "2026-10-06",
        });
      }
    });

    it("diaria a cada 2 na de 06/10 volta ate 02/10, a primeira desde 01/10 que passa por 06/10", () => {
      const cada2: Repeticao = { ...diaria, intervalo: 2 };
      expect(ancorado(cada2, "2026-10-06", "2026-10-01")).toEqual({
        repeticao: cada2,
        inicio: "2026-10-02",
        ancora: "2026-10-06",
      });
    });

    it("primeira terca na de 06/10 com limite 01/01 volta ate a primeira terca de janeiro", () => {
      expect(ancorado(primeiraTerca, "2026-10-06", "2026-01-01").inicio).toBe("2026-01-06");
    });

    it("mensal no dia 5 ancorada em 05/12 com limite 04/11 comeca em 05/11", () => {
      expect(ancorado(noDiaDoMes, "2026-12-05", "2026-11-04")).toEqual({
        repeticao: noDiaDoMes,
        inicio: "2026-11-05",
        ancora: "2026-12-05",
      });
    });

    it("segunda quinta em 12/11 com limite 15/10 comeca em 12/11: a de outubro (08/10) fica antes", () => {
      const segunda: Repeticao = { ...primeiraTerca, mensal: { tipo: "diaDaSemana", ordinal: 2 } };
      expect(ancorado(segunda, "2026-11-12", "2026-10-15").inicio).toBe("2026-11-12");
      expect(ancorado(segunda, "2026-11-12", "2026-10-08").inicio).toBe("2026-10-08");
    });

    it("dias uteis em 09/10 com limite 07/10 comecam em 07/10", () => {
      expect(ancorado(diasUteis, "2026-10-09", "2026-10-07")).toEqual({
        repeticao: diasUteis,
        inicio: "2026-10-07",
        ancora: "2026-10-09",
      });
    });

    it("a ancora que nao casa passa para a primeira data seguinte que casa: segunda e quarta pedida numa terca", () => {
      expect(ancorado(segundaEQuarta, "2026-10-06", "2026-09-29")).toEqual({
        repeticao: segundaEQuarta,
        inicio: "2026-09-30",
        ancora: "2026-10-07",
      });
      // Na primeira terca, a 2a terca passa para a primeira do mes seguinte.
      expect(ancorado(primeiraTerca, "2026-10-13", "2026-10-13")).toEqual({
        repeticao: primeiraTerca,
        inicio: "2026-11-03",
        ancora: "2026-11-03",
      });
    });

    it("no dia 31, os meses sem dia 31 ficam de fora", () => {
      expect(ancorado(noDiaDoMes, "2026-05-31", "2026-02-01").inicio).toBe("2026-03-31");
      expect(ancorado(noDiaDoMes, "2026-05-31", "2026-04-01").inicio).toBe("2026-05-31");
    });

    it("em 29/02, so os anos bissextos contam, e 2100 nao e bissexto", () => {
      expect(ancorado(anual, "2028-02-29", "2025-01-01").inicio).toBe("2028-02-29");
      expect(ancorado(anual, "2028-02-29", "2023-06-01").inicio).toBe("2024-02-29");
      expect(ancorado(anual, "2104-02-29", "2097-01-01").inicio).toBe("2104-02-29");
      expect(ancorado(anual, "2104-02-29", "2095-06-01").inicio).toBe("2096-02-29");
    });

    it("o a cada N de cada frequencia conta a partir da ancora", () => {
      const diariaCada3: Repeticao = { ...diaria, intervalo: 3 };
      expect(ancorado(diariaCada3, "2026-10-10", "2026-10-01").inicio).toBe("2026-10-01");
      expect(ancorado(diariaCada3, "2026-10-10", "2026-10-02").inicio).toBe("2026-10-04");
      // Quarta 21/10, semana de 18/10: as semanas que contam sao 04/10 e 18/10.
      expect(ancorado(segundaEQuartaCada2, "2026-10-21", "2026-10-06").inicio).toBe("2026-10-07");
      expect(ancorado(segundaEQuartaCada2, "2026-10-21", "2026-10-08").inicio).toBe("2026-10-19");
      const noDiaCada2: Repeticao = { ...noDiaDoMes, intervalo: 2 };
      expect(ancorado(noDiaCada2, "2026-10-06", "2026-07-01").inicio).toBe("2026-08-06");
      // Ultima terca a cada 3 meses: outubro, julho, abril e janeiro.
      const ultimaCada3: Repeticao = { ...ultimaDoMes, intervalo: 3 };
      expect(ancorado(ultimaCada3, "2026-10-27", "2026-01-01").inicio).toBe("2026-01-27");
      const anualCada2: Repeticao = { ...anual, intervalo: 2 };
      expect(ancorado(anualCada2, "2026-10-06", "2023-01-01").inicio).toBe("2024-10-06");
      const anualCada4: Repeticao = { ...anual, intervalo: 4 };
      expect(ancorado(anualCada4, "2032-02-29", "2023-06-01").inicio).toBe("2024-02-29");
    });

    it("com o limite na ancora, o inicio e a ancora (a primeira ocorrencia)", () => {
      expect(ancorado(segundaEQuartaCada2, "2026-10-21", "2026-10-21").inicio).toBe("2026-10-21");
      expect(ancorado(anual, "2026-10-06", "2026-10-06").inicio).toBe("2026-10-06");
    });

    it("ignora o termino", () => {
      const ate13: Repeticao = { ...cadaTerca, termino: { tipo: "em", data: d("2026-10-13") } };
      expect(ancorado(ate13, "2026-10-27", "2026-10-01")).toEqual({
        repeticao: ate13,
        inicio: "2026-10-06",
        ancora: "2026-10-27",
      });
      expect(ancorado(tercaCincoVezes, "2027-03-02", "2026-10-01").inicio).toBe("2026-10-06");
    });

    it(`confere com a referencia ingenua em ${REGRAS_ALEATORIAS} regras aleatorias, nas quatro frequencias`, () => {
      const semente = SEMENTE + 3;
      const sorteio = criarPrng(semente);
      const inteiro = (a: number, b: number) => a + Math.floor(sorteio() * (b - a + 1));
      const divergencias: string[] = [];
      const frequencias = new Set<string>();
      let antesDaAncora = 0;

      for (let n = 0; n < REGRAS_ALEATORIAS; n++) {
        const ancora = sortearInicio(sorteio);
        const repeticao = sortearRegraAncorada(sorteio, ancora);
        const limite = sorteio() < 0.15 ? ancora : Math.max(0, ancora - inteiro(0, 1500));
        const contexto = JSON.stringify({
          repeticao,
          ancora: diaIngenuo(ancora).texto,
          limite: diaIngenuo(limite).texto,
        });
        const esperado = inicioAncoradoIngenuo(repeticao, ancora, limite);
        const obtido = inicioAncorado(
          repeticao,
          d(diaIngenuo(ancora).texto),
          d(diaIngenuo(limite).texto),
        );
        const real = { inicio: obtido.inicio, ancora: obtido.ancora };
        if (JSON.stringify(real) !== JSON.stringify(esperado)) {
          divergencias.push(
            `${contexto}: esperado ${JSON.stringify(esperado)}, obtido ${JSON.stringify(real)}`,
          );
        }
        if (JSON.stringify(obtido.repeticao) !== JSON.stringify(repeticao)) {
          divergencias.push(`${contexto}: a regra mudou para ${JSON.stringify(obtido.repeticao)}`);
        }
        frequencias.add(repeticao.frequencia);
        if (esperado !== null && esperado.inicio < esperado.ancora) antesDaAncora += 1;
      }

      expect(
        divergencias.slice(0, 5),
        `semente ${semente}: ${divergencias.length} de ${REGRAS_ALEATORIAS} casos divergem da referencia`,
      ).toEqual([]);
      expect([...frequencias].sort()).toEqual(["anual", "diaria", "mensal", "semanal"]);
      // Sem casos em que o inicio volta antes da ancora, a comparacao nao provaria nada.
      expect(antesDaAncora).toBeGreaterThan(REGRAS_ALEATORIAS / 2);
    });
  });
});
