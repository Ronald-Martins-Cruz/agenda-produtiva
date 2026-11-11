import { type OcorrenciaDaAnalise } from "../../../src/modulos/analise/Analise.js";
import { type Categoria } from "../../../src/modulos/categoria/Categoria.js";
import { type DataCivil, dataCivil } from "../../../src/modulos/data-civil/DataCivil.js";
import { MEDIDAS_META, type MedidaMeta, Meta } from "../../../src/modulos/meta/Meta.js";
import { type SomaDasMetas } from "../../../src/modulos/meta/ProgressoMeta.js";
import { type CamposContaveis } from "../../../src/modulos/tarefa/MontagemOcorrencias.js";
import { arvore } from "../analise/arvoreDeExemplo.js";
import { indiceDe, milesimosIngenuos, textoDe } from "../produtividade/referenciaIngenua.js";

/**
 * Teste de referencia do progresso das metas (fase 57), so no spec. Sorteia
 * ocorrencias e series pendentes sobre a lista inicial do usuario 1 (as vezes
 * com uma subcategoria movida), metas (alvo, medida, periodo e vigencias) e
 * um agora (o dia e a hora). A conta e a do escopo v3.2 3 ao pe da letra: as
 * semanas andando um dia por vez, e cada medida somada dia a dia, so com o que
 * e do alvo e ja terminou no agora (o fim em minutos corridos do calendario).
 */

const INICIO = indiceDe("2026-01-01");
const FIM = indiceDe("2027-06-30");
const MINUTOS_NO_DIA = 1440;
const PASSO_MINUTOS = 5;
const MILESIMOS = 1000;
const CEM = 100;
const RAIZES = [1, 6, 9];
const SUBCATEGORIAS = [2, 3, 4, 5, 7, 8, 10, 11, 12];
const IDS = [...RAIZES, ...SUBCATEGORIAS];
const PAI_NA_MASSA: Record<number, number> = { 2: 1, 3: 1, 4: 1, 5: 1, 7: 6, 8: 6, 10: 9, 11: 9, 12: 9 };

// O calendario ingenuo comeca em 01/01/2000, um sabado (indice 0).
const ehSabado = (indice: number): boolean => indice % 7 === 0;
const ehDomingo = (indice: number): boolean => indice % 7 === 1;

/** Uma serie sem linha de `ocorrencia`: todas pendentes, como o `varias` da montagem. */
type SerieGerada = { campos: CamposContaveis; datas: DataCivil[] };

/** A ocorrencia sorteada guarda o "Nao fiz": para a conta, ele e uma nao concluida. */
type OcorrenciaSorteada = OcorrenciaDaAnalise & { naoFeita: boolean };

export type CenarioDasMetas = {
  ocorrencias: OcorrenciaSorteada[];
  series: SerieGerada[];
  /** A subcategoria movida, e para qual categoria, se houver. */
  movida: { subcategoria: number; para: number } | null;
  categorias: Categoria[];
  metas: Meta[];
  hoje: DataCivil;
  /** A hora do agora, `HH:mm`: com o `hoje`, diz o que ja terminou. */
  hora: string;
  /** A data do painel "Metas da semana". */
  data: DataCivil;
};

type Horario = Pick<CamposContaveis, "hora" | "horaFim" | "duracaoMinutos">;

const emMinutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));

/** A duracao, contando da hora ao termino (passando da meia-noite), ou a da de dia inteiro. */
function minutosIngenuos({ hora, horaFim, duracaoMinutos }: Horario): number | null {
  if (hora === null || horaFim === null) return duracaoMinutos;
  const inicio = emMinutos(hora);
  const fim = emMinutos(horaFim);
  return fim > inicio ? fim - inicio : fim + MINUTOS_NO_DIA - inicio;
}

export function gerarCenarioDasMetas(sorteio: () => number): CenarioDasMetas {
  const inteiro = (a: number, b: number) => a + Math.floor(sorteio() * (b - a + 1));
  const chance = (p: number) => sorteio() < p;
  const umDe = <T>(lista: readonly T[]): T => lista[inteiro(0, lista.length - 1)] as T;
  const dia = (indice: number) => dataCivil(textoDe(indice));
  const hhmm = (minutos: number) =>
    `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
  const horario = (): Horario => {
    const r = sorteio();
    if (r < 1 / 3) {
      const inicio = inteiro(0, MINUTOS_NO_DIA / PASSO_MINUTOS - 1) * PASSO_MINUTOS;
      let fim = inteiro(0, MINUTOS_NO_DIA / PASSO_MINUTOS - 1) * PASSO_MINUTOS;
      if (fim === inicio) fim = (inicio + PASSO_MINUTOS) % MINUTOS_NO_DIA;
      return { hora: hhmm(inicio), horaFim: hhmm(fim), duracaoMinutos: null };
    }
    const duracaoMinutos = r < 2 / 3 ? inteiro(1, MINUTOS_NO_DIA - 1) : null;
    return { hora: null, horaFim: null, duracaoMinutos };
  };
  const campos = (): CamposContaveis => ({
    peso: inteiro(1, 10),
    categoriaId: umDe(IDS),
    ...horario(),
  });

  const ocorrencias = Array.from({ length: inteiro(0, 120) }, (): OcorrenciaSorteada => {
    const daOcorrencia = campos();
    const estado = sorteio();
    const concluida = estado < 0.45;
    const naoFeita = !concluida && estado < 0.6;
    const planejado = minutosIngenuos(daOcorrencia);
    let minutosRealizados: number | null = null;
    if (concluida && planejado !== null) {
      const r = sorteio();
      if (r < 1 / 3) minutosRealizados = inteiro(1, planejado);
      else if (r < 2 / 3) minutosRealizados = inteiro(planejado, MINUTOS_NO_DIA - 1);
    }
    return { data: dia(inteiro(INICIO, FIM)), ...daOcorrencia, concluida, naoFeita, minutosRealizados };
  });

  const series = Array.from({ length: inteiro(0, 4) }, (): SerieGerada => {
    const passo = inteiro(1, 9);
    const inicio = inteiro(INICIO, FIM);
    const datas: DataCivil[] = [];
    for (let i = inicio; i <= FIM && datas.length < 40; i += passo) datas.push(dia(i));
    return { campos: campos(), datas: datas.slice(0, inteiro(1, datas.length)) };
  });

  let movida: CenarioDasMetas["movida"] = null;
  if (chance(0.3)) {
    const subcategoria = umDe(SUBCATEGORIAS);
    movida = { subcategoria, para: umDe(RAIZES.filter((r) => r !== PAI_NA_MASSA[subcategoria])) };
  }
  const categorias = arvore(movida ? { paiDe: { [movida.subcategoria]: movida.para } } : {});

  const valor = (medida: MedidaMeta): number => {
    if (medida === "produtividade") return inteiro(1, 100);
    return medida === "vezes" ? inteiro(1, 8) : inteiro(1, 1200);
  };

  const metas = Array.from({ length: inteiro(1, 6) }, (_, i): Meta => {
    const base = {
      id: i + 1,
      usuarioId: 1,
      categoriaId: chance(0.2) ? null : umDe(IDS),
      medida: umDe(MEDIDAS_META),
    };
    if (chance(0.4)) {
      const de = inteiro(INICIO, FIM);
      const ate = Math.min(FIM, de + inteiro(0, 150));
      return new Meta({
        ...base,
        periodo: "fixo",
        de: dia(de),
        ate: dia(ate),
        valores: [{ desde: dia(de), valor: valor(base.medida) }],
      });
    }
    let de = inteiro(INICIO, FIM);
    while (!ehDomingo(de)) de -= 1;
    let ate: number | null = null;
    if (chance(0.35)) {
      ate = inteiro(de + 6, FIM);
      while (!ehSabado(ate)) ate += 1;
    }
    const desdes = new Set([de]);
    for (let k = inteiro(0, 3); k > 0; k--) {
      let desde = inteiro(de, ate ?? FIM);
      while (!ehDomingo(desde)) desde -= 1;
      desdes.add(desde);
    }
    return new Meta({
      ...base,
      periodo: "semanal",
      de: dia(de),
      ate: ate === null ? null : dia(ate),
      valores: [...desdes]
        .sort((a, b) => a - b)
        .map((desde) => ({ desde: dia(desde), valor: valor(base.medida) })),
    });
  });

  return {
    ocorrencias,
    series,
    movida,
    categorias,
    metas,
    hoje: dia(inteiro(INICIO, FIM)),
    // No passo dos horarios: o agora cai muitas vezes num termino.
    hora: hhmm(inteiro(0, MINUTOS_NO_DIA / PASSO_MINUTOS - 1) * PASSO_MINUTOS),
    data: dia(inteiro(INICIO, FIM)),
  };
}

/** Alimenta a soma real como o gestor: uma a uma, e as series de uma vez. */
export function alimentar(
  soma: Pick<SomaDasMetas, "somar" | "somarVarias">,
  cenario: CenarioDasMetas,
): void {
  for (const o of cenario.ocorrencias) {
    soma.somar(o.data, o, o.concluida, o.minutosRealizados);
  }
  for (const serie of cenario.series) {
    soma.somarVarias(serie.datas, serie.campos, false);
  }
}

// ---------------------------------------------------------------------------
// A conta ao pe da letra.

type Ingenua = {
  categoriaId: number;
  peso: number;
  concluida: boolean;
  minutos: number | null;
  realizado: number | null;
  /** O fim, em minutos corridos desde o comeco do calendario ingenuo. */
  fim: number;
};

/**
 * Quando a ocorrencia termina, em minutos corridos: a com hora, no inicio
 * mais a duracao (passando da meia-noite); a sem hora, no fim do dia dela.
 */
function fimIngenuo(data: string, horario: Horario): number {
  const comeco = indiceDe(data) * MINUTOS_NO_DIA;
  if (horario.hora === null || horario.horaFim === null) return comeco + MINUTOS_NO_DIA;
  return comeco + emMinutos(horario.hora) + (minutosIngenuos({ ...horario, duracaoMinutos: null }) ?? 0);
}

function porDia(cenario: CenarioDasMetas): Map<string, Ingenua[]> {
  const mapa = new Map<string, Ingenua[]>();
  const guardar = (data: string, o: Ingenua) => mapa.set(data, [...(mapa.get(data) ?? []), o]);
  for (const o of cenario.ocorrencias) {
    guardar(o.data, {
      categoriaId: o.categoriaId,
      peso: o.peso,
      concluida: o.concluida,
      minutos: minutosIngenuos(o),
      realizado: o.minutosRealizados,
      fim: fimIngenuo(o.data, o),
    });
  }
  for (const { campos, datas } of cenario.series) {
    for (const data of datas) {
      guardar(data, {
        categoriaId: campos.categoriaId,
        peso: campos.peso,
        concluida: false,
        minutos: minutosIngenuos(campos),
        realizado: null,
        fim: fimIngenuo(data, campos),
      });
    }
  }
  return mapa;
}

function paiDe(cenario: CenarioDasMetas, id: number): number | null {
  if (cenario.movida?.subcategoria === id) return cenario.movida.para;
  return PAI_NA_MASSA[id] ?? null;
}

/** O alvo: tudo; a categoria e as filhas dela na arvore do cenario; ou a subcategoria. */
function noAlvo(cenario: CenarioDasMetas, alvo: number | null, id: number): boolean {
  return alvo === null || id === alvo || paiDe(cenario, id) === alvo;
}

function numeroIngenuo(
  cenario: CenarioDasMetas,
  doDia: Map<string, Ingenua[]>,
  meta: Meta,
  de: number,
  ate: number,
): number | null {
  let contam = 0;
  let concluido = 0;
  let vezes = 0;
  let minutos = 0;
  const agora = indiceDe(cenario.hoje) * MINUTOS_NO_DIA + emMinutos(cenario.hora);
  for (let i = de; i <= ate; i++) {
    const dia = textoDe(i);
    for (const o of doDia.get(dia) ?? []) {
      if (!noAlvo(cenario, meta.categoriaId, o.categoriaId)) continue;
      // Conta: so o que ja terminou no agora, em qualquer estado.
      if (o.fim > agora) continue;
      contam += MILESIMOS * o.peso;
      if (!o.concluida) continue;
      concluido += milesimosIngenuos(o.peso, o.minutos, o.realizado);
      vezes += 1;
      if (o.minutos !== null) minutos += o.realizado ?? o.minutos;
    }
  }
  switch (meta.medida) {
    case "vezes":
      return vezes;
    case "horas":
      return minutos;
    case "produtividade": {
      if (contam === 0) return null;
      let percentual = 0;
      while ((percentual + 1) * contam <= CEM * concluido) percentual += 1;
      return percentual;
    }
  }
}

/** O valor da ultima vigencia que comecou ate o primeiro dia do periodo. */
function valorIngenuo(meta: Meta, de: number): number {
  let valor = meta.valores[0]?.valor ?? 0;
  for (const vigencia of meta.valores) {
    if (indiceDe(vigencia.desde) <= de) valor = vigencia.valor;
  }
  return valor;
}

function vereditoIngenuo(
  medida: MedidaMeta,
  numero: number | null,
  valor: number,
  de: number,
  ate: number,
  hoje: number,
): string {
  if (de > hoje) return "futura";
  if (numero === null) return "neutra";
  if (ate < hoje) return numero >= valor ? "atingida" : "nao_atingida";
  return medida !== "produtividade" && numero >= valor ? "atingida" : "em_andamento";
}

function progressoIngenuo(
  cenario: CenarioDasMetas,
  doDia: Map<string, Ingenua[]>,
  meta: Meta,
  de: number,
  ate: number,
) {
  const numero = numeroIngenuo(cenario, doDia, meta, de, ate);
  const valor = valorIngenuo(meta, de);
  return {
    de: textoDe(de),
    ate: textoDe(ate),
    valor,
    numero,
    veredito: vereditoIngenuo(meta.medida, numero, valor, de, ate, indiceDe(cenario.hoje)),
  };
}

const definicao = (meta: Meta) => ({
  id: meta.id,
  categoriaId: meta.categoriaId,
  medida: meta.medida,
  periodo: meta.periodo,
  de: meta.de,
  ate: meta.ate,
  valores: meta.valores.map(({ desde, valor }) => ({ desde, valor })),
});

/** O que `GET /metas?hoje&hora` deve responder. */
export function listaIngenua(cenario: CenarioDasMetas): unknown[] {
  const doDia = porDia(cenario);
  const hoje = indiceDe(cenario.hoje);
  return cenario.metas.map((meta) => {
    const progresso = (de: number, ate: number) => progressoIngenuo(cenario, doDia, meta, de, ate);
    const de = indiceDe(meta.de);
    if (meta.periodo === "fixo") {
      const ate = indiceDe(meta.ate ?? meta.de);
      const situacao = ate < hoje ? "encerrada" : de > hoje ? "futura" : "em_andamento";
      return { ...definicao(meta), situacao, periodoAtual: progresso(de, ate), historico: [] };
    }

    // A semanal: as semanas de domingo a sabado, de `de` ate a ultima.
    let fim: number;
    if (meta.ate !== null) {
      fim = indiceDe(meta.ate);
    } else if (hoje < de) {
      fim = de + 6;
    } else {
      fim = hoje;
      while (!ehSabado(fim)) fim += 1;
    }
    const semanas = [];
    for (let i = de; i <= fim; i++) {
      if (ehDomingo(i)) semanas.push(progresso(i, i + 6));
    }
    // O atual e a ultima semana; o historico, as outras, sem repetir o atual.
    if (meta.ate !== null) {
      return {
        ...definicao(meta),
        situacao: "encerrada",
        periodoAtual: semanas.at(-1),
        historico: semanas.slice(0, -1).reverse(),
      };
    }
    if (hoje < de) {
      return { ...definicao(meta), situacao: "futura", periodoAtual: semanas[0], historico: [] };
    }
    return {
      ...definicao(meta),
      situacao: "em_andamento",
      periodoAtual: semanas.at(-1),
      historico: semanas.slice(0, -1).reverse(),
    };
  });
}

/** O que `GET /metas/semana?data&hoje&hora` deve responder. */
export function semanaIngenua(cenario: CenarioDasMetas): unknown[] {
  const doDia = porDia(cenario);
  let domingo = indiceDe(cenario.data);
  while (!ehDomingo(domingo)) domingo -= 1;
  const sabado = domingo + 6;
  const vale = (meta: Meta) =>
    indiceDe(meta.de) <= sabado && (meta.ate === null || indiceDe(meta.ate) >= domingo);
  const comProgresso = (meta: Meta, de: number, ate: number) => ({
    ...definicao(meta),
    progresso: progressoIngenuo(cenario, doDia, meta, de, ate),
  });

  return [
    ...cenario.metas
      .filter((meta) => meta.periodo === "semanal" && vale(meta))
      .map((meta) => comProgresso(meta, domingo, sabado)),
    ...cenario.metas
      .filter((meta) => meta.periodo === "fixo" && vale(meta))
      .map((meta) => comProgresso(meta, indiceDe(meta.de), indiceDe(meta.ate ?? meta.de))),
  ];
}
