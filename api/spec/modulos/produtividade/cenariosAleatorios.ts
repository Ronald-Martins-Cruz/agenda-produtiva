import { PERIODO_MAXIMO_DIAS } from "../../../src/config/constantes.js";
import { type DataCivil, dataCivil } from "../../../src/modulos/data-civil/DataCivil.js";
import { normalizarInicio } from "../../../src/modulos/repeticao/MotorRepeticao.js";
import { type Repeticao } from "../../../src/modulos/repeticao/ValidadorRepeticao.js";
import { type ExcecaoGerada, type TarefaGerada } from "./massaGerada.js";
import {
  type CenarioGravado,
  expandirIngenuo,
  indiceDe,
  textoDe,
} from "./referenciaIngenua.js";

/**
 * Cenarios aleatorios do teste de referencia: um usuario com avulsas e series,
 * e linhas de `ocorrencia` sorteadas (conclusoes, "Nao fiz" da fase 33,
 * exclusoes, edicoes no lugar, movidas para dentro e para fora do periodo, e
 * linhas orfas), e o agora do navegador (o dia e a hora). Tudo e
 * deterministico a partir do sorteio.
 */

/** O que `gerarCenario` sorteia: tudo menos a hora do agora (`sortearHora`). */
type CenarioSemHora = CenarioGravado & {
  usuarioId: number;
  de: string;
  ate: string;
  hoje: string;
  /** A ultima data original que uma movida pode trazer para o periodo. */
  limite: string;
};

export type Cenario = CenarioSemHora & {
  /** A hora do agora, `HH:mm`: com o `hoje`, diz o que ja terminou. */
  hora: string;
};

/** O quanto uma movida anda, no maximo, para cada lado. */
const MOVIMENTO_MAXIMO_DIAS = 45;

type Sorteio = {
  inteiro: (a: number, b: number) => number;
  chance: (p: number) => boolean;
};

const d = (indice: number): DataCivil => dataCivil(textoDe(indice));

function criarSorteio(sorteio: () => number): Sorteio {
  return {
    inteiro: (a, b) => a + Math.floor(sorteio() * (b - a + 1)),
    chance: (p) => sorteio() < p,
  };
}

/** Diaria, semanal, mensal (no dia do mes ou ordinal) e anual, sem termino. */
function sortearRegra({ inteiro, chance }: Sorteio): Repeticao {
  const intervalo = chance(0.7) ? 1 : inteiro(2, 4);
  const nunca = { tipo: "nunca" } as const;
  const tipo = inteiro(0, 9);
  if (tipo <= 2) return { frequencia: "diaria", intervalo, termino: nunca };
  if (tipo <= 5) {
    const dias = [0, 1, 2, 3, 4, 5, 6].filter(() => chance(0.3));
    if (dias.length === 0) dias.push(inteiro(0, 6));
    return { frequencia: "semanal", intervalo, diasSemana: dias, termino: nunca };
  }
  if (tipo === 6) {
    return { frequencia: "mensal", intervalo, mensal: { tipo: "diaDoMes" }, termino: nunca };
  }
  if (tipo <= 8) {
    const ordinais = [1, 2, 3, 4, -1] as const;
    const ordinal = ordinais[inteiro(0, 4)] ?? -1;
    return { frequencia: "mensal", intervalo, mensal: { tipo: "diaDaSemana", ordinal }, termino: nunca };
  }
  return { frequencia: "anual", intervalo: 1, termino: nunca };
}

function sortearTermino({ inteiro, chance }: Sorteio, inicio: DataCivil): Repeticao["termino"] {
  if (chance(0.4)) return { tipo: "nunca" };
  if (chance(0.5)) return { tipo: "em", data: d(indiceDe(inicio) + inteiro(0, 600)) };
  return { tipo: "apos", ocorrencias: inteiro(1, 60) };
}

function sortearExcecoes(
  s: Sorteio,
  tarefa: TarefaGerada,
  repeticao: Repeticao,
  iDe: number,
  iAte: number,
): ExcecaoGerada[] {
  const { inteiro, chance } = s;
  const inicio = indiceDe(tarefa.data);
  const iLimite = iAte + MOVIMENTO_MAXIMO_DIAS;
  const perto = expandirIngenuo(
    repeticao,
    inicio,
    Math.max(inicio, iDe - MOVIMENTO_MAXIMO_DIAS),
    iLimite,
  );
  const escolhidas = new Set<string>();
  const quantas = inteiro(0, Math.min(8, perto.length));
  while (escolhidas.size < quantas) {
    escolhidas.add(perto[inteiro(0, perto.length - 1)] ?? "");
  }

  const excecoes: ExcecaoGerada[] = [];
  const base = { tarefaId: tarefa.id };
  for (const texto of escolhidas) {
    const dataOriginal = dataCivil(texto);
    const r = s.inteiro(0, 99);
    let excecao: ExcecaoGerada;
    if (r < 25) {
      excecao = { ...base, dataOriginal, excluida: false, concluida: true, edicao: null };
    } else if (r < 40) {
      // Fase 33: a linha so com o "Nao fiz".
      excecao = { ...base, dataOriginal, excluida: false, concluida: false, naoFeita: true, edicao: null };
    } else if (r < 55) {
      excecao = { ...base, dataOriginal, excluida: true, concluida: chance(0.2), edicao: null };
    } else if (r < 65) {
      const edicao = { titulo: "Editada", data: dataOriginal, hora: null, peso: inteiro(1, 10) };
      excecao = { ...base, dataOriginal, excluida: false, concluida: chance(0.5), edicao };
    } else {
      const passo = inteiro(1, MOVIMENTO_MAXIMO_DIAS) * (chance(0.5) ? 1 : -1);
      const edicao = {
        titulo: "Movida",
        data: d(indiceDe(texto) + passo),
        hora: chance(0.5) ? "09:30" : null,
        peso: inteiro(1, 10),
      };
      excecao = { ...base, dataOriginal, excluida: chance(0.1), concluida: chance(0.5), edicao };
    }
    // Fase 33: a nao concluida (excluida, editada ou movida tambem) pode ser "Nao fiz".
    excecao.naoFeita ??= !excecao.concluida && chance(0.25);
    excecoes.push(excecao);
  }

  // A linha orfa (data original que nao e da serie) nunca aparece, nem movida.
  if (chance(0.2)) {
    const todas = new Set(expandirIngenuo(repeticao, inicio, inicio, iLimite + 60));
    for (let tentativa = 0; tentativa < 20; tentativa++) {
      const texto = textoDe(inteiro(iDe - 30, iAte + 30));
      if (todas.has(texto)) continue;
      const edicao = chance(0.6)
        ? { titulo: "Orfa", data: d(inteiro(iDe, iAte)), hora: null, peso: inteiro(1, 10) }
        : null;
      const concluida = chance(0.5);
      excecoes.push({
        ...base,
        dataOriginal: dataCivil(texto),
        excluida: false,
        concluida,
        naoFeita: !concluida && chance(0.5),
        edicao,
      });
      break;
    }
  }
  return excecoes;
}

/** `primeiroId` e o id da primeira tarefa; o cenario usa no maximo 20 ids. */
export function gerarCenario(
  sorteio: () => number,
  usuarioId: number,
  primeiroId: number,
): CenarioSemHora {
  const s = criarSorteio(sorteio);
  const { inteiro, chance } = s;

  // Periodo: um dia, uma semana, um mes, ate 400 dias ou ate o maximo.
  const iDe = indiceDe("2026-01-01") + inteiro(0, 365 * 5);
  const tipoDePeriodo = inteiro(0, 99);
  const duracao =
    tipoDePeriodo < 20
      ? 0
      : tipoDePeriodo < 45
        ? 6
        : tipoDePeriodo < 70
          ? inteiro(27, 30)
          : tipoDePeriodo < 92
            ? inteiro(31, 400)
            : inteiro(401, PERIODO_MAXIMO_DIAS);
  const iAte = iDe + duracao;
  // Hoje: dentro do periodo, antes dele ou depois dele.
  const tipoDeHoje = inteiro(0, 9);
  const iHoje =
    tipoDeHoje < 4
      ? inteiro(iDe, iAte)
      : tipoDeHoje < 7
        ? iDe - inteiro(1, 60)
        : iAte + inteiro(1, 60);

  const tarefas: TarefaGerada[] = [];
  const excecoes: ExcecaoGerada[] = [];
  let id = primeiroId;

  for (let n = inteiro(0, 12); n > 0; n--) {
    const avulsa: TarefaGerada = {
      id: id++,
      usuarioId,
      titulo: "Avulsa",
      data: d(inteiro(iDe - 30, iAte + 30)),
      hora: null,
      peso: inteiro(1, 10),
      repeticao: null,
      concluida: chance(0.5),
    };
    // Fase 33: a avulsa nao concluida pode ser "Nao fiz".
    avulsa.naoFeita = !avulsa.concluida && chance(0.3);
    tarefas.push(avulsa);
  }

  for (let n = inteiro(0, 5); n > 0; n--) {
    const regra = sortearRegra(s);
    const inicio = normalizarInicio(regra, d(inteiro(iDe - 400, iAte)));
    const repeticao = { ...regra, termino: sortearTermino(s, inicio) };
    const tarefa: TarefaGerada = {
      id: id++,
      usuarioId,
      titulo: "Serie",
      data: inicio,
      hora: chance(0.5) ? "07:00" : null,
      peso: inteiro(1, 10),
      repeticao,
      concluida: false,
    };
    tarefas.push(tarefa);
    excecoes.push(...sortearExcecoes(s, tarefa, repeticao, iDe, iAte));
  }

  return {
    usuarioId,
    de: textoDe(iDe),
    ate: textoDe(iAte),
    hoje: textoDe(iHoje),
    limite: textoDe(iAte + MOVIMENTO_MAXIMO_DIAS),
    tarefas,
    excecoes,
  };
}

/** Fase 55: o maior tempo realizado, como a maior duracao (23 h 59). */
const REALIZADO_MAXIMO = 1439;
const MINUTOS_NO_DIA = 1440;
/** O termino padrao da massa gerada: a hora mais 30 min (`gravarTarefas`). */
const DURACAO_GERADA = 30;
/**
 * Os horarios dos cenarios da produtividade (07:00, 09:30 e os terminos, 30
 * min depois) caem de 30 em 30 min.
 */
export const PASSO_DOS_HORARIOS_MINUTOS = 30;

const emMinutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
const hhmm = (minutos: number) =>
  `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;

type Termino = { termino: string; atravessa: boolean };

/**
 * O termino de um horario: o da com hora (sem `horaFim`, a hora mais 30 min,
 * como na gravacao), que passa da meia-noite quando vem antes da hora; a sem
 * hora termina a 00:00 do dia seguinte.
 */
function terminoDe({ hora, horaFim }: Pick<TarefaGerada, "hora" | "horaFim">): Termino {
  if (hora === null) return { termino: "00:00", atravessa: true };
  const termino = horaFim ?? hhmm((emMinutos(hora) + DURACAO_GERADA) % MINUTOS_NO_DIA);
  return { termino, atravessa: termino < hora };
}

/**
 * Os terminos que caem em `hoje`: o da ocorrencia de hoje que nao passa da
 * meia-noite e o da de ontem que passa (a sem hora de ontem termina a 00:00
 * de hoje). Pelas datas das avulsas e das editadas e pela expansao das
 * series, sem as excecoes: e so para o agora cair muitas vezes exatamente
 * num termino, e nao decide o que conta.
 */
function terminosDeHoje({ tarefas, excecoes }: CenarioGravado, hoje: string): string[] {
  const iHoje = indiceDe(hoje);
  const naData = (data: string, termino: Termino): string[] => {
    const caiHoje = termino.atravessa ? indiceDe(data) === iHoje - 1 : data === hoje;
    return caiHoje ? [termino.termino] : [];
  };
  const dasTarefas = tarefas.flatMap((tarefa) => {
    const termino = terminoDe(tarefa);
    if (tarefa.repeticao === null) return naData(tarefa.data, termino);
    const inicio = indiceDe(tarefa.data);
    if (inicio > iHoje) return [];
    return expandirIngenuo(tarefa.repeticao, inicio, Math.max(inicio, iHoje - 1), iHoje).flatMap(
      (data) => naData(data, termino),
    );
  });
  const dasEditadas = excecoes.flatMap(({ edicao }) =>
    edicao === null ? [] : naData(edicao.data, terminoDe(edicao)),
  );
  return [...dasTarefas, ...dasEditadas];
}

/**
 * A hora do agora, de outro sorteio, para os cenarios de antes nao mudarem:
 * tres em quatro vezes um termino que cai em `hoje`, se houver (o agora cai
 * exatamente nele), e nas outras qualquer uma, no passo dos horarios.
 */
export function sortearHora(
  sorteio: () => number,
  cenario: CenarioGravado & { hoje: string },
  passoMinutos: number,
): string {
  const { inteiro, chance } = criarSorteio(sorteio);
  const terminos = terminosDeHoje(cenario, cenario.hoje);
  const noTermino = chance(0.75);
  const termino = terminos[inteiro(0, Math.max(0, terminos.length - 1))];
  const qualquer = hhmm(inteiro(0, MINUTOS_NO_DIA / passoMinutos - 1) * passoMinutos);
  return noTermino && termino !== undefined ? termino : qualquer;
}

type HorarioGerado = Pick<TarefaGerada, "hora" | "horaFim" | "duracaoMinutos">;

/**
 * Fase 55: os minutos planejados de um horario gerado, do inicio ao termino
 * (o padrao e a hora mais 30 min, como na gravacao) ou a duracao da de dia
 * inteiro; nulo sem duracao.
 */
function planejadoGerado({ hora, horaFim, duracaoMinutos }: HorarioGerado): number | null {
  if (hora === null) return duracaoMinutos ?? null;
  const fim = horaFim ? emMinutos(horaFim) : emMinutos(hora) + DURACAO_GERADA;
  return (fim - emMinutos(hora) + MINUTOS_NO_DIA) % MINUTOS_NO_DIA;
}

/**
 * Fase 55: sorteia o tempo realizado de cada concluida com duracao do cenario
 * (a avulsa e a linha da ocorrencia, tambem a excluida e a orfa): um terco sem
 * tempo, um terco menor que o planejado e um terco maior. O sorteio e outro,
 * para os cenarios de antes nao mudarem.
 */
export function sortearTemposRealizados(
  sorteio: () => number,
  cenario: { tarefas: TarefaGerada[]; excecoes: ExcecaoGerada[] },
): void {
  const { inteiro } = criarSorteio(sorteio);
  const sortear = (planejado: number | null): number | null => {
    if (planejado === null) return null;
    const tipo = inteiro(0, 2);
    if (tipo === 0) return null;
    if (tipo === 1) return inteiro(1, Math.max(1, planejado - 1));
    return inteiro(Math.min(planejado + 1, REALIZADO_MAXIMO), REALIZADO_MAXIMO);
  };
  for (const tarefa of cenario.tarefas) {
    if (tarefa.repeticao === null && tarefa.concluida) {
      tarefa.minutosRealizados = sortear(planejadoGerado(tarefa));
    }
  }
  for (const excecao of cenario.excecoes) {
    const tarefa = cenario.tarefas.find((t) => t.id === excecao.tarefaId);
    if (excecao.concluida && tarefa !== undefined) {
      excecao.minutosRealizados = sortear(planejadoGerado(excecao.edicao ?? tarefa));
    }
  }
}
