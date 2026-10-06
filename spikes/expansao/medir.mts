// Spike da fase 01 (parte D): custo de expandir repeticoes, dia a dia, num
// periodo de PERIODO_MAXIMO_DIAS. Rode da raiz do repositorio:
//   node spikes/expansao/medir.mts
// (Node >= 23.6 remove os tipos sozinho; importa o DataCivil real da API.)
import {
  dataCivil,
  diaDaSemana,
  diasEntre,
  ehUltimaNoMes,
  ordinalNoMes,
  somarDias,
  type DataCivil,
} from "../../api/src/modulos/data-civil/DataCivil.ts";

const PERIODO_DIAS = Number(process.argv[2] ?? 3660);
const INICIO = dataCivil("2021-01-01");
const FIM = somarDias(INICIO, PERIODO_DIAS - 1);

type Regra =
  | { tipo: "diaria"; intervalo: number }
  | { tipo: "semanal"; intervalo: number; dias: number[] }
  | { tipo: "mensal-dia"; intervalo: number; dia: number }
  | { tipo: "mensal-ordinal"; intervalo: number; dow: number; ordinal: number };
type Termino = { tipo: "nunca" } | { tipo: "data"; data: DataCivil } | { tipo: "apos"; n: number };
type Serie = { id: number; inicio: DataCivil; regra: Regra; termino: Termino; peso: number; excecoes: Map<string, "excluida" | "concluida"> };
type Ocorrencia = { serie: number; data: string; peso: number; concluida: boolean };

function gerador(semente: number): () => number {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function criarSeries(tipos: Regra["tipo"][], semente = 20261006): Serie[] {
  const r = gerador(semente);
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  return tipos.map((tipo, id) => {
    const inicio = somarDias(INICIO, int(-365, 365));
    const regra: Regra =
      tipo === "diaria" ? { tipo, intervalo: int(1, 3) }
      : tipo === "semanal" ? { tipo, intervalo: int(1, 2), dias: [...new Set(Array.from({ length: int(1, 5) }, () => int(0, 6)))] }
      : tipo === "mensal-dia" ? { tipo, intervalo: int(1, 2), dia: int(1, 31) }
      : { tipo, intervalo: 1, dow: int(0, 6), ordinal: int(1, 5) };
    const sorteio = r();
    const termino: Termino = sorteio < 0.6 ? { tipo: "nunca" }
      : sorteio < 0.8 ? { tipo: "data", data: somarDias(inicio, int(30, 4000)) }
      : { tipo: "apos", n: int(10, 999) };
    const excecoes = new Map<string, "excluida" | "concluida">();
    for (let i = 0; i < 20; i += 1) {
      excecoes.set(somarDias(INICIO, int(0, PERIODO_DIAS - 1)), r() < 0.3 ? "excluida" : "concluida");
    }
    return { id, inicio, regra, termino, peso: int(1, 10), excecoes };
  });
}

// ---------- V1: por serie, dia a dia, cada teste via DataCivil (strings) ----------
function mesesEntre(a: DataCivil, b: DataCivil): number {
  return (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
}

function casaV1(s: Serie, d: DataCivil): boolean {
  const g = s.regra;
  switch (g.tipo) {
    case "diaria":
      return diasEntre(s.inicio, d) % g.intervalo === 0;
    case "semanal": {
      const semanas = Math.floor((diasEntre(s.inicio, d) + diaDaSemana(s.inicio)) / 7);
      return g.dias.includes(diaDaSemana(d)) && semanas % g.intervalo === 0;
    }
    case "mensal-dia":
      return Number(d.slice(8)) === g.dia && mesesEntre(s.inicio, d) % g.intervalo === 0;
    case "mensal-ordinal":
      return diaDaSemana(d) === g.dow && (g.ordinal === 5 ? ehUltimaNoMes(d) : ordinalNoMes(d) === g.ordinal);
  }
}

function expandirV1(series: Serie[]): Ocorrencia[] {
  const saida: Ocorrencia[] = [];
  for (const s of series) {
    const limite = s.termino.tipo === "data" && s.termino.data < FIM ? s.termino.data : FIM;
    let contadas = 0;
    for (let d = s.inicio; d <= limite; d = somarDias(d, 1)) {
      if (!casaV1(s, d)) continue;
      contadas += 1;
      if (s.termino.tipo === "apos" && contadas > s.termino.n) break;
      if (d < INICIO) continue;
      const ex = s.excecoes.get(d);
      if (ex === "excluida") continue;
      saida.push({ serie: s.id, data: d, peso: s.peso, concluida: ex === "concluida" });
    }
  }
  return saida;
}

// ---------- V2: dias pre-calculados uma vez (inteiros), series por cima ----------
type Dia = { texto: string; abs: number; dow: number; dom: number; mes: number; ord: number; ultima: boolean };

function calendario(de: DataCivil, ate: DataCivil): Dia[] {
  const dias: Dia[] = [];
  const base = Date.UTC(Number(de.slice(0, 4)), Number(de.slice(5, 7)) - 1, Number(de.slice(8)));
  const total = diasEntre(de, ate);
  for (let i = 0; i <= total; i += 1) {
    const t = new Date(base + i * 86_400_000);
    const ano = t.getUTCFullYear(), mes = t.getUTCMonth(), dom = t.getUTCDate();
    const diasNoMes = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
    dias.push({ texto: t.toISOString().slice(0, 10), abs: Math.round(base / 86_400_000) + i, dow: t.getUTCDay(), dom, mes: ano * 12 + mes, ord: Math.floor((dom - 1) / 7) + 1, ultima: dom + 7 > diasNoMes });
  }
  return dias;
}

function casaV2(g: Regra, ini: Dia, d: Dia): boolean {
  switch (g.tipo) {
    case "diaria": return (d.abs - ini.abs) % g.intervalo === 0;
    case "semanal": return g.dias.includes(d.dow) && Math.floor((d.abs - ini.abs + ini.dow) / 7) % g.intervalo === 0;
    case "mensal-dia": return d.dom === g.dia && (d.mes - ini.mes) % g.intervalo === 0;
    case "mensal-ordinal": return d.dow === g.dow && (g.ordinal === 5 ? d.ultima : d.ord === g.ordinal);
  }
}

function expandirV2(series: Serie[], agregar: boolean): { ocorrencias: Ocorrencia[]; soma: number; feita: number; contadas: number } {
  const primeiro = series.reduce<DataCivil>((m, s) => (s.inicio < m ? s.inicio : m), INICIO);
  const dias = calendario(primeiro, FIM);
  const idxInicio = diasEntre(primeiro, INICIO);
  const ocorrencias: Ocorrencia[] = [];
  let soma = 0, feita = 0, total = 0;
  for (const s of series) {
    const i0 = diasEntre(primeiro, s.inicio);
    const ini = dias[i0] as Dia;
    const limite = s.termino.tipo === "data" && s.termino.data < FIM ? diasEntre(primeiro, s.termino.data) : dias.length - 1;
    let contadas = 0;
    for (let i = i0; i <= limite; i += 1) {
      const d = dias[i] as Dia;
      if (!casaV2(s.regra, ini, d)) continue;
      contadas += 1;
      if (s.termino.tipo === "apos" && contadas > s.termino.n) break;
      if (i < idxInicio) continue;
      const ex = s.excecoes.get(d.texto);
      if (ex === "excluida") continue;
      if (agregar) { total += 1; soma += s.peso; if (ex === "concluida") feita += s.peso; }
      else ocorrencias.push({ serie: s.id, data: d.texto, peso: s.peso, concluida: ex === "concluida" });
    }
  }
  return { ocorrencias, soma, feita, contadas: total };
}

// ---------- medicao ----------
function medir(nome: string, f: () => number): void {
  for (let i = 0; i < 2; i += 1) f();
  const tempos: number[] = [];
  let n = 0;
  for (let i = 0; i < 7; i += 1) {
    const t0 = performance.now();
    n = f();
    tempos.push(performance.now() - t0);
  }
  tempos.sort((a, b) => a - b);
  console.log(`${nome.padEnd(46)} mediana ${tempos[3]!.toFixed(1).padStart(7)} ms  max ${tempos[6]!.toFixed(1).padStart(7)} ms  ocorrencias ${n}`);
}

const repetir = <T,>(itens: T[], n: number) => Array.from({ length: n }, (_, i) => itens[i % itens.length] as T);
const cenarios: [string, Serie[]][] = [
  ["300 series (100 diarias/100 semanais/100 mensais)", criarSeries(repetir<Regra["tipo"]>(["diaria", "semanal", "mensal-dia", "diaria", "semanal", "mensal-ordinal"], 300))],
  ["900 series (300 de cada)", criarSeries(repetir<Regra["tipo"]>(["diaria", "semanal", "mensal-dia", "diaria", "semanal", "mensal-ordinal"], 900))],
  ["300 series diarias", criarSeries(repetir<Regra["tipo"]>(["diaria"], 300))],
];

console.log(`Node ${process.version}, periodo ${PERIODO_DIAS} dias (${INICIO} a ${FIM})`);
for (const [nome, series] of cenarios) {
  console.log(`\n${nome}`);
  medir("V1 por serie, DataCivil (strings)", () => expandirV1(series).length);
  medir("V2 calendario pre-calculado, objetos", () => expandirV2(series, false).ocorrencias.length);
  medir("V3 calendario pre-calculado, so somas", () => expandirV2(series, true).contadas);
}

// As variantes precisam concordar, senao a comparacao de tempo nao vale nada.
for (const [nome, series] of cenarios) {
  const chave = (o: Ocorrencia) => `${o.serie}|${o.data}|${o.concluida}`;
  const a = expandirV1(series).map(chave).sort().join("\n");
  const b = expandirV2(series, false).ocorrencias.map(chave).sort().join("\n");
  const { soma, feita } = expandirV2(series, true);
  const json = JSON.stringify(expandirV2(series, false).ocorrencias);
  console.log(`conferencia ${nome}: V1 == V2 ${a === b}; produtividade ${(feita / soma * 100).toFixed(2)}%; JSON de todas as ocorrencias ${(json.length / 1e6).toFixed(1)} MB`);
}
