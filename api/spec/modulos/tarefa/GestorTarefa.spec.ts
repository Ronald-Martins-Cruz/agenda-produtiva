import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import { NaoEncontradoException } from "../../../src/excecoes/NaoEncontradoException.js";
import { dataCivil, somarDias } from "../../../src/modulos/data-civil/DataCivil.js";
import { type Relogio } from "../../../src/modulos/relogio/Relogio.js";
import { GestorTarefa } from "../../../src/modulos/tarefa/GestorTarefa.js";
import { Ocorrencia } from "../../../src/modulos/tarefa/Ocorrencia.js";
import { RepositorioTarefaEmBDR } from "../../../src/modulos/tarefa/RepositorioTarefaEmBDR.js";
import {
  ResultadoTarefa,
  TarefaDto,
} from "../../../src/modulos/tarefa/TarefaDto.js";
import { ValidadorTarefa } from "../../../src/modulos/tarefa/ValidadorTarefa.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

// Ancorado na massa de api/sql/teste/005-usuarios-login.sql e 010-tarefas.sql.
const usuario = 1;
const outroUsuario = 2;
const idTarefaD = 4; // ter 06/10, 14:00, peso 2, pendente
const idTarefaDoOutroUsuario = 100;
const idInexistente = 9999;
// As tarefas criadas pelos testes ficam longe de outubro de 2026, para nao
// entrarem nas listagens ancoradas na massa.
const dataDeTeste = "2027-03-15";
const agoraDoTeste = "2026-10-06T15:00:00.000Z";
const agoraDepois = "2026-10-07T09:30:00.000Z";

// Ordem esperada de 01 a 31/10 (data, hora com nula primeiro, titulo, id).
const idsDeOutubroEmOrdem = [7, 8, 1, 2, 3, 4, 5, 6, 9, 11, 10, 12, 13, 14, 15];

describe("GestorTarefa", () => {
  let pool: Pool | undefined;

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

  function criarGestor(agoraIso = agoraDoTeste): GestorTarefa {
    const relogio: Relogio = { agora: () => new Date(agoraIso) };

    return new GestorTarefa(
      new RepositorioTarefaEmBDR(exigirPool()),
      new ValidadorTarefa(),
      relogio,
    );
  }

  async function criarTarefaDeTeste(): Promise<number> {
    const resultado = await criarGestor().criar(usuario, {
      titulo: "Tarefa de teste",
      data: dataDeTeste,
    });

    return resultado.tarefa.id;
  }

  async function esperarEntradaInvalida(
    promessa: Promise<unknown>,
    trecho?: string,
  ): Promise<void> {
    const erro: unknown = await promessa.then(
      () => undefined,
      (e: unknown) => e,
    );

    expect(erro).toBeInstanceOf(EntradaInvalidaException);
    expect((erro as EntradaInvalidaException).status).toBe(422);
    if (trecho !== undefined) {
      expect((erro as EntradaInvalidaException).mensagens.join(" ")).toContain(
        trecho,
      );
    }
  }

  const entradasInvalidasDeCriacao: [string, Record<string, unknown>][] = [
    ["data inexistente (2026-02-30)", { data: "2026-02-30" }],
    ["data fora do formato", { data: "30/10/2026" }],
    ["data ausente", { data: undefined }],
    ["hora 24:00", { hora: "24:00" }],
    ["hora sem zero a esquerda", { hora: "9:30" }],
    ["peso 0", { peso: 0 }],
    ["peso 11", { peso: 11 }],
    ["peso fracionario", { peso: 5.5 }],
    ["peso em texto", { peso: "5" }],
    ["titulo so com espacos", { titulo: "   " }],
    ["titulo ausente", { titulo: undefined }],
    ["titulo com 201 caracteres", { titulo: "x".repeat(201) }],
    ["descricao com 8001 caracteres", { descricao: "x".repeat(8001) }],
  ];

  describe("criar", () => {
    it("cria com os padroes, tira os espacos do titulo e carimba pelo relogio", async () => {
      const resultado = await criarGestor().criar(usuario, {
        titulo: "  Comprar pao  ",
        data: dataDeTeste,
      });

      expect(resultado).toBeInstanceOf(ResultadoTarefa);
      expect(resultado.alteracaoId).toBeNull();
      expect(resultado.tarefa).toBeInstanceOf(TarefaDto);
      expect(resultado.tarefa).toEqual(
        expect.objectContaining({
          id: expect.any(Number) as number,
          titulo: "Comprar pao",
          descricao: "",
          data: dataDeTeste,
          hora: null,
          peso: 5,
          concluida: false,
          concluidaEm: null,
          repeticao: null,
        }),
      );
      expect(resultado.tarefa.id).toBeGreaterThan(idTarefaDoOutroUsuario);

      const { rows } = await exigirPool().query<{
        usuario_id: string;
        criado_em: Date;
        atualizado_em: Date;
        regra: string | null;
      }>(
        "select usuario_id, criado_em, atualizado_em, regra from tarefa where id = $1",
        [resultado.tarefa.id],
      );
      expect(rows[0]?.usuario_id).toBe("1");
      expect(rows[0]?.criado_em.toISOString()).toBe(agoraDoTeste);
      expect(rows[0]?.atualizado_em.toISOString()).toBe(agoraDoTeste);
      expect(rows[0]?.regra).toBeNull();
    });

    it("guarda hora, descricao e peso informados", async () => {
      const resultado = await criarGestor().criar(usuario, {
        titulo: "Dentista",
        descricao: "Levar o exame",
        data: dataDeTeste,
        hora: "09:30",
        peso: 10,
      });

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({
          descricao: "Levar o exame",
          hora: "09:30",
          peso: 10,
        }),
      );
    });

    it("aceita as bordas: titulo de 200, descricao de 8000, peso 1, hora 23:59", async () => {
      const resultado = await criarGestor().criar(usuario, {
        titulo: "x".repeat(200),
        descricao: "y".repeat(8000),
        data: dataDeTeste,
        hora: "23:59",
        peso: 1,
      });

      expect(resultado.tarefa.titulo).toHaveLength(200);
      expect(resultado.tarefa.descricao).toHaveLength(8000);
      expect(resultado.tarefa.peso).toBe(1);
    });

    it.each(entradasInvalidasDeCriacao)(
      "responde 422 para %s",
      async (_nome, alteracao) => {
        const corpo = {
          titulo: "Valida",
          data: dataDeTeste,
          ...alteracao,
        };

        await esperarEntradaInvalida(criarGestor().criar(usuario, corpo));
      },
    );

    it("responde 422 quando o corpo nao e um objeto", async () => {
      await esperarEntradaInvalida(criarGestor().criar(usuario, "texto"));
    });

    it("responde 422 com a mensagem especifica quando vem repeticao", async () => {
      await esperarEntradaInvalida(
        criarGestor().criar(usuario, {
          titulo: "Repetida",
          data: dataDeTeste,
          repeticao: { frequencia: "diaria" },
        }),
        "repetição ainda não suportada",
      );
    });
  });

  describe("buscarPorId", () => {
    it("devolve a tarefa do usuario", async () => {
      const tarefa = await criarGestor().buscarPorId(usuario, {
        id: String(idTarefaD),
      });

      expect(tarefa).toBeInstanceOf(TarefaDto);
      expect(tarefa).toEqual(
        expect.objectContaining({
          id: 4,
          titulo: "D",
          descricao: "ter 06, pendente",
          data: "2026-10-06",
          hora: "14:00",
          peso: 2,
          concluida: false,
          concluidaEm: null,
          repeticao: null,
        }),
      );
    });

    it("devolve concluida e o instante da conclusao de uma tarefa concluida", async () => {
      const tarefa = await criarGestor().buscarPorId(usuario, { id: "3" });

      expect(tarefa.concluida).toBe(true);
      expect(tarefa.concluidaEm).toBe("2026-10-06T12:00:00.000Z");
    });

    it("responde 404 para tarefa inexistente", async () => {
      await expect(
        criarGestor().buscarPorId(usuario, { id: String(idInexistente) }),
      ).rejects.toBeInstanceOf(NaoEncontradoException);
    });

    it("responde 404 para tarefa de outro usuario, como se nao existisse", async () => {
      const promessa = criarGestor().buscarPorId(usuario, {
        id: String(idTarefaDoOutroUsuario),
      });

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow("Tarefa nao encontrada");
    });

    it.each(["abc", "0", "-1", "1.5"])(
      "responde 422 para o id %s",
      async (id) => {
        await esperarEntradaInvalida(criarGestor().buscarPorId(usuario, { id }));
      },
    );
  });

  describe("editar", () => {
    it("altera so os campos enviados", async () => {
      const id = await criarTarefaDeTeste();

      const resultado = await criarGestor(agoraDepois).editar(
        usuario,
        { id: String(id) },
        { peso: 8 },
      );

      expect(resultado).toBeInstanceOf(ResultadoTarefa);
      expect(resultado.alteracaoId).toBeNull();
      expect(resultado.tarefa).toEqual(
        expect.objectContaining({
          id,
          titulo: "Tarefa de teste",
          data: dataDeTeste,
          hora: null,
          peso: 8,
        }),
      );

      const { rows } = await exigirPool().query<{ atualizado_em: Date }>(
        "select atualizado_em from tarefa where id = $1",
        [id],
      );
      expect(rows[0]?.atualizado_em.toISOString()).toBe(agoraDepois);
    });

    it("altera todos os campos de uma vez, tirando os espacos do titulo", async () => {
      const id = await criarTarefaDeTeste();

      const resultado = await criarGestor().editar(
        usuario,
        { id: String(id) },
        {
          titulo: "  Novo titulo ",
          descricao: "Nova descricao",
          data: "2027-04-01",
          hora: "07:45",
          peso: 3,
        },
      );

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({
          titulo: "Novo titulo",
          descricao: "Nova descricao",
          data: "2027-04-01",
          hora: "07:45",
          peso: 3,
        }),
      );
    });

    it("tira a hora com hora nula (a tarefa vira de dia inteiro)", async () => {
      const criada = await criarGestor().criar(usuario, {
        titulo: "Com hora",
        data: dataDeTeste,
        hora: "10:00",
      });

      const resultado = await criarGestor().editar(
        usuario,
        { id: String(criada.tarefa.id) },
        { hora: null },
      );

      expect(resultado.tarefa.hora).toBeNull();
    });

    it("com corpo vazio devolve a tarefa como esta", async () => {
      const id = await criarTarefaDeTeste();

      const resultado = await criarGestor().editar(
        usuario,
        { id: String(id) },
        {},
      );

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ id, titulo: "Tarefa de teste", peso: 5 }),
      );
    });

    it("preserva a conclusao ao editar", async () => {
      const id = await criarTarefaDeTeste();
      await criarGestor().definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: true },
      );

      const resultado = await criarGestor(agoraDepois).editar(
        usuario,
        { id: String(id) },
        { titulo: "Editada concluida" },
      );

      expect(resultado.tarefa.concluida).toBe(true);
      expect(resultado.tarefa.concluidaEm).toBe(agoraDoTeste);
    });

    it("responde 404 para tarefa inexistente e para a de outro usuario, sem alterar", async () => {
      await expect(
        criarGestor().editar(
          usuario,
          { id: String(idInexistente) },
          { peso: 1 },
        ),
      ).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(
        criarGestor().editar(
          usuario,
          { id: String(idTarefaDoOutroUsuario) },
          { peso: 1 },
        ),
      ).rejects.toBeInstanceOf(NaoEncontradoException);

      const { rows } = await exigirPool().query<{ peso: number }>(
        "select peso from tarefa where id = $1",
        [idTarefaDoOutroUsuario],
      );
      expect(rows[0]?.peso).toBe(5);
    });

    it.each([
      ["peso 0", { peso: 0 }],
      ["peso 11", { peso: 11 }],
      ["titulo so com espacos", { titulo: "  " }],
      ["titulo nulo", { titulo: null }],
      ["data inexistente", { data: "2026-02-30" }],
      ["hora 24:00", { hora: "24:00" }],
      ["descricao nula", { descricao: null }],
    ])("responde 422 para %s", async (_nome, corpo) => {
      await esperarEntradaInvalida(
        criarGestor().editar(usuario, { id: String(idTarefaD) }, corpo),
      );
    });

    it("responde 422 com a mensagem especifica quando vem repeticao", async () => {
      await esperarEntradaInvalida(
        criarGestor().editar(
          usuario,
          { id: String(idTarefaD) },
          { repeticao: null },
        ),
        "repetição ainda não suportada",
      );
    });
  });

  describe("definirConclusao", () => {
    it("conclui gravando o instante do relogio", async () => {
      const id = await criarTarefaDeTeste();

      const resultado = await criarGestor().definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: true },
      );

      expect(resultado).toBeInstanceOf(ResultadoTarefa);
      expect(resultado.alteracaoId).toBeNull();
      expect(resultado.tarefa.concluida).toBe(true);
      expect(resultado.tarefa.concluidaEm).toBe(agoraDoTeste);
    });

    it("e idempotente: concluir de novo preserva o instante da primeira conclusao", async () => {
      const id = await criarTarefaDeTeste();
      await criarGestor().definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: true },
      );

      const resultado = await criarGestor(agoraDepois).definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: true },
      );

      expect(resultado.tarefa.concluida).toBe(true);
      expect(resultado.tarefa.concluidaEm).toBe(agoraDoTeste);
    });

    it("desmarca zerando o instante, e desmarcar de novo nao falha", async () => {
      const id = await criarTarefaDeTeste();
      await criarGestor().definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: true },
      );

      const primeira = await criarGestor().definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: false },
      );
      const segunda = await criarGestor().definirConclusao(
        usuario,
        { id: String(id) },
        { concluida: false },
      );

      expect(primeira.tarefa.concluida).toBe(false);
      expect(primeira.tarefa.concluidaEm).toBeNull();
      expect(segunda.tarefa.concluida).toBe(false);
      expect(segunda.tarefa.concluidaEm).toBeNull();
    });

    it("responde 404 para inexistente e para a de outro usuario, sem concluir", async () => {
      await expect(
        criarGestor().definirConclusao(
          usuario,
          { id: String(idInexistente) },
          { concluida: true },
        ),
      ).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(
        criarGestor().definirConclusao(
          usuario,
          { id: String(idTarefaDoOutroUsuario) },
          { concluida: true },
        ),
      ).rejects.toBeInstanceOf(NaoEncontradoException);

      const { rows } = await exigirPool().query<{ concluida_em: Date | null }>(
        "select concluida_em from tarefa where id = $1",
        [idTarefaDoOutroUsuario],
      );
      expect(rows[0]?.concluida_em).toBeNull();
    });

    it.each([
      ["texto", { concluida: "true" }],
      ["ausente", {}],
      ["nulo", { concluida: null }],
    ])("responde 422 quando concluida e %s", async (_nome, corpo) => {
      await esperarEntradaInvalida(
        criarGestor().definirConclusao(
          usuario,
          { id: String(idTarefaD) },
          corpo,
        ),
      );
    });
  });

  describe("excluir", () => {
    it("apaga a tarefa", async () => {
      const id = await criarTarefaDeTeste();

      await expect(
        criarGestor().excluir(usuario, { id: String(id) }),
      ).resolves.toBeUndefined();

      await expect(
        criarGestor().buscarPorId(usuario, { id: String(id) }),
      ).rejects.toBeInstanceOf(NaoEncontradoException);
    });

    it("responde 404 para inexistente e para a de outro usuario, sem apagar", async () => {
      await expect(
        criarGestor().excluir(usuario, { id: String(idInexistente) }),
      ).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(
        criarGestor().excluir(usuario, { id: String(idTarefaDoOutroUsuario) }),
      ).rejects.toBeInstanceOf(NaoEncontradoException);

      const { rows } = await exigirPool().query<{ total: string }>(
        "select count(*) as total from tarefa where id = $1",
        [idTarefaDoOutroUsuario],
      );
      expect(rows[0]?.total).toBe("1");
    });
  });

  describe("listarOcorrencias", () => {
    it("devolve as tarefas do mes na ordem data, hora (nula primeiro), titulo e id", async () => {
      const ocorrencias = await criarGestor().listarOcorrencias(usuario, {
        de: "2026-10-01",
        ate: "2026-10-31",
      });

      expect(ocorrencias.map((o) => o.tarefaId)).toEqual(idsDeOutubroEmOrdem);
      expect(ocorrencias[0]).toBeInstanceOf(Ocorrencia);
    });

    it("devolve a forma definitiva da ocorrencia de uma avulsa", async () => {
      const ocorrencias = await criarGestor().listarOcorrencias(usuario, {
        de: "2026-10-06",
        ate: "2026-10-06",
      });

      expect(JSON.parse(JSON.stringify(ocorrencias))).toEqual([
        {
          tarefaId: 3,
          dataOriginal: null,
          data: "2026-10-06",
          hora: null,
          titulo: "C",
          descricao: "ter 06, concluida",
          peso: 8,
          concluida: true,
          repetida: false,
        },
        {
          tarefaId: 4,
          dataOriginal: null,
          data: "2026-10-06",
          hora: "14:00",
          titulo: "D",
          descricao: "ter 06, pendente",
          peso: 2,
          concluida: false,
          repetida: false,
        },
      ]);
    });

    it("inclui os dois extremos do intervalo e deixa de fora os vizinhos", async () => {
      const ocorrencias = await criarGestor().listarOcorrencias(usuario, {
        de: "2026-09-30",
        ate: "2026-10-01",
      });

      expect(ocorrencias.map((o) => o.tarefaId)).toEqual([16, 7]);
    });

    it("so enxerga as tarefas do proprio usuario", async () => {
      const doUsuario = await criarGestor().listarOcorrencias(usuario, {
        de: "2026-10-06",
        ate: "2026-10-06",
      });
      const doOutro = await criarGestor().listarOcorrencias(outroUsuario, {
        de: "2026-10-01",
        ate: "2026-10-31",
      });

      expect(doUsuario.map((o) => o.tarefaId)).not.toContain(
        idTarefaDoOutroUsuario,
      );
      expect(doOutro.map((o) => o.tarefaId)).toEqual([idTarefaDoOutroUsuario]);
    });

    it("devolve lista vazia quando nada cai no intervalo", async () => {
      const ocorrencias = await criarGestor().listarOcorrencias(usuario, {
        de: "2026-12-01",
        ate: "2026-12-31",
      });

      expect(ocorrencias).toEqual([]);
    });

    it("aceita um dia so (de igual a ate) e o periodo maximo", async () => {
      const de = dataCivil("2026-01-01");

      await expect(
        criarGestor().listarOcorrencias(usuario, { de, ate: de }),
      ).resolves.toEqual([]);
      const noPeriodoMaximo = await criarGestor().listarOcorrencias(usuario, {
        de,
        ate: somarDias(de, 3660),
      });
      expect(noPeriodoMaximo.length).toBeGreaterThanOrEqual(
        idsDeOutubroEmOrdem.length + 2,
      );
    });

    it.each([
      ["de depois de ate", { de: "2026-10-31", ate: "2026-10-01" }],
      ["periodo de 3661 dias", { de: "2026-01-01", ate: somarDias(dataCivil("2026-01-01"), 3661) }],
      ["data inexistente", { de: "2026-02-30", ate: "2026-03-05" }],
      ["de ausente", { ate: "2026-10-31" }],
      ["ate ausente", { de: "2026-10-01" }],
      ["data fora do formato", { de: "01/10/2026", ate: "31/10/2026" }],
    ])("responde 422 para %s", async (_nome, consulta) => {
      await esperarEntradaInvalida(
        criarGestor().listarOcorrencias(usuario, consulta),
      );
    });
  });
});
