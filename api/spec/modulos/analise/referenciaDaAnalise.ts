import { type Pool } from "pg";
import {
  FATIA_DIARIA_MAXIMA_DIAS,
  FATIA_SEMANAL_MAXIMA_DIAS,
} from "../../../src/config/constantes.js";
import { type Cenario, gerarCenario, sortearHora } from "../produtividade/cenariosAleatorios.js";
import { type ExcecaoGerada, type TarefaGerada } from "../produtividade/massaGerada.js";
import {
  agoraIngenuo,
  expandirIngenuo,
  indiceDe,
  milesimosIngenuos,
  textoDe,
} from "../produtividade/referenciaIngenua.js";

/**
 * Teste de referencia da Analise (fase 29), so no spec: os cenarios aleatorios
 * da produtividade (fase 06), cada tarefa e cada editada com uma categoria da
 * lista inicial e um horario (atravessando a meia-noite ou nao), e a arvore
 * mexida (uma subcategoria movida, uma categoria arquivada). A conta e a do
 * escopo v2 2 ao pe da letra, um dia por vez. Desde a fase 53, metade das de
 * dia inteiro tem duracao, que entra nas horas (`gravarDuracoes`). O
 * concluido e o que conta sao so o que ja terminou no agora (o dia e a hora
 * do navegador; o fim em minutos corridos do calendario ingenuo); o planejado
 * e tudo do periodo.
 */

/** A lista inicial (fase 20): cada subcategoria e a categoria dela. */
const LISTA_INICIAL: Record<string, string | null> = {
  Saúde: null,
  Sono: "Saúde",
  "Tratamento da dor": "Saúde",
  "Atividade física": "Saúde",
  Alimentação: "Saúde",
  FAR: null,
  Aparência: "FAR",
  "Habilidades sociais": "FAR",
  Carreira: null,
  Faculdade: "Carreira",
  Concursos: "Carreira",
  Trabalho: "Carreira",
};
const CORES: Record<string, string> = { Saúde: "verde", FAR: "rosa", Carreira: "azul" };
const NOMES = Object.keys(LISTA_INICIAL);
const CATEGORIAS = NOMES.filter((nome) => LISTA_INICIAL[nome] === null);
const SUBCATEGORIAS = NOMES.filter((nome) => LISTA_INICIAL[nome] !== null);

/** Fase 53: a duracao da de dia inteiro, numa tarefa ou numa editada. */
type ComDuracao = { duracaoMinutos?: number | null };

export type CenarioDaAnalise = Omit<Cenario, "tarefas" | "excecoes"> & {
  tarefas: (TarefaGerada & ComDuracao)[];
  excecoes: (Omit<ExcecaoGerada, "edicao"> & {
    edicao: (NonNullable<ExcecaoGerada["edicao"]> & ComDuracao) | null;
  })[];
  /** Subcategoria movida para outra categoria, se houver. */
  movida: { subcategoria: string; para: string } | null;
  /** Categoria arquivada (com as subcategorias), se houver. */
  arquivada: string | null;
  /** A categoria pedida nas fatias do detalhe. */
  detalhe: string;
};

const MINUTOS_NO_DIA = 1440;
const PASSO_MINUTOS = 5;

/** `sorteioDaHora` da a hora do agora, depois dos horarios (`sortearHora`). */
export function gerarCenarioDaAnalise(
  sorteio: () => number,
  usuarioId: number,
  primeiroId: number,
  sorteioDaHora: () => number,
): CenarioDaAnalise {
  const cenario = gerarCenario(sorteio, usuarioId, primeiroId);
  const inteiro = (a: number, b: number) => a + Math.floor(sorteio() * (b - a + 1));
  const chance = (p: number) => sorteio() < p;
  const umDe = (lista: string[]): string => lista[inteiro(0, lista.length - 1)] ?? "";
  const hhmm = (minutos: number) =>
    `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
  const horario = (): { hora: string | null; horaFim: string | null; duracaoMinutos: number | null } => {
    if (chance(0.25)) {
      // Fase 53: metade das de dia inteiro com duracao, de 1 a 1439 min.
      const duracaoMinutos = chance(0.5) ? inteiro(1, MINUTOS_NO_DIA - 1) : null;
      return { hora: null, horaFim: null, duracaoMinutos };
    }
    const inicio = inteiro(0, MINUTOS_NO_DIA / PASSO_MINUTOS - 1) * PASSO_MINUTOS;
    let fim = chance(0.1) ? 0 : inteiro(0, MINUTOS_NO_DIA / PASSO_MINUTOS - 1) * PASSO_MINUTOS;
    if (fim === inicio) fim = (inicio + PASSO_MINUTOS) % MINUTOS_NO_DIA;
    return { hora: hhmm(inicio), horaFim: hhmm(fim), duracaoMinutos: null };
  };

  for (const tarefa of cenario.tarefas) {
    Object.assign(tarefa, { categoria: umDe(NOMES), ...horario() });
  }
  for (const excecao of cenario.excecoes) {
    if (excecao.edicao === null) continue;
    const daTarefa = cenario.tarefas.find((t) => t.id === excecao.tarefaId)?.categoria;
    const categoria = chance(0.5) && daTarefa !== undefined ? daTarefa : umDe(NOMES);
    Object.assign(excecao.edicao, { categoria, ...horario() });
  }

  let movida: CenarioDaAnalise["movida"] = null;
  if (chance(0.3)) {
    const subcategoria = umDe(SUBCATEGORIAS);
    const para = umDe(CATEGORIAS.filter((c) => c !== LISTA_INICIAL[subcategoria]));
    movida = { subcategoria, para };
  }
  const arquivada = chance(0.2) ? umDe(CATEGORIAS) : null;
  const hora = sortearHora(sorteioDaHora, cenario, PASSO_MINUTOS);

  return { ...cenario, hora, movida, arquivada, detalhe: umDe(CATEGORIAS) };
}

/**
 * Grava a duracao das de dia inteiro dos cenarios (fase 53), depois de
 * `gravarTarefas` e `gravarExcecoes`, que nao a conhecem.
 */
export async function gravarDuracoes(pool: Pool, cenarios: readonly CenarioDaAnalise[]): Promise<void> {
  const tarefas = cenarios.flatMap((c) => c.tarefas).filter((t) => (t.duracaoMinutos ?? null) !== null);
  await pool.query(
    `update tarefa t set duracao_minutos = u.duracao
     from unnest($1::bigint[], $2::smallint[]) as u(id, duracao)
     where t.id = u.id`,
    [tarefas.map((t) => t.id), tarefas.map((t) => t.duracaoMinutos)],
  );
  const editadas = cenarios
    .flatMap((c) => c.excecoes)
    .filter((e) => (e.edicao?.duracaoMinutos ?? null) !== null);
  await pool.query(
    `update ocorrencia o set duracao_minutos = u.duracao
     from unnest($1::bigint[], $2::date[], $3::smallint[]) as u(tarefa_id, data_original, duracao)
     where o.tarefa_id = u.tarefa_id and o.data_original = u.data_original`,
    [
      editadas.map((e) => e.tarefaId),
      editadas.map((e) => e.dataOriginal),
      editadas.map((e) => e.edicao?.duracaoMinutos),
    ],
  );
}

// ---------------------------------------------------------------------------
// A conta ao pe da letra.

type OcorrenciaIngenua = {
  data: string;
  peso: number;
  concluida: boolean;
  /** Fase 33. */
  naoFeita: boolean;
  categoria: string;
  /** A duracao da com hora ou a da de dia inteiro (fase 53); nula sem nenhuma. */
  minutos: number | null;
  /** Fase 53: de dia inteiro, com duracao. */
  diaInteiroComDuracao: boolean;
  /** Fase 55: o tempo realizado da concluida; nulo = o planejado. */
  realizado: number | null;
  /** Quando termina, em minutos corridos desde o comeco do calendario ingenuo. */
  fim: number;
};

/** O pai de cada categoria na arvore do cenario (nulo na categoria). */
function arvoreDo(cenario: CenarioDaAnalise): Map<string, string | null> {
  const arvore = new Map(Object.entries(LISTA_INICIAL));
  if (cenario.movida) arvore.set(cenario.movida.subcategoria, cenario.movida.para);
  return arvore;
}

const emMinutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));

/** Anda um minuto por vez do inicio ate o termino, passando da meia-noite. */
const minutosCalculados = new Map<string, number>();
function minutosIngenuos(hora: string | null, horaFim: string | null): number | null {
  if (hora === null || horaFim === null) return null;
  const chave = `${hora}-${horaFim}`;
  const pronto = minutosCalculados.get(chave);
  if (pronto !== undefined) return pronto;
  let atual = emMinutos(hora);
  let minutos = 0;
  do {
    atual = (atual + 1) % MINUTOS_NO_DIA;
    minutos += 1;
  } while (atual !== emMinutos(horaFim));
  minutosCalculados.set(chave, minutos);
  return minutos;
}

/**
 * Quando a ocorrencia termina, em minutos corridos: a com hora, no inicio
 * mais a duracao ate o termino (passando da meia-noite, se for o caso); a sem
 * hora, com ou sem duracao, no fim do dia dela.
 */
function fimIngenuo(data: string, hora: string | null, horaFim: string | null): number {
  const comeco = indiceDe(data) * MINUTOS_NO_DIA;
  const ateOTermino = minutosIngenuos(hora, horaFim);
  if (hora === null || ateOTermino === null) return comeco + MINUTOS_NO_DIA;
  return comeco + emMinutos(hora) + ateOTermino;
}

/**
 * As ocorrencias do cenario com data original ate `limite`, com as excecoes:
 * a excluida some; a editada vale com a data, o peso, a categoria e o horario
 * dela. A linha orfa nao corresponde a nenhuma ocorrencia.
 */
function ocorrenciasDoCenario(cenario: CenarioDaAnalise): OcorrenciaIngenua[] {
  const saida: OcorrenciaIngenua[] = [];
  for (const tarefa of cenario.tarefas) {
    const daTarefa = {
      peso: tarefa.peso,
      categoria: tarefa.categoria ?? "",
      minutos: minutosIngenuos(tarefa.hora, tarefa.horaFim ?? null) ?? tarefa.duracaoMinutos ?? null,
      diaInteiroComDuracao: (tarefa.duracaoMinutos ?? null) !== null,
    };
    if (tarefa.repeticao === null) {
      saida.push({
        data: tarefa.data,
        concluida: tarefa.concluida,
        naoFeita: tarefa.naoFeita ?? false,
        realizado: tarefa.minutosRealizados ?? null,
        fim: fimIngenuo(tarefa.data, tarefa.hora, tarefa.horaFim ?? null),
        ...daTarefa,
      });
      continue;
    }
    const inicio = indiceDe(tarefa.data);
    for (const dataOriginal of expandirIngenuo(tarefa.repeticao, inicio, inicio, indiceDe(cenario.limite))) {
      const excecao = cenario.excecoes.find(
        (e) => e.tarefaId === tarefa.id && e.dataOriginal === dataOriginal,
      );
      if (excecao?.excluida) continue;
      const edicao = excecao?.edicao;
      const data = edicao?.data ?? dataOriginal;
      const horario = edicao ?? tarefa;
      saida.push({
        data,
        concluida: excecao?.concluida ?? false,
        naoFeita: excecao?.naoFeita ?? false,
        realizado: excecao?.minutosRealizados ?? null,
        fim: fimIngenuo(data, horario.hora, horario.horaFim ?? null),
        ...(edicao
          ? {
              peso: edicao.peso,
              categoria: edicao.categoria ?? "",
              minutos: minutosIngenuos(edicao.hora, edicao.horaFim ?? null) ?? edicao.duracaoMinutos ?? null,
              diaInteiroComDuracao: (edicao.duracaoMinutos ?? null) !== null,
            }
          : daTarefa),
      });
    }
  }
  return saida;
}

/** Quantas ocorrencias do periodo sao de dia inteiro com duracao (fase 53). */
export function comDuracaoNoPeriodo(cenario: CenarioDaAnalise): number {
  return ocorrenciasDoCenario(cenario).filter(
    (o) => o.diaInteiroComDuracao && cenario.de <= o.data && o.data <= cenario.ate,
  ).length;
}

/** Quantas concluidas do periodo ja terminaram no agora e quantas ainda nao. */
export function concluidasNoPeriodo(cenario: CenarioDaAnalise): { terminadas: number; porTerminar: number } {
  const agora = agoraIngenuo(cenario.hoje, cenario.hora);
  const concluidas = ocorrenciasDoCenario(cenario).filter(
    (o) => o.concluida && cenario.de <= o.data && o.data <= cenario.ate,
  );
  return {
    terminadas: concluidas.filter((o) => o.fim <= agora).length,
    porTerminar: concluidas.filter((o) => o.fim > agora).length,
  };
}

function porDia(cenario: CenarioDaAnalise): Map<string, OcorrenciaIngenua[]> {
  const mapa = new Map<string, OcorrenciaIngenua[]>();
  for (const o of ocorrenciasDoCenario(cenario)) {
    mapa.set(o.data, [...(mapa.get(o.data) ?? []), o]);
  }
  return mapa;
}

type Somas = { planejado: number; concluido: number; contam: number };
type Linha = { pontos: Somas; minutos: Somas; diaInteiro: number };

const novaLinha = (): Linha => ({
  pontos: { planejado: 0, concluido: 0, contam: 0 },
  minutos: { planejado: 0, concluido: 0, contam: 0 },
  diaInteiro: 0,
});

/**
 * Os pontos em milesimos (fase 55): a concluida soma o proporcional ao tempo
 * realizado, com teto no peso; os minutos concluidos sao o realizado, sem teto.
 */
function somar(linha: Linha, o: OcorrenciaIngenua, conta: boolean): void {
  const grandezas: [Somas, number, number][] = [
    [linha.pontos, 1000 * o.peso, milesimosIngenuos(o.peso, o.minutos, o.realizado)],
  ];
  if (o.minutos === null) linha.diaInteiro += 1;
  else grandezas.push([linha.minutos, o.minutos, o.realizado ?? o.minutos]);
  for (const [somas, valor, feito] of grandezas) {
    // Planejado: todas do periodo. Contam: as que ja terminaram no agora, em
    // qualquer estado; o concluido, so as concluidas entre elas.
    somas.planejado += valor;
    if (!conta) continue;
    somas.contam += valor;
    if (o.concluida) somas.concluido += feito;
  }
}

/** Os pontos voltam dos milesimos depois do cumprimento, que sai deles. */
function emPontos(somas: Somas & { cumprimento: number | null }) {
  return {
    planejado: somas.planejado / 1000,
    concluido: somas.concluido / 1000,
    contam: somas.contam / 1000,
    cumprimento: somas.cumprimento,
  };
}

/** Inteiro, para baixo: o maior p com p / 100 <= concluido / contam. */
function comCumprimento(somas: Somas) {
  if (somas.contam === 0) return { ...somas, cumprimento: null };
  let cumprimento = 0;
  while ((cumprimento + 1) * somas.contam <= 100 * somas.concluido) cumprimento += 1;
  return { ...somas, cumprimento };
}

const numeros = (linha: Linha) => ({
  pontos: emPontos(comCumprimento(linha.pontos)),
  minutos: comCumprimento(linha.minutos),
  diaInteiro: linha.diaInteiro,
});

const emOrdem = (nomes: string[]) => [...nomes].sort((a, b) => a.localeCompare(b, "pt-BR"));

/** O que `GET /analise` deve responder, com os ids lidos do banco (`ids`). */
export function analiseIngenua(cenario: CenarioDaAnalise, ids: Map<string, number>): unknown {
  const arvore = arvoreDo(cenario);
  const doDia = porDia(cenario);
  const linhas = new Map<string, Linha>();
  const total = novaLinha();
  const agora = agoraIngenuo(cenario.hoje, cenario.hora);
  for (let i = indiceDe(cenario.de); i <= indiceDe(cenario.ate); i++) {
    const dia = textoDe(i);
    for (const o of doDia.get(dia) ?? []) {
      const conta = o.fim <= agora;
      const linha = linhas.get(o.categoria) ?? novaLinha();
      linhas.set(o.categoria, linha);
      somar(linha, o, conta);
      somar(total, o, conta);
    }
  }

  const arquivada = (nome: string) =>
    cenario.arquivada !== null && (nome === cenario.arquivada || arvore.get(nome) === cenario.arquivada);
  const categorias = emOrdem(CATEGORIAS).flatMap((categoria) => {
    const subcategorias = emOrdem(NOMES.filter((nome) => arvore.get(nome) === categoria));
    const partes = [categoria, ...subcategorias].filter((nome) => linhas.has(nome));
    if (partes.length === 0) return [];
    const daCategoria = novaLinha();
    for (const parte of partes) {
      const linha = linhas.get(parte) ?? novaLinha();
      for (const grandeza of ["pontos", "minutos"] as const) {
        for (const numero of ["planejado", "concluido", "contam"] as const) {
          daCategoria[grandeza][numero] += linha[grandeza][numero];
        }
      }
      daCategoria.diaInteiro += linha.diaInteiro;
    }
    return [
      {
        id: ids.get(categoria),
        nome: categoria,
        cor: CORES[categoria],
        arquivada: arquivada(categoria),
        ...numeros(daCategoria),
        subcategorias: partes.map((parte) => ({
          id: ids.get(parte),
          nome: parte,
          geral: parte === categoria,
          arquivada: arquivada(parte),
          ...numeros(linhas.get(parte) ?? novaLinha()),
        })),
      },
    ];
  });

  return { categorias, total: numeros(total) };
}

/** O que `GET /analise/fatias` deve responder, com ou sem a categoria do detalhe. */
export function fatiasIngenuas(
  cenario: CenarioDaAnalise,
  ids: Map<string, number>,
  detalhe: string | null,
): unknown {
  const arvore = arvoreDo(cenario);
  const doDia = porDia(cenario);
  const iDe = indiceDe(cenario.de);
  const iAte = indiceDe(cenario.ate);
  const tamanho = iAte - iDe + 1;
  const tipo =
    tamanho <= FATIA_DIARIA_MAXIMA_DIAS ? "dia" : tamanho <= FATIA_SEMANAL_MAXIMA_DIAS ? "semana" : "mes";
  const chaves =
    detalhe === null
      ? emOrdem(CATEGORIAS)
      : [detalhe, ...emOrdem(NOMES.filter((nome) => arvore.get(nome) === detalhe))];
  const chaveDe = (categoria: string): string | null => {
    if (detalhe === null) return arvore.get(categoria) ?? categoria;
    return categoria === detalhe || arvore.get(categoria) === detalhe ? categoria : null;
  };

  type FatiaIngenua = { de: string; ate: string; somas: Map<string, { pontos: number; minutos: number }> };
  const fatias: FatiaIngenua[] = [];
  const agora = agoraIngenuo(cenario.hoje, cenario.hora);
  for (let i = iDe; i <= iAte; i++) {
    const dia = textoDe(i);
    // 01/01/2000 (indice 0) foi um sabado: o domingo e o indice 1, 8, 15...
    const comeca =
      tipo === "dia" || (tipo === "semana" && (i + 6) % 7 === 0) || (tipo === "mes" && dia.endsWith("-01"));
    const atual = fatias.at(-1);
    if (atual === undefined || comeca) {
      fatias.push({ de: dia, ate: dia, somas: new Map() });
    } else {
      atual.ate = dia;
    }
    const fatia = fatias.at(-1);
    for (const o of doDia.get(dia) ?? []) {
      const chave = chaveDe(o.categoria);
      // So a concluida que ja terminou no agora.
      if (!o.concluida || o.fim > agora || chave === null || fatia === undefined) continue;
      const soma = fatia.somas.get(chave) ?? { pontos: 0, minutos: 0 };
      soma.pontos += milesimosIngenuos(o.peso, o.minutos, o.realizado);
      soma.minutos += o.minutos === null ? 0 : (o.realizado ?? o.minutos);
      fatia.somas.set(chave, soma);
    }
  }

  return {
    tipo,
    fatias: fatias.map(({ de, ate, somas }) => ({
      de,
      ate,
      concluido: chaves.flatMap((chave) => {
        const soma = somas.get(chave);
        return soma ? [{ id: ids.get(chave), pontos: soma.pontos / 1000, minutos: soma.minutos }] : [];
      }),
    })),
  };
}

/**
 * O que `GET /analise/dias` deve responder: cada dia do periodo com alguma
 * ocorrencia, de qualquer estado, com os pesos, as duracoes das com hora e as
 * de dia inteiro.
 */
export function cargaIngenua(cenario: CenarioDaAnalise): unknown {
  const doDia = porDia(cenario);
  const dias: { data: string; pontos: number; minutos: number; diaInteiro: number }[] = [];
  for (let i = indiceDe(cenario.de); i <= indiceDe(cenario.ate); i++) {
    const dia = textoDe(i);
    const ocorrencias = doDia.get(dia) ?? [];
    if (ocorrencias.length === 0) continue;
    const carga = { data: dia, pontos: 0, minutos: 0, diaInteiro: 0 };
    for (const o of ocorrencias) {
      carga.pontos += o.peso;
      if (o.minutos === null) carga.diaInteiro += 1;
      else carga.minutos += o.minutos;
    }
    dias.push(carga);
  }
  return dias;
}
