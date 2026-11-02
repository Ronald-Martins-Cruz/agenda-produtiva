import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DURACAO_PADRAO_MINUTOS } from "../../../src/config/constantes.js";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import {
  comparar,
  type DataCivil,
  dataCivil,
  diasEntre,
  somarDias,
} from "../../../src/modulos/data-civil/DataCivil.js";
import {
  expandir,
  normalizarInicio,
  ocorrenciaExiste,
} from "../../../src/modulos/repeticao/MotorRepeticao.js";
import { RepositorioCategoriaEmBDR } from "../../../src/modulos/categoria/RepositorioCategoriaEmBDR.js";
import { deRrule } from "../../../src/modulos/repeticao/Rrule.js";
import { type Repeticao } from "../../../src/modulos/repeticao/ValidadorRepeticao.js";
import { GestorTarefa } from "../../../src/modulos/tarefa/GestorTarefa.js";
import { type Ocorrencia } from "../../../src/modulos/tarefa/Ocorrencia.js";
import { RepositorioTarefaEmBDR } from "../../../src/modulos/tarefa/RepositorioTarefaEmBDR.js";
import { ValidadorTarefa } from "../../../src/modulos/tarefa/ValidadorTarefa.js";
import { lerCategorias } from "./categoriasDaMassa.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

// Testes de invariantes da edicao com escopo (fase 05): series aleatorias e
// sequencias de operacoes aleatorias, com semente fixa. Depois de cada
// operacao, o estado inteiro do usuario e conferido contra as regras do
// design 3.1. Na falha, a mensagem traz a semente e a sequencia.
const SEMENTE = 20261006;
const SEQUENCIAS = 20;
const OPERACOES_POR_SEQUENCIA = 20;
// O usuario 3 nao tem tarefa na massa: a familia de series de cada sequencia
// e tudo o que ele tem.
const usuario = 3;
// As series comecam em [inicioDasSeries, +90 dias]; as operacoes escolhem
// ocorrencias ate `nucleoAte` e movem no maximo 4 dias por vez. A janela
// conferida cobre tudo isso com folga.
const inicioDasSeries = dataCivil("2031-01-05");
const nucleoAte = dataCivil("2031-10-31");
const janela = { de: dataCivil("2030-09-01"), ate: dataCivil("2032-06-30") };
const ultimaData = dataCivil("9999-12-31");
// Fase 22: as categorias que o gerador sorteia, todas do usuario 3, e uma do
// usuario 2, que tem de ser recusada (422).
const NOMES_DAS_CATEGORIAS = ["Trabalho", "Sono", "Saúde", "Faculdade", "FAR"];
const outroUsuario = 2;

type Sorteio = {
  inteiro: (minimo: number, maximo: number) => number;
  chance: (probabilidade: number) => boolean;
  escolher: <T>(itens: readonly T[]) => T;
};

/** mulberry32: deterministico a partir da semente. */
function criarSorteio(semente: number): Sorteio {
  let estado = semente >>> 0;
  const proximo = (): number => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const inteiro = (minimo: number, maximo: number): number =>
    minimo + Math.floor(proximo() * (maximo - minimo + 1));

  return {
    inteiro,
    chance: (probabilidade) => proximo() < probabilidade,
    escolher: <T>(itens: readonly T[]): T => {
      const item = itens[inteiro(0, itens.length - 1)];
      if (item === undefined) {
        throw new Error("Nada para escolher");
      }
      return item;
    },
  };
}

function sortearRepeticao(s: Sorteio, inicio: DataCivil): Record<string, unknown> {
  const termino = s.chance(0.4)
    ? { tipo: "nunca" }
    : s.chance(0.5)
      ? { tipo: "apos", ocorrencias: s.inteiro(2, 25) }
      : { tipo: "em", data: somarDias(inicio, s.inteiro(15, 200)) };
  const tipo = s.inteiro(0, 9);
  if (tipo < 3) {
    return { frequencia: "diaria", intervalo: s.inteiro(1, 3), termino };
  }
  if (tipo < 6) {
    const dias = [...new Set([s.inteiro(0, 6), s.inteiro(0, 6), s.inteiro(0, 6)])];
    return {
      frequencia: "semanal",
      intervalo: s.inteiro(1, 2),
      diasSemana: dias.slice(0, s.inteiro(1, dias.length)),
      termino,
    };
  }
  if (tipo < 9) {
    const mensal = s.chance(0.5)
      ? { tipo: "diaDoMes" }
      : { tipo: "diaDaSemana", ordinal: s.escolher([1, 2, 3, 4, -1]) };
    return { frequencia: "mensal", intervalo: 1, mensal, termino };
  }
  return { frequencia: "anual", intervalo: 1, termino };
}

type Linha = {
  tarefaId: number;
  dataOriginal: DataCivil;
  excluida: boolean;
  concluidaEm: string | null;
  /** Fase 33. */
  naoFeitaEm: string | null;
  editada: boolean;
};

type TarefaLida = {
  id: number;
  data: DataCivil;
  regra: string | null;
  /** Fase 22. */
  categoriaId: number | null;
};

type Estado = {
  ocorrencias: Ocorrencia[];
  linhas: Linha[];
  tarefas: TarefaLida[];
};

type Operacao =
  | { tipo: "criar"; corpo: Record<string, unknown> }
  | { tipo: "concluir"; tarefaId: number; dataOriginal: DataCivil; concluida: boolean }
  | { tipo: "naoFeita"; tarefaId: number; dataOriginal: DataCivil; naoFeita: boolean }
  | { tipo: "excluir"; tarefaId: number; dataOriginal: DataCivil }
  | {
      tipo: "editar";
      tarefaId: number;
      escopo: "esta" | "seguintes" | "todas";
      dataOriginal: DataCivil;
      corpo: Record<string, unknown>;
    };

const MINUTOS_NO_DIA = 24 * 60;

function emMinutos(hora: string): number {
  const [horas = 0, minutos = 0] = hora.split(":").map(Number);
  return horas * 60 + minutos;
}

function deMinutos(total: number): string {
  const minutos = ((total % MINUTOS_NO_DIA) + MINUTOS_NO_DIA) % MINUTOS_NO_DIA;
  return `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
}

/**
 * Fase 21: o termino que a ocorrencia editada com "esta" deve ter. Sem
 * `horaFim`, a hora nova mantem a duracao de antes (fase 53: a da de dia
 * inteiro, se ela tem; o padrao, se nao tem), e a hora nula leva o termino
 * junto.
 */
function terminoEsperado(
  anterior: Ocorrencia | undefined,
  mudancas: Record<string, unknown>,
): string | null | undefined {
  if ("horaFim" in mudancas) {
    return mudancas.horaFim as string | null;
  }
  if (!("hora" in mudancas)) {
    return anterior?.horaFim;
  }
  const hora = mudancas.hora as string | null;
  if (hora === null) {
    return null;
  }
  const duracao =
    anterior?.hora != null && anterior.horaFim != null
      ? emMinutos(anterior.horaFim) - emMinutos(anterior.hora)
      : (anterior?.duracaoMinutos ?? DURACAO_PADRAO_MINUTOS);
  return deMinutos(emMinutos(hora) + duracao);
}

/**
 * Fase 53: a duracao da de dia inteiro que a ocorrencia editada com "esta"
 * deve ter. Sem `duracaoMinutos` no corpo, a hora nula leva para ela a
 * duracao de antes (do inicio ao termino, ou a da de dia inteiro), a hora
 * nova a tira, e sem hora no corpo fica a de antes.
 */
function duracaoEsperada(
  anterior: Ocorrencia | undefined,
  mudancas: Record<string, unknown>,
): number | null | undefined {
  if ("duracaoMinutos" in mudancas) {
    return mudancas.duracaoMinutos as number | null;
  }
  if (!("hora" in mudancas)) {
    return anterior?.duracaoMinutos;
  }
  if (mudancas.hora !== null) {
    return null;
  }
  return anterior?.hora != null && anterior.horaFim != null
    ? (emMinutos(anterior.horaFim) - emMinutos(anterior.hora) + MINUTOS_NO_DIA) % MINUTOS_NO_DIA
    : (anterior?.duracaoMinutos ?? null);
}

function horaSorteada(s: Sorteio): string {
  return `${String(s.inteiro(0, 23)).padStart(2, "0")}:${s.escolher(["00", "15", "30", "45"])}`;
}

function chave(tarefaId: number, dataOriginal: string | null): string {
  return `${String(tarefaId)}|${String(dataOriginal)}`;
}

function porChave(ocorrencias: Ocorrencia[]): Map<string, string> {
  return new Map(
    ocorrencias.map((o) => [chave(o.tarefaId, o.dataOriginal), JSON.stringify(o)]),
  );
}

function linhasPorChave(linhas: Linha[]): Map<string, string> {
  return new Map(linhas.map((l) => [chave(l.tarefaId, l.dataOriginal), JSON.stringify(l)]));
}

/** As diferencas entre dois mapas, so nas chaves que `considerar` aceita. */
function diferencas(
  antes: Map<string, string>,
  depois: Map<string, string>,
  considerar: (chave: string) => boolean,
): string[] {
  const chaves = new Set([...antes.keys(), ...depois.keys()]);
  return [...chaves]
    .filter((k) => considerar(k) && antes.get(k) !== depois.get(k))
    .map((k) => `${k}: ${antes.get(k) ?? "(nada)"} -> ${depois.get(k) ?? "(nada)"}`);
}

function tarefaDaChave(k: string): number {
  return Number(k.split("|")[0]);
}

function dataDaChave(k: string): string {
  return k.split("|")[1] ?? "";
}

/** As conclusoes, os "Nao fiz" e as exclusoes que a serie `alvo` deve ter depois da migracao. */
function migracaoEsperada(
  linhas: Linha[],
  dias: number,
  alvo: TarefaLida & { regra: string },
): string[] {
  const repeticao = deRrule(alvo.regra);
  return linhas
    .filter((l) => l.excluida || l.concluidaEm !== null || l.naoFeitaEm !== null)
    .flatMap((l) => {
      let nova: DataCivil;
      try {
        nova = somarDias(l.dataOriginal, dias);
      } catch {
        return [];
      }
      return ocorrenciaExiste(repeticao, alvo.data, nova)
        ? [JSON.stringify([nova, l.excluida, l.concluidaEm, l.naoFeitaEm])]
        : [];
    });
}

describe("GestorTarefa", () => {
  let pool: Pool | undefined;
  // Fase 22: as categorias que o gerador usa, as do usuario e a do outro.
  let categoriasSorteaveis: number[] = [];
  let categoriasDoUsuario = new Set<number>();
  let categoriaDoOutro = 0;

  beforeAll(async () => {
    if (env.environment !== "test") {
      throw new Error("Testes com banco so podem usar ENVIRONMENT=test");
    }

    await execFileAsync(
      process.execPath,
      [path.join(raizApi, "scripts", "popular-dados-teste.cjs")],
      { cwd: raizApi },
    );

    pool = await new GestorConexao().conexaoPostgres({
      database: env.dbName,
      host: env.dbHost,
      port: env.dbPort,
      user: env.dbUser,
      password: env.dbPassword,
    });
    const categoriaDe = await lerCategorias(pool);
    categoriasSorteaveis = NOMES_DAS_CATEGORIAS.map((nome) => categoriaDe(usuario, nome));
    const doUsuario = await pool.query<{ id: string }>(
      "select id from categoria where usuario_id = $1",
      [usuario],
    );
    categoriasDoUsuario = new Set(doUsuario.rows.map((linha) => Number(linha.id)));
    categoriaDoOutro = categoriaDe(outroUsuario, "Sono");
  }, 60_000);

  afterAll(async () => {
    await pool?.end();
  });

  function exigirPool(): Pool {
    if (!pool) {
      throw new Error("Pool PostgreSQL nao inicializado");
    }

    return pool;
  }

  function criarGestor(agora: Date): GestorTarefa {
    return new GestorTarefa(
      new RepositorioTarefaEmBDR(exigirPool()),
      new RepositorioCategoriaEmBDR(exigirPool()),
      new ValidadorTarefa(),
      { agora: () => agora },
    );
  }

  async function lerEstado(): Promise<Estado> {
    const ocorrencias = await criarGestor(new Date(0)).ocorrenciasDoPeriodo(
      usuario,
      janela.de,
      janela.ate,
    );
    const linhas = await exigirPool().query<{
      tarefa_id: string;
      data_original: string;
      excluida: boolean;
      concluida_em: Date | null;
      nao_feita_em: Date | null;
      editada: boolean;
    }>(
      `select o.tarefa_id, o.data_original, o.excluida, o.concluida_em, o.nao_feita_em, o.editada
       from ocorrencia o join tarefa t on t.id = o.tarefa_id
       where t.usuario_id = $1
       order by o.tarefa_id, o.data_original`,
      [usuario],
    );
    const tarefas = await exigirPool().query<{
      id: string;
      data: string;
      regra: string | null;
      categoria_id: string | null;
    }>(
      "select id, data, regra, categoria_id from tarefa where usuario_id = $1 order by id",
      [usuario],
    );

    return {
      ocorrencias,
      linhas: linhas.rows.map((l) => ({
        tarefaId: Number(l.tarefa_id),
        dataOriginal: dataCivil(l.data_original),
        excluida: l.excluida,
        concluidaEm: l.concluida_em?.toISOString() ?? null,
        naoFeitaEm: l.nao_feita_em?.toISOString() ?? null,
        editada: l.editada,
      })),
      tarefas: tarefas.rows.map((t) => ({
        id: Number(t.id),
        data: dataCivil(t.data),
        regra: t.regra,
        categoriaId: t.categoria_id === null ? null : Number(t.categoria_id),
      })),
    };
  }

  /** As regras que valem depois de qualquer operacao. */
  function conferirSempre(depois: Estado): string[] {
    const violacoes: string[] = [];
    const tarefas = new Map(depois.tarefas.map((t) => [t.id, t]));

    // Fase 21: o termino existe se e so se a hora existe, e e diferente dela.
    for (const o of depois.ocorrencias) {
      if ((o.hora === null) !== (o.horaFim === null) || (o.hora !== null && o.hora === o.horaFim)) {
        violacoes.push(`horario invalido: ${JSON.stringify(o)}`);
      }
    }

    // Fase 33: a conclusao e o "Nao fiz" nunca convivem.
    for (const o of depois.ocorrencias) {
      if (o.concluida && o.naoFeita) {
        violacoes.push(`concluida e nao feita juntas: ${JSON.stringify(o)}`);
      }
    }

    // Fase 22: toda tarefa daqui nasce com categoria; toda ocorrencia tem uma,
    // e ela e do usuario.
    for (const o of depois.ocorrencias) {
      if (o.categoriaId === null || !categoriasDoUsuario.has(o.categoriaId)) {
        violacoes.push(`ocorrencia sem categoria do usuario: ${JSON.stringify(o)}`);
      }
    }

    const vistas = new Set<string>();
    for (const o of depois.ocorrencias.filter((x) => x.repetida)) {
      const k = chave(o.tarefaId, o.dataOriginal);
      if (vistas.has(k)) {
        violacoes.push(`data original repetida na mesma serie: ${k}`);
      }
      vistas.add(k);
    }

    for (const linha of depois.linhas) {
      const tarefa = tarefas.get(linha.tarefaId);
      if (tarefa?.regra == null) {
        violacoes.push(`linha de ocorrencia sem serie: ${JSON.stringify(linha)}`);
      } else if (!ocorrenciaExiste(deRrule(tarefa.regra), tarefa.data, linha.dataOriginal)) {
        violacoes.push(
          `linha de ocorrencia fora da regra ${tarefa.regra} (inicio ${tarefa.data}): ${JSON.stringify(linha)}`,
        );
      }
    }

    for (const tarefa of depois.tarefas) {
      if (tarefa.regra === null) {
        continue;
      }
      const repeticao = deRrule(tarefa.regra);
      if (repeticao.termino.tipo === "nunca") {
        continue;
      }
      const fim = repeticao.termino.tipo === "em" ? repeticao.termino.data : ultimaData;
      const excluidas = new Set(
        depois.linhas
          .filter((l) => l.tarefaId === tarefa.id && l.excluida)
          .map((l) => l.dataOriginal),
      );
      const datas = expandir(repeticao, tarefa.data, tarefa.data, fim);
      if (datas.every((d) => excluidas.has(d))) {
        violacoes.push(`serie sem ocorrencia visivel: ${JSON.stringify(tarefa)}`);
      }
    }

    return violacoes;
  }

  /** As regras do escopo pedido, comparando o antes e o depois da edicao. */
  function conferirEdicao(
    operacao: Extract<Operacao, { tipo: "editar" }>,
    antes: Estado,
    depois: Estado,
    resultadoId: number,
  ): string[] {
    const violacoes: string[] = [];
    const { tarefaId: serieId, dataOriginal, corpo, escopo } = operacao;
    const dias = diasEntre(
      dataOriginal,
      typeof corpo.data === "string" ? dataCivil(corpo.data) : dataOriginal,
    );
    const alvo = chave(serieId, dataOriginal);
    const ocorrenciasAntes = porChave(antes.ocorrencias);
    const ocorrenciasDepois = porChave(depois.ocorrencias);
    const linhasAntes = linhasPorChave(antes.linhas);
    const linhasDepois = linhasPorChave(depois.linhas);
    const anotar = (titulo: string, lista: string[]): void => {
      for (const item of lista.slice(0, 5)) {
        violacoes.push(`${titulo}: ${item}`);
      }
    };

    if (escopo === "esta") {
      anotar(
        "esta mudou outra ocorrencia",
        diferencas(ocorrenciasAntes, ocorrenciasDepois, (k) => k !== alvo),
      );
      anotar(
        "esta mudou outra linha",
        diferencas(linhasAntes, linhasDepois, (k) => k !== alvo),
      );
      if (JSON.stringify(antes.tarefas) !== JSON.stringify(depois.tarefas)) {
        violacoes.push("esta mudou uma tarefa");
      }
      const anterior = antes.ocorrencias.find(
        (o) => chave(o.tarefaId, o.dataOriginal) === alvo,
      );
      const { escopo: _e, dataOriginal: _d, ...mudancas } = corpo;
      const esperada = JSON.stringify({
        ...anterior,
        ...mudancas,
        horaFim: terminoEsperado(anterior, mudancas),
        duracaoMinutos: duracaoEsperada(anterior, mudancas),
      });
      if (ocorrenciasDepois.get(alvo) !== esperada) {
        violacoes.push(
          `esta nao mudou a ocorrencia como pedido: esperada ${esperada}, obtida ${String(ocorrenciasDepois.get(alvo))}`,
        );
      }
      return violacoes;
    }

    // "seguintes" e "todas": as tarefas que nao sao a serie nem o resultado
    // ficam como estavam.
    const outra = (k: string): boolean =>
      tarefaDaChave(k) !== serieId && tarefaDaChave(k) !== resultadoId;
    anotar(
      `${escopo} mudou outra tarefa`,
      diferencas(ocorrenciasAntes, ocorrenciasDepois, outra),
    );
    anotar(
      `${escopo} mudou linha de outra tarefa`,
      diferencas(linhasAntes, linhasDepois, outra),
    );

    const dividiu = escopo === "seguintes" && resultadoId !== serieId;
    const daSerie = (k: string): boolean => tarefaDaChave(k) === serieId;
    const antesDaData = (k: string): boolean =>
      daSerie(k) && comparar(dataCivil(dataDaChave(k)), dataOriginal) < 0;
    if (dividiu) {
      anotar(
        "seguintes mudou ocorrencia de antes da data",
        diferencas(ocorrenciasAntes, ocorrenciasDepois, antesDaData),
      );
      const original = depois.tarefas.find((t) => t.id === serieId);
      if (original) {
        anotar(
          "seguintes mudou linha de antes da data",
          diferencas(linhasAntes, linhasDepois, antesDaData),
        );
      }
      const deDepois = [...ocorrenciasDepois.keys()].filter(
        (k) => daSerie(k) && !antesDaData(k),
      );
      anotar("a serie original nao terminou na vespera", deDepois);
      const conclusoesAntes = (estado: Estado): number =>
        estado.linhas.filter(
          (l) =>
            l.tarefaId === serieId &&
            comparar(l.dataOriginal, dataOriginal) < 0 &&
            l.concluidaEm !== null &&
            !l.excluida,
        ).length;
      if (conclusoesAntes(depois) < conclusoesAntes(antes)) {
        violacoes.push(
          `seguintes perdeu conclusoes de antes da data: ${String(conclusoesAntes(antes))} -> ${String(conclusoesAntes(depois))}`,
        );
      }
    }

    // Fase 22: a categoria anda como o peso: a pedida, ou a da serie. As
    // edicoes individuais sao descartadas, e toda ocorrencia do resultado fica
    // com ela.
    const categoriaEsperada =
      typeof corpo.categoriaId === "number"
        ? corpo.categoriaId
        : antes.tarefas.find((t) => t.id === serieId)?.categoriaId;
    anotar(
      `${escopo} nao levou a categoria ${String(categoriaEsperada)}`,
      depois.ocorrencias
        .filter((o) => o.tarefaId === resultadoId && o.categoriaId !== categoriaEsperada)
        .map((o) => JSON.stringify(o)),
    );

    // As conclusoes e exclusoes migram com o deslocamento, onde a data existe,
    // e nenhuma nasce do nada; as edicoes somem.
    const resultado = depois.tarefas.find((t) => t.id === resultadoId);
    const migram = antes.linhas.filter(
      (l) =>
        l.tarefaId === serieId &&
        (!dividiu || comparar(l.dataOriginal, dataOriginal) >= 0),
    );
    const doResultado = depois.linhas.filter((l) => l.tarefaId === resultadoId);
    if (resultado?.regra != null) {
      const esperadas = migracaoEsperada(migram, dias, { ...resultado, regra: resultado.regra });
      const obtidas = doResultado.map((l) =>
        JSON.stringify([l.dataOriginal, l.excluida, l.concluidaEm, l.naoFeitaEm]),
      );
      if (JSON.stringify(esperadas) !== JSON.stringify(obtidas)) {
        violacoes.push(
          `${escopo} migrou errado: esperadas ${JSON.stringify(esperadas)}, obtidas ${JSON.stringify(obtidas)}`,
        );
      }
      if (doResultado.some((l) => l.editada)) {
        violacoes.push(`${escopo} manteve uma edicao individual`);
      }
      violacoes.push(
        ...conferirAncora(
          { ...resultado, regra: resultado.regra },
          somarDias(dataOriginal, dias),
          depois,
        ),
      );
    } else if (resultado) {
      // Virou avulsa: concluida se a ocorrencia de origem estava.
      const origem = dividiu
        ? dataOriginal
        : antes.tarefas.find((t) => t.id === serieId)?.data;
      const deOrigem = antes.linhas.find(
        (l) => l.tarefaId === serieId && l.dataOriginal === origem && !l.excluida,
      );
      const avulsa = depois.ocorrencias.find((o) => o.tarefaId === resultadoId);
      if (avulsa && avulsa.concluida !== (deOrigem?.concluidaEm != null)) {
        violacoes.push(`${escopo} sem repeticao nao herdou a conclusao certa`);
      }
      // Fase 33: e "Nao fiz", se a de origem estava.
      if (avulsa && avulsa.naoFeita !== (deOrigem?.naoFeitaEm != null)) {
        violacoes.push(`${escopo} sem repeticao nao herdou o nao fiz certo`);
      }
    }

    return violacoes;
  }

  /**
   * Fase 33: concluir e o "Nao fiz" mudam so a ocorrencia pedida. Concluir tira
   * o "Nao fiz" e marcar "Nao fiz" tira a conclusao; desmarcar uma nao mexe na
   * outra.
   */
  function conferirMarca(
    operacao: Extract<Operacao, { tipo: "concluir" | "naoFeita" }>,
    antes: Estado,
    depois: Estado,
  ): string[] {
    const violacoes: string[] = [];
    const alvo = chave(operacao.tarefaId, operacao.dataOriginal);
    for (const item of diferencas(porChave(antes.ocorrencias), porChave(depois.ocorrencias), (k) => k !== alvo).slice(0, 5)) {
      violacoes.push(`${operacao.tipo} mudou outra ocorrencia: ${item}`);
    }
    for (const item of diferencas(linhasPorChave(antes.linhas), linhasPorChave(depois.linhas), (k) => k !== alvo).slice(0, 5)) {
      violacoes.push(`${operacao.tipo} mudou outra linha: ${item}`);
    }
    if (JSON.stringify(antes.tarefas) !== JSON.stringify(depois.tarefas)) {
      violacoes.push(`${operacao.tipo} mudou uma tarefa`);
    }
    const anterior = antes.ocorrencias.find((o) => chave(o.tarefaId, o.dataOriginal) === alvo);
    const obtida = depois.ocorrencias.find((o) => chave(o.tarefaId, o.dataOriginal) === alvo);
    if (anterior === undefined) {
      return violacoes;
    }
    const esperada =
      operacao.tipo === "concluir"
        ? {
            ...anterior,
            concluida: operacao.concluida,
            naoFeita: operacao.concluida ? false : anterior.naoFeita,
          }
        : {
            ...anterior,
            concluida: operacao.naoFeita ? false : anterior.concluida,
            naoFeita: operacao.naoFeita,
          };
    if (JSON.stringify(obtida) !== JSON.stringify(esperada)) {
      violacoes.push(
        `${operacao.tipo} nao marcou como pedido: esperada ${JSON.stringify(esperada)}, obtida ${JSON.stringify(obtida)}`,
      );
    }
    return violacoes;
  }

  /**
   * Fase 33: um "Nao fiz" sorteado no fluxo `sn`, numa das ocorrencias que as
   * operacoes escolhem: muitas vezes troca a marca, as vezes repete a que ja
   * tem.
   */
  function sortearNaoFeita(sn: Sorteio, estado: Estado): Operacao | null {
    const candidatas = estado.ocorrencias.filter(
      (o) =>
        o.repetida &&
        o.dataOriginal !== null &&
        comparar(o.data, nucleoAte) <= 0 &&
        comparar(o.dataOriginal, nucleoAte) <= 0,
    );
    if (candidatas.length === 0) {
      return null;
    }
    const escolhida = sn.escolher(candidatas);
    return {
      tipo: "naoFeita",
      tarefaId: escolhida.tarefaId,
      dataOriginal: dataCivil(escolhida.dataOriginal ?? ""),
      naoFeita: sn.chance(0.1) ? escolhida.naoFeita : !escolhida.naoFeita,
    };
  }

  // Ancoras conferidas na tela (fora do termino e dentro da janela).
  let ancorasVisiveis = 0;

  /**
   * Fase 18: "todas" (e "seguintes", que ja ancorava) ancora a regra na
   * ocorrencia. A ancora efetiva, a data nova dela ou a primeira data
   * seguinte que casa com a regra gravada, e uma ocorrencia da serie e, se o
   * termino nao a corta, aparece. So uma exclusao que andou *d* dias ate ela
   * (quando a ancora nao casava com a regra) pode esconde-la.
   */
  function conferirAncora(
    serie: TarefaLida & { regra: string },
    ancora: DataCivil,
    depois: Estado,
  ): string[] {
    const regra = deRrule(serie.regra);
    const semTermino: Repeticao = { ...regra, termino: { tipo: "nunca" } };
    const efetiva = normalizarInicio(semTermino, ancora);
    const contexto = `ancora ${ancora} (efetiva ${efetiva}), regra ${serie.regra}, inicio ${serie.data}`;
    if (!ocorrenciaExiste(semTermino, serie.data, efetiva)) {
      return [`a ancora nao e ocorrencia da serie: ${contexto}`];
    }
    const termino = regra.termino;
    const cortada =
      termino.tipo === "em"
        ? comparar(termino.data, efetiva) < 0
        : termino.tipo === "apos" &&
          expandir(semTermino, serie.data, serie.data, efetiva).length > termino.ocorrencias;
    if (cortada || comparar(efetiva, janela.ate) > 0) {
      return [];
    }
    ancorasVisiveis++;
    const aparece = depois.ocorrencias.some(
      (o) => o.tarefaId === serie.id && o.dataOriginal === efetiva,
    );
    const excluidaAli =
      efetiva !== ancora &&
      depois.linhas.some(
        (l) => l.tarefaId === serie.id && l.dataOriginal === efetiva && l.excluida,
      );
    return aparece || excluidaAli ? [] : [`a ancora nao aparece: ${contexto}`];
  }

  /**
   * `s` sorteia a operacao; `sc`, so a categoria (fase 22), num fluxo proprio:
   * as operacoes de cada semente continuam as de antes da categoria.
   */
  function sortearOperacao(s: Sorteio, sc: Sorteio, estado: Estado): Operacao {
    const candidatas = estado.ocorrencias.filter(
      (o) =>
        o.repetida &&
        o.dataOriginal !== null &&
        comparar(o.data, nucleoAte) <= 0 &&
        comparar(o.dataOriginal, nucleoAte) <= 0,
    );
    if (candidatas.length === 0 || s.chance(0.03)) {
      const data = somarDias(inicioDasSeries, s.inteiro(0, 90));
      return {
        tipo: "criar",
        corpo: {
          categoriaId: sc.escolher(categoriasSorteaveis),
          titulo: "Serie aleatoria",
          data,
          hora: "08:00",
          repeticao: sortearRepeticao(s, data),
        },
      };
    }

    // Muitas vezes, uma das primeiras ocorrencias visiveis de uma serie: e
    // onde moram as bordas (a primeira ocorrencia, "seguintes" depois de
    // excluir todas as anteriores, COUNT pequeno).
    const serieSorteada = s.escolher(candidatas).tarefaId;
    const primeiras = (quantas: number): Ocorrencia[] =>
      candidatas
        .filter((o) => o.tarefaId === serieSorteada)
        .sort((a, b) => String(a.dataOriginal).localeCompare(String(b.dataOriginal)))
        .slice(0, quantas);
    const sorte = s.inteiro(0, 99);
    const escolhida =
      sorte >= 15 && sorte < 30 && s.chance(0.7)
        ? s.escolher(primeiras(2))
        : s.chance(0.5)
          ? s.escolher(primeiras(3))
          : s.escolher(candidatas);
    const dataOriginal = dataCivil(escolhida.dataOriginal ?? "");
    const tarefaId = escolhida.tarefaId;
    if (sorte < 15) {
      return { tipo: "concluir", tarefaId, dataOriginal, concluida: !escolhida.concluida };
    }
    if (sorte < 30) {
      return { tipo: "excluir", tarefaId, dataOriginal };
    }

    const escopo = sorte < 50 ? "esta" : sorte < 75 ? "seguintes" : "todas";
    const corpo: Record<string, unknown> = { escopo, dataOriginal };
    if (s.chance(0.5)) {
      corpo.titulo = `Titulo ${String(s.inteiro(1, 99))}`;
    }
    if (s.chance(0.3)) {
      corpo.peso = s.inteiro(1, 10);
    }
    if (s.chance(0.3)) {
      corpo.hora = s.chance(0.3) ? null : horaSorteada(s);
    }
    // Fase 21: o termino junto com a hora nova, ou sozinho (sobre a ocorrencia
    // de dia inteiro, ou igual a hora, e recusado).
    if (corpo.hora !== null && s.chance(0.25)) {
      corpo.horaFim = horaSorteada(s);
    }
    if (s.chance(0.4)) {
      corpo.data = somarDias(dataOriginal, s.inteiro(-4, 4));
    }
    const dataPedida = typeof corpo.data === "string" ? dataCivil(corpo.data) : dataOriginal;
    if (escopo !== "esta" && s.chance(0.15)) {
      corpo.repeticao = sortearRepeticao(s, dataPedida);
    } else if (escopo !== "esta" && s.chance(0.04)) {
      corpo.repeticao = null;
    } else if (s.chance(0.04)) {
      // Pedido que tem de ser recusado sem mudar nada: uma repeticao que
      // termina antes de comecar (ou qualquer repeticao nova com "esta").
      corpo.repeticao = {
        frequencia: "diaria",
        intervalo: 1,
        termino: { tipo: "em", data: somarDias(dataPedida, -1) },
      };
    }
    if (sc.chance(0.3)) {
      corpo.categoriaId = sc.escolher(categoriasSorteaveis);
    } else if (sc.chance(0.03)) {
      // A categoria de outro usuario: recusada (422), sem mudar nada.
      corpo.categoriaId = categoriaDoOutro;
    }
    return { tipo: "editar", tarefaId, escopo, dataOriginal, corpo };
  }

  /** Aplica a operacao; `null` quando ela foi recusada com 422. */
  async function aplicar(
    operacao: Operacao,
    agora: Date,
  ): Promise<number | null> {
    const gestor = criarGestor(agora);
    try {
      switch (operacao.tipo) {
        case "criar":
          return (await gestor.criar(usuario, operacao.corpo)).tarefa.id;
        case "concluir":
          await gestor.definirConclusao(
            usuario,
            { id: String(operacao.tarefaId) },
            { concluida: operacao.concluida, dataOriginal: operacao.dataOriginal },
          );
          return operacao.tarefaId;
        case "naoFeita":
          await gestor.definirNaoFeita(
            usuario,
            { id: String(operacao.tarefaId) },
            { naoFeita: operacao.naoFeita, dataOriginal: operacao.dataOriginal },
          );
          return operacao.tarefaId;
        case "excluir":
          await gestor.excluir(
            usuario,
            { id: String(operacao.tarefaId) },
            { escopo: "esta", dataOriginal: operacao.dataOriginal },
          );
          return operacao.tarefaId;
        case "editar":
          return (
            await gestor.editar(usuario, { id: String(operacao.tarefaId) }, operacao.corpo)
          ).tarefa.id;
      }
    } catch (error) {
      if (error instanceof EntradaInvalidaException) {
        return null;
      }
      throw error;
    }
  }

  describe("editar", () => {
    it(`mantem as invariantes dos escopos em ${String(SEQUENCIAS)} sequencias de ${String(OPERACOES_POR_SEQUENCIA)} operacoes aleatorias`, async () => {
      const falhas: string[] = [];
      const contagem = {
        aplicadas: 0,
        recusadas: 0,
        seguintes: 0,
        todas: 0,
        esta: 0,
        // "seguintes" que dividiu a serie e apagou a original (sem nada visivel).
        originalApagada: 0,
        // Conclusoes e exclusoes conferidas depois de "seguintes" e "todas".
        migradas: 0,
        // Fase 21: edicoes aplicadas com `horaFim` no corpo.
        comTermino: 0,
        // Fase 22: edicoes aplicadas com `categoriaId` no corpo.
        comCategoria: 0,
        // Fase 33: "Nao fiz" aplicados, e os que migraram em "seguintes" e "todas".
        naoFeitas: 0,
        migradasNaoFeitas: 0,
      };

      for (let sequencia = 0; sequencia < SEQUENCIAS; sequencia++) {
        const semente = SEMENTE + sequencia;
        const s = criarSorteio(semente);
        const sc = criarSorteio(semente + 1_000_000);
        // Fase 33: o "Nao fiz" vem num fluxo proprio, entre as operacoes de
        // `s`, que continuam as de antes dele.
        const sn = criarSorteio(semente + 2_000_000);
        const historico: Operacao[] = [];
        await exigirPool().query("delete from tarefa where usuario_id = $1", [usuario]);

        let estado = await lerEstado();
        let passo = 0;
        let marcasNoPasso = 0;
        while (passo < OPERACOES_POR_SEQUENCIA) {
          const extra = sn.chance(0.3) ? sortearNaoFeita(sn, estado) : null;
          const operacao = extra ?? sortearOperacao(s, sc, estado);
          marcasNoPasso = extra === null ? 0 : marcasNoPasso + 1;
          historico.push(operacao);
          // Cada operacao num instante proprio: uma conclusao trocada de
          // lugar aparece no `concluidaEm` (e um "Nao fiz", no `naoFeitaEm`).
          const agora = new Date(
            Date.UTC(2026, 9, 6, 12, passo, sequencia, 100 * marcasNoPasso),
          );
          const resultadoId = await aplicar(operacao, agora);
          const depois = await lerEstado();

          const violacoes =
            resultadoId === null
              ? JSON.stringify(depois) === JSON.stringify(estado)
                ? []
                : ["operacao recusada (422) mudou o estado"]
              : [
                  ...conferirSempre(depois),
                  ...(operacao.tipo === "editar"
                    ? conferirEdicao(operacao, estado, depois, resultadoId)
                    : []),
                  ...(operacao.tipo === "concluir" || operacao.tipo === "naoFeita"
                    ? conferirMarca(operacao, estado, depois)
                    : []),
                ];
          if (extra === null) {
            passo++;
          }
          if (resultadoId === null) {
            contagem.recusadas++;
          } else {
            contagem.aplicadas++;
            if (operacao.tipo === "naoFeita") {
              contagem.naoFeitas++;
            }
            if (operacao.tipo === "editar") {
              contagem[operacao.escopo]++;
              if ("horaFim" in operacao.corpo) {
                contagem.comTermino++;
              }
              if ("categoriaId" in operacao.corpo) {
                contagem.comCategoria++;
              }
              if (operacao.escopo !== "esta") {
                contagem.migradas += depois.linhas.filter(
                  (l) => l.tarefaId === resultadoId,
                ).length;
                contagem.migradasNaoFeitas += depois.linhas.filter(
                  (l) => l.tarefaId === resultadoId && l.naoFeitaEm !== null,
                ).length;
              }
              if (
                resultadoId !== operacao.tarefaId &&
                !depois.tarefas.some((t) => t.id === operacao.tarefaId)
              ) {
                contagem.originalApagada++;
              }
            }
          }
          if (violacoes.length > 0) {
            falhas.push(
              [
                `semente ${String(semente)}, operacao ${String(historico.length)} (passo ${String(passo)} de ${String(OPERACOES_POR_SEQUENCIA)}):`,
                ...violacoes.map((v) => `  - ${v}`),
                `  sequencia: ${JSON.stringify(historico)}`,
              ].join("\n"),
            );
            break;
          }
          estado = depois;
        }
      }

      console.log(`invariantes: ${JSON.stringify({ ...contagem, ancorasVisiveis })}`);
      expect(falhas.join("\n\n")).toBe("");
      // A ancora (fase 18) precisa ser conferida de fato.
      expect(ancorasVisiveis).toBeGreaterThan(40);
      // O gerador precisa exercitar de fato os tres escopos e as bordas.
      expect(contagem.seguintes).toBeGreaterThan(40);
      expect(contagem.todas).toBeGreaterThan(40);
      expect(contagem.esta).toBeGreaterThan(40);
      expect(contagem.recusadas).toBeGreaterThan(0);
      expect(contagem.originalApagada).toBeGreaterThan(0);
      expect(contagem.migradas).toBeGreaterThan(50);
      expect(contagem.comTermino).toBeGreaterThan(20);
      expect(contagem.comCategoria).toBeGreaterThan(40);
      // Fase 33: o "Nao fiz" precisa ser marcado, desmarcado e migrado de fato.
      expect(contagem.naoFeitas).toBeGreaterThan(100);
      expect(contagem.migradasNaoFeitas).toBeGreaterThan(50);
    }, 120_000);
  });
});
