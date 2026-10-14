import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ALTERACOES_GUARDADAS } from "../../../src/config/constantes.js";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import { NaoEncontradoException } from "../../../src/excecoes/NaoEncontradoException.js";
import { RegraNegocioException } from "../../../src/excecoes/RegraNegocioException.js";
import { GestorAlteracao } from "../../../src/modulos/alteracao/GestorAlteracao.js";
import { RepositorioAlteracaoEmBDR } from "../../../src/modulos/alteracao/RepositorioAlteracaoEmBDR.js";
import { ValidadorAlteracao } from "../../../src/modulos/alteracao/ValidadorAlteracao.js";
import {
  type DataCivil,
  dataCivil,
  somarDias,
} from "../../../src/modulos/data-civil/DataCivil.js";
import { RepositorioCategoriaEmBDR } from "../../../src/modulos/categoria/RepositorioCategoriaEmBDR.js";
import { type Relogio } from "../../../src/modulos/relogio/Relogio.js";
import { GestorTarefa } from "../../../src/modulos/tarefa/GestorTarefa.js";
import { type Ocorrencia } from "../../../src/modulos/tarefa/Ocorrencia.js";
import { RepositorioTarefaEmBDR } from "../../../src/modulos/tarefa/RepositorioTarefaEmBDR.js";
import { type TarefaDto } from "../../../src/modulos/tarefa/TarefaDto.js";
import { ValidadorTarefa } from "../../../src/modulos/tarefa/ValidadorTarefa.js";
import {
  type CategoriaDe,
  categoriasNaoLidas,
  lerCategorias,
} from "../tarefa/categoriasDaMassa.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

// Sequencia aleatoria com semente fixa (fase 07): em cada passo, aplicar uma
// operacao e desfaze-la devolve o mesmo retrato. Depois, a operacao e
// aplicada de novo, para o estado andar. Na falha, a mensagem traz a semente,
// o passo e a operacao.
const SEMENTE = 20261007;
const PASSOS = 100;
// O usuario 3 nao tem tarefa na massa: tudo o que ele tem nasce aqui.
const usuario = 3;
const inicioDasSeries = dataCivil("2031-01-05");
const janela = { de: "2030-09-01", ate: "2032-06-30" };
// Uma data que nunca e ocorrencia das series daqui (todas comecam depois).
const dataForaDasSeries = "2030-10-01";
const agoraDaOperacao = "2026-10-07T09:30:00.123Z";
const agoraDoDesfazer = "2026-10-07T09:30:05.000Z";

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
  const termino = s.chance(0.25)
    ? { tipo: "nunca" }
    : s.chance(0.5)
      ? { tipo: "apos", ocorrencias: s.inteiro(2, 12) }
      : { tipo: "em", data: somarDias(inicio, s.inteiro(10, 120)) };
  const tipo = s.inteiro(0, 9);
  if (tipo < 4) {
    return { frequencia: "diaria", intervalo: s.inteiro(1, 3), termino };
  }
  if (tipo < 7) {
    const dias = [...new Set([s.inteiro(0, 6), s.inteiro(0, 6)])];
    return { frequencia: "semanal", intervalo: s.inteiro(1, 2), diasSemana: dias, termino };
  }
  const mensal = s.chance(0.5)
    ? { tipo: "diaDoMes" }
    : { tipo: "diaDaSemana", ordinal: s.escolher([1, 2, -1]) };
  return { frequencia: "mensal", intervalo: 1, mensal, termino };
}

/** Uma mudanca aleatoria de campos (pelo menos um). */
function sortearCampos(s: Sorteio, passo: number): Record<string, unknown> {
  const campos: Record<string, unknown> = {};
  if (s.chance(0.5)) {
    campos.titulo = `Passo ${String(passo)}`;
  }
  if (s.chance(0.4)) {
    campos.peso = s.inteiro(1, 10);
  }
  if (s.chance(0.3)) {
    campos.descricao = `Descricao ${String(passo)}`;
  }
  if (s.chance(0.4) || Object.keys(campos).length === 0) {
    campos.hora = s.escolher(["07:15", "12:00", "21:45", null]);
  }
  return campos;
}

type Retrato = {
  tarefas: unknown[];
  ocorrencias: unknown[];
  lista: Ocorrencia[];
  detalhes: TarefaDto[];
};

type Pedido = {
  tipo: string;
  descricao: string;
  executar: () => Promise<unknown>;
};

function alteracaoIdDe(resultado: unknown): number {
  const id =
    typeof resultado === "object" && resultado !== null && "alteracaoId" in resultado
      ? resultado.alteracaoId
      : undefined;
  if (typeof id !== "number") {
    throw new Error(`A resposta nao trouxe um alteracaoId numerico: ${JSON.stringify(resultado)}`);
  }

  return id;
}

describe("GestorAlteracao", () => {
  let pool: Pool | undefined;
  let categoriaDe: CategoriaDe = categoriasNaoLidas;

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
    categoriaDe = await lerCategorias(pool);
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

  function relogioEm(agoraIso: string): Relogio {
    return { agora: () => new Date(agoraIso) };
  }

  function criarGestor(): GestorAlteracao {
    return new GestorAlteracao(
      new RepositorioAlteracaoEmBDR(exigirPool()),
      new ValidadorAlteracao(),
      relogioEm(agoraDoDesfazer),
    );
  }

  function gestorTarefa(): GestorTarefa {
    return new GestorTarefa(
      new RepositorioTarefaEmBDR(exigirPool()),
      new RepositorioCategoriaEmBDR(exigirPool()),
      new ValidadorTarefa(),
      relogioEm(agoraDaOperacao),
    );
  }

  async function retrato(): Promise<Retrato> {
    const banco = exigirPool();
    const tarefas = await banco.query<{ id: string; linha: unknown }>(
      "select t.id, to_jsonb(t) as linha from tarefa t where t.usuario_id = $1 order by t.id",
      [usuario],
    );
    const ocorrencias = await banco.query<{ linha: unknown }>(
      `select to_jsonb(o) as linha
       from ocorrencia o join tarefa t on t.id = o.tarefa_id
       where t.usuario_id = $1
       order by o.tarefa_id, o.data_original`,
      [usuario],
    );
    const gestor = gestorTarefa();

    return {
      tarefas: tarefas.rows.map((r) => r.linha),
      ocorrencias: ocorrencias.rows.map((r) => r.linha),
      lista: await gestor.listarOcorrencias(usuario, janela),
      detalhes: await Promise.all(
        tarefas.rows.map((r) => gestor.buscarPorId(usuario, { id: r.id })),
      ),
    };
  }

  async function idsDoDiario(): Promise<number[]> {
    const { rows } = await exigirPool().query<{ id: string }>(
      "select id from alteracao where usuario_id = $1 order by id",
      [usuario],
    );

    return rows.map((r) => Number(r.id));
  }

  function pedidoDeCriar(s: Sorteio, passo: number): Pedido {
    const data = somarDias(inicioDasSeries, s.inteiro(0, 60));
    const corpo: Record<string, unknown> = {
      categoriaId: categoriaDe(usuario),
      titulo: `Criada no passo ${String(passo)}`,
      data,
      hora: s.escolher(["08:00", "14:30", null]),
      peso: s.inteiro(1, 10),
    };
    if (s.chance(0.5)) {
      corpo.repeticao = sortearRepeticao(s, data);
    }

    return {
      tipo: "criar",
      descricao: `criar ${JSON.stringify(corpo)}`,
      executar: () => gestorTarefa().criar(usuario, corpo),
    };
  }

  function pedidoNaAvulsa(s: Sorteio, passo: number, o: Ocorrencia): Pedido {
    const parametros = { id: String(o.tarefaId) };
    const sorteio = s.inteiro(0, 9);
    const como = (tipo: string, corpo: Record<string, unknown>, executar: () => Promise<unknown>): Pedido => ({
      tipo,
      descricao: `${tipo} na tarefa ${String(o.tarefaId)}: ${JSON.stringify(corpo)}`,
      executar,
    });
    if (sorteio < 2) {
      const corpo = sortearCampos(s, passo);
      return como("avulsa: editar", corpo, () => gestorTarefa().editar(usuario, parametros, corpo));
    }
    if (sorteio < 4) {
      const corpo = { data: somarDias(o.data, s.escolher([-2, -1, 1, 3])), hora: s.escolher(["09:30", null]) };
      return como("avulsa: mover", corpo, () => gestorTarefa().editar(usuario, parametros, corpo));
    }
    if (sorteio < 5) {
      const corpo = { repeticao: sortearRepeticao(s, o.data) };
      return como("avulsa: repetir", corpo, () => gestorTarefa().editar(usuario, parametros, corpo));
    }
    if (sorteio < 8) {
      const corpo = { concluida: !o.concluida };
      return como("avulsa: concluir", corpo, () =>
        gestorTarefa().definirConclusao(usuario, parametros, corpo),
      );
    }
    if (sorteio < 9) {
      return como("avulsa: excluir", {}, () => gestorTarefa().excluir(usuario, parametros, {}));
    }
    // Recusada: `dataOriginal` nao se aplica a avulsa (422).
    const corpo = { concluida: true, dataOriginal: o.data };
    return como("recusada", corpo, () => gestorTarefa().definirConclusao(usuario, parametros, corpo));
  }

  function pedidoNaSerie(s: Sorteio, passo: number, o: Ocorrencia): Pedido {
    const parametros = { id: String(o.tarefaId) };
    const dataOriginal = o.dataOriginal ?? o.data;
    const sorteio = s.inteiro(0, 99);
    const como = (tipo: string, corpo: Record<string, unknown>, executar: () => Promise<unknown>): Pedido => ({
      tipo,
      descricao: `${tipo} na serie ${String(o.tarefaId)}: ${JSON.stringify(corpo)}`,
      executar,
    });
    const editar = (escopo: "esta" | "seguintes" | "todas"): Pedido => {
      const corpo: Record<string, unknown> = { escopo, dataOriginal, ...sortearCampos(s, passo) };
      if (s.chance(0.35)) {
        corpo.data = somarDias(dataCivil(escopo === "esta" ? o.data : dataOriginal), s.escolher([-3, -1, 1, 2]));
      }
      if (escopo !== "esta" && s.chance(0.3)) {
        corpo.repeticao = s.chance(0.3) ? null : sortearRepeticao(s, dataCivil(dataOriginal));
      }
      return como(`editar ${escopo}`, corpo, () => gestorTarefa().editar(usuario, parametros, corpo));
    };
    const excluir = (escopo: "esta" | "seguintes" | "todas"): Pedido => {
      const consulta = { escopo, dataOriginal };
      return como(`excluir ${escopo}`, consulta, () => gestorTarefa().excluir(usuario, parametros, consulta));
    };

    if (sorteio < 22) {
      const corpo = { concluida: !o.concluida, dataOriginal };
      return como("ocorrencia: concluir", corpo, () =>
        gestorTarefa().definirConclusao(usuario, parametros, corpo),
      );
    }
    if (sorteio < 32) {
      return excluir("esta");
    }
    if (sorteio < 39) {
      return excluir("seguintes");
    }
    if (sorteio < 44) {
      return excluir("todas");
    }
    if (sorteio < 60) {
      return editar("esta");
    }
    if (sorteio < 78) {
      return editar("seguintes");
    }
    if (sorteio < 95) {
      return editar("todas");
    }
    // Recusada: a data nao e ocorrencia da serie (404).
    const consulta = { escopo: "esta", dataOriginal: dataForaDasSeries };
    return como("recusada", consulta, () => gestorTarefa().excluir(usuario, parametros, consulta));
  }

  async function sortearPedido(s: Sorteio, passo: number): Promise<Pedido> {
    const lista = await gestorTarefa().listarOcorrencias(usuario, janela);
    if (lista.length === 0 || s.chance(0.12)) {
      return pedidoDeCriar(s, passo);
    }
    const tarefaId = s.escolher([...new Set(lista.map((o) => o.tarefaId))]);
    const daTarefa = lista.filter((o) => o.tarefaId === tarefaId);
    // As primeiras ocorrencias sao as que mais mudam a serie inteira.
    const o = s.chance(0.6)
      ? s.escolher(daTarefa.slice(0, 3))
      : s.escolher(daTarefa);

    return o.repetida ? pedidoNaSerie(s, passo, o) : pedidoNaAvulsa(s, passo, o);
  }

  describe("desfazer", () => {
    it("numa sequencia aleatoria com semente fixa, desfazer cada operacao devolve o mesmo retrato", async () => {
      const s = criarSorteio(SEMENTE);
      const contagem = new Map<string, number>();
      let anterior: number | null = null;

      for (let passo = 0; passo < PASSOS; passo++) {
        const pedido = await sortearPedido(s, passo);
        const contexto = `semente ${String(SEMENTE)}, passo ${String(passo)}: ${pedido.descricao}`;
        contagem.set(pedido.tipo, (contagem.get(pedido.tipo) ?? 0) + 1);
        const antes = await retrato();
        const diario = await idsDoDiario();

        let resultado: unknown;
        try {
          resultado = await pedido.executar();
        } catch (erro) {
          if (!(erro instanceof EntradaInvalidaException || erro instanceof NaoEncontradoException)) {
            throw erro;
          }
          // A recusada nao muda nada, nem o diario.
          expect(await idsDoDiario(), contexto).toEqual(diario);
          expect(await retrato(), contexto).toEqual(antes);
          contagem.set("recusadas", (contagem.get("recusadas") ?? 0) + 1);
          continue;
        }

        const alteracaoId = alteracaoIdDe(resultado);
        expect(await idsDoDiario(), contexto).toEqual(
          [...diario, alteracaoId].slice(-ALTERACOES_GUARDADAS),
        );
        if (anterior !== null) {
          // So a ultima: a anterior ja nao se desfaz, e nada muda.
          await expect(
            criarGestor().desfazer(usuario, { id: String(anterior) }),
            contexto,
          ).rejects.toBeInstanceOf(RegraNegocioException);
        }

        await criarGestor().desfazer(usuario, { id: String(alteracaoId) });
        expect(await retrato(), contexto).toEqual(antes);

        anterior = alteracaoIdDe(await pedido.executar());
      }

      const resumo = Object.fromEntries(contagem);
      console.log(`sequencia: ${JSON.stringify(resumo)}`);
      // Guardas de cobertura: o gerador exercitou cada tipo de operacao.
      for (const tipo of [
        "criar",
        "avulsa: editar",
        "avulsa: mover",
        "avulsa: repetir",
        "avulsa: concluir",
        "avulsa: excluir",
        "ocorrencia: concluir",
        "excluir esta",
        "excluir seguintes",
        "excluir todas",
        "editar esta",
        "editar seguintes",
        "editar todas",
        "recusadas",
      ]) {
        expect(contagem.get(tipo) ?? 0, `${tipo} em ${JSON.stringify(resumo)}`).toBeGreaterThanOrEqual(2);
      }
    }, 120_000);
  });
});
