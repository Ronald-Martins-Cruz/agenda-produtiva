import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import { type Relogio } from "../../../src/modulos/relogio/Relogio.js";
import { RepositorioCategoriaEmBDR } from "../../../src/modulos/categoria/RepositorioCategoriaEmBDR.js";
import { GestorTarefa } from "../../../src/modulos/tarefa/GestorTarefa.js";
import { RepositorioTarefaEmBDR } from "../../../src/modulos/tarefa/RepositorioTarefaEmBDR.js";
import { TarefaDto } from "../../../src/modulos/tarefa/TarefaDto.js";
import { ValidadorTarefa } from "../../../src/modulos/tarefa/ValidadorTarefa.js";

// A tarefa ligada a um item do backlog (v3.1, fase 47): a ligacao na resposta
// e a situacao do item, que segue as tarefas ligadas a ele. Os itens e as
// ligacoes entram por SQL, para este spec nao depender do agendar (que e do
// GestorBacklog). O usuario 4 nao tem tarefa nem item na massa.

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

const usuario = 4;
const outroUsuario = 2;
const entradaDoItem = "2026-10-12T09:00:00.000Z";
const agoraDoPreparo = "2026-10-20T10:00:00.000Z";
const agoraDaOperacao = "2026-10-21T12:00:00.000Z";
const agoraDepois = "2026-10-22T08:00:00.000Z";
const jaAgendado = "O item já possui uma tarefa agendada pendente.";

type EstadoTarefa = "pendente" | "concluida" | "naoFeita";
type LinhaItem = { situacao: string; concluido_em: Date | null; atualizado_em: Date };

describe("GestorTarefa", () => {
  let pool: Pool | undefined;
  let saude = 0;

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
    const { rows } = await pool.query<{ id: string }>(
      "select id from categoria where usuario_id = $1 and nome = 'Saúde'",
      [usuario],
    );
    saude = Number(rows[0]?.id);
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

  function criarGestor(agoraIso = agoraDaOperacao): GestorTarefa {
    const relogio: Relogio = { agora: () => new Date(agoraIso) };

    return new GestorTarefa(
      new RepositorioTarefaEmBDR(exigirPool()),
      new RepositorioCategoriaEmBDR(exigirPool()),
      new ValidadorTarefa(),
      relogio,
    );
  }

  /** Um item no quadro, com a entrada em `entradaDoItem`. */
  async function criarItem(
    titulo: string,
    situacao: "quadro" | "descartado" = "quadro",
  ): Promise<number> {
    const { rows } = await exigirPool().query<{ id: string }>(
      `insert into item_backlog
         (usuario_id, titulo, categoria_id, ordem, situacao, descartado_em, criado_em, atualizado_em)
       values ($1, $2, $3, 0, $4, $5, $6, $6)
       returning id`,
      [
        usuario,
        titulo,
        saude,
        situacao,
        situacao === "descartado" ? agoraDoPreparo : null,
        entradaDoItem,
      ],
    );
    return Number(rows[0]?.id);
  }

  /** Uma avulsa ligada ao item, por SQL. */
  async function ligarTarefa(
    itemId: number,
    data: string,
    estado: EstadoTarefa = "pendente",
  ): Promise<number> {
    const { rows } = await exigirPool().query<{ id: string }>(
      `insert into tarefa
         (usuario_id, titulo, data, peso, categoria_id, item_backlog_id, concluida_em, nao_feita_em)
       values ($1, 'Tarefa do item', $2, 5, $3, $4, $5, $6)
       returning id`,
      [
        usuario,
        data,
        saude,
        itemId,
        estado === "concluida" ? agoraDoPreparo : null,
        estado === "naoFeita" ? agoraDoPreparo : null,
      ],
    );
    return Number(rows[0]?.id);
  }

  /** Uma avulsa sem ligacao, pela API. */
  async function criarAvulsa(data: string): Promise<number> {
    const { tarefa } = await criarGestor(agoraDoPreparo).criar(usuario, {
      categoriaId: saude,
      titulo: "Sem ligacao",
      data,
    });
    return tarefa.id;
  }

  /** Concluido no preparo, como se uma tarefa ligada o tivesse concluido. */
  async function marcarItemConcluido(itemId: number): Promise<void> {
    await exigirPool().query(
      "update item_backlog set situacao = 'concluido', concluido_em = $2 where id = $1",
      [itemId, agoraDoPreparo],
    );
  }

  async function itemDe(id: number): Promise<LinhaItem | undefined> {
    const { rows } = await exigirPool().query<LinhaItem>(
      "select situacao, concluido_em, atualizado_em from item_backlog where id = $1",
      [id],
    );
    return rows[0];
  }

  async function quantasAlteracoes(): Promise<number> {
    const { rows } = await exigirPool().query<{ total: string }>(
      "select count(*) as total from alteracao where usuario_id = $1",
      [usuario],
    );
    return Number(rows[0]?.total);
  }

  async function marcasDe(id: number): Promise<[Date | null, Date | null]> {
    const { rows } = await exigirPool().query<{
      concluida_em: Date | null;
      nao_feita_em: Date | null;
    }>("select concluida_em, nao_feita_em from tarefa where id = $1", [id]);
    return [rows[0]?.concluida_em ?? null, rows[0]?.nao_feita_em ?? null];
  }

  describe("buscarPorId", () => {
    it("traz o item do backlog de que a tarefa veio, com a entrada dele", async () => {
      const item = await criarItem("Item da busca");
      const tarefa = await ligarTarefa(item, "2026-11-02");

      const dto = await criarGestor().buscarPorId(usuario, { id: String(tarefa) });

      expect(dto).toBeInstanceOf(TarefaDto);
      expect(dto).toEqual(
        expect.objectContaining({
          id: tarefa,
          itemBacklogId: item,
          origemBacklog: { id: item, criadoEm: entradaDoItem },
        }),
      );
    });

    it("sem ligacao, itemBacklogId e origemBacklog vem nulos", async () => {
      const tarefa = await criarAvulsa("2026-11-03");

      const dto = await criarGestor().buscarPorId(usuario, { id: String(tarefa) });

      expect(dto).toEqual(
        expect.objectContaining({ id: tarefa, itemBacklogId: null, origemBacklog: null }),
      );
    });
  });

  describe("listarOcorrencias", () => {
    it("a avulsa ligada traz o item e a entrada dele; a sem ligacao, nulos", async () => {
      const item = await criarItem("Item da grade");
      const ligada = await ligarTarefa(item, "2026-11-09");
      const solta = await criarAvulsa("2026-11-09");

      const ocorrencias = await criarGestor().listarOcorrencias(usuario, {
        de: "2026-11-09",
        ate: "2026-11-09",
      });

      expect(ocorrencias).toContainEqual(
        expect.objectContaining({
          tarefaId: ligada,
          itemBacklogId: item,
          origemBacklog: { id: item, criadoEm: entradaDoItem },
        }),
      );
      expect(ocorrencias).toContainEqual(
        expect.objectContaining({ tarefaId: solta, itemBacklogId: null, origemBacklog: null }),
      );
    });
  });

  describe("editar", () => {
    it("recusa com 422 a repeticao numa tarefa ligada, sem gravar nada", async () => {
      const item = await criarItem("Item que nao se repete");
      const tarefa = await ligarTarefa(item, "2026-11-04");
      const antes = await quantasAlteracoes();

      const promessa = criarGestor().editar(
        usuario,
        { id: String(tarefa) },
        { repeticao: { frequencia: "diaria", intervalo: 1, termino: { tipo: "nunca" } } },
      );

      await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(promessa).rejects.toThrow(
        "repeticao: a tarefa do backlog nao se repete",
      );
      expect(await quantasAlteracoes()).toBe(antes);
      const dto = await criarGestor().buscarPorId(usuario, { id: String(tarefa) });
      expect(dto.repeticao).toBeNull();
    });

    it("mover a tarefa ligada guarda tambem o item no diario, e o item nao muda", async () => {
      const item = await criarItem("Item da tarefa movida");
      const tarefa = await ligarTarefa(item, "2026-11-05");

      const { alteracaoId } = await criarGestor().editar(
        usuario,
        { id: String(tarefa) },
        { data: "2026-11-06", hora: "09:00" },
      );

      const { rows } = await exigirPool().query<{ itens: { id: number }[] | null }>(
        "select antes -> 'itensBacklog' as itens from alteracao where id = $1",
        [alteracaoId],
      );
      expect(rows[0]?.itens?.map((linha) => Number(linha.id))).toEqual([item]);
      expect((await itemDe(item))?.situacao).toBe("quadro");
    });
  });

  describe("definirConclusao", () => {
    it("concluir a tarefa ligada conclui o item, com o instante da operacao", async () => {
      const item = await criarItem("Item concluido pela tarefa");
      const tarefa = await ligarTarefa(item, "2026-11-10");

      const { alteracaoId } = await criarGestor().definirConclusao(
        usuario,
        { id: String(tarefa) },
        { concluida: true },
      );

      expect(alteracaoId).toEqual(expect.any(Number));
      expect(await itemDe(item)).toEqual({
        situacao: "concluido",
        concluido_em: new Date(agoraDaOperacao),
        atualizado_em: new Date(agoraDaOperacao),
      });
    });

    it("guarda o item na imagem da conclusao", async () => {
      const item = await criarItem("Item na imagem da conclusao");
      const tarefa = await ligarTarefa(item, "2026-11-10");

      const { alteracaoId } = await criarGestor().definirConclusao(
        usuario,
        { id: String(tarefa) },
        { concluida: true },
      );

      const { rows } = await exigirPool().query<{
        itens: { id: number; situacao: string }[] | null;
      }>("select antes -> 'itensBacklog' as itens from alteracao where id = $1", [alteracaoId]);
      expect(rows[0]?.itens).toEqual([expect.objectContaining({ id: item, situacao: "quadro" })]);
    });

    it("o item ja concluido por outra tarefa fica como estava", async () => {
      const item = await criarItem("Item concluido antes");
      await ligarTarefa(item, "2026-11-01", "concluida");
      await marcarItemConcluido(item);
      await exigirPool().query(
        "update item_backlog set atualizado_em = $2 where id = $1",
        [item, agoraDoPreparo],
      );
      const outra = await ligarTarefa(item, "2026-11-11", "naoFeita");

      await criarGestor().definirConclusao(usuario, { id: String(outra) }, { concluida: true });

      expect(await itemDe(item)).toEqual({
        situacao: "concluido",
        concluido_em: new Date(agoraDoPreparo),
        atualizado_em: new Date(agoraDoPreparo),
      });
    });

    it("desmarcar a conclusao devolve o item ao quadro", async () => {
      const item = await criarItem("Item que volta ao quadro");
      const tarefa = await ligarTarefa(item, "2026-11-12");
      await criarGestor(agoraDoPreparo).definirConclusao(
        usuario,
        { id: String(tarefa) },
        { concluida: true },
      );

      await criarGestor(agoraDepois).definirConclusao(
        usuario,
        { id: String(tarefa) },
        { concluida: false },
      );

      expect(await itemDe(item)).toEqual({
        situacao: "quadro",
        concluido_em: null,
        atualizado_em: new Date(agoraDepois),
      });
    });

    it("o item descartado nao muda", async () => {
      const item = await criarItem("Item descartado", "descartado");
      const tarefa = await ligarTarefa(item, "2026-11-13", "naoFeita");

      await criarGestor().definirConclusao(usuario, { id: String(tarefa) }, { concluida: true });

      expect((await itemDe(item))?.situacao).toBe("descartado");
    });

    it("desmarcar quando o item ja tem outra tarefa pendente responde 409, sem gravar nada", async () => {
      const item = await criarItem("Item com outra pendente");
      const naoFeita = await ligarTarefa(item, "2026-11-14", "naoFeita");
      await ligarTarefa(item, "2026-11-15");
      // Concluir a "Nao fiz" tira a marca; a outra continua pendente.
      await criarGestor(agoraDoPreparo).definirConclusao(
        usuario,
        { id: String(naoFeita) },
        { concluida: true },
      );
      const antes = await quantasAlteracoes();

      const promessa = criarGestor().definirConclusao(
        usuario,
        { id: String(naoFeita) },
        { concluida: false },
      );

      await expect(promessa).rejects.toMatchObject({ status: 409 });
      await expect(promessa).rejects.toThrow(jaAgendado);
      expect(await quantasAlteracoes()).toBe(antes);
      expect(await marcasDe(naoFeita)).toEqual([new Date(agoraDoPreparo), null]);
    });
  });

  describe("definirNaoFeita", () => {
    it("na pendente ligada, o item fica no quadro e a tentativa continua ligada a ele", async () => {
      const item = await criarItem("Item da tentativa");
      const tarefa = await ligarTarefa(item, "2026-11-16");

      await criarGestor().definirNaoFeita(usuario, { id: String(tarefa) }, { naoFeita: true });

      expect((await itemDe(item))?.situacao).toBe("quadro");
      const dto = await criarGestor().buscarPorId(usuario, { id: String(tarefa) });
      expect(dto).toEqual(expect.objectContaining({ naoFeita: true, itemBacklogId: item }));
    });

    it("na concluida ligada, tira a conclusao e devolve o item ao quadro", async () => {
      const item = await criarItem("Item da concluida que nao fiz");
      const tarefa = await ligarTarefa(item, "2026-11-17");
      await criarGestor(agoraDoPreparo).definirConclusao(
        usuario,
        { id: String(tarefa) },
        { concluida: true },
      );

      await criarGestor().definirNaoFeita(usuario, { id: String(tarefa) }, { naoFeita: true });

      expect(await itemDe(item)).toEqual({
        situacao: "quadro",
        concluido_em: null,
        atualizado_em: new Date(agoraDaOperacao),
      });
    });

    it("desmarcar quando o item ja tem outra tarefa pendente responde 409, sem gravar nada", async () => {
      const item = await criarItem("Item reagendado");
      const naoFeita = await ligarTarefa(item, "2026-11-18", "naoFeita");
      await ligarTarefa(item, "2026-11-19");
      const antes = await quantasAlteracoes();

      const promessa = criarGestor().definirNaoFeita(
        usuario,
        { id: String(naoFeita) },
        { naoFeita: false },
      );

      await expect(promessa).rejects.toMatchObject({ status: 409 });
      await expect(promessa).rejects.toThrow(jaAgendado);
      expect(await quantasAlteracoes()).toBe(antes);
      expect(await marcasDe(naoFeita)).toEqual([null, new Date(agoraDoPreparo)]);
    });

    it("nao mexe no item de outro usuario nem em tarefa sem ligacao", async () => {
      const tarefa = await criarAvulsa("2026-11-20");

      const { tarefa: dto } = await criarGestor().definirNaoFeita(
        usuario,
        { id: String(tarefa) },
        { naoFeita: true },
      );

      expect(dto).toEqual(expect.objectContaining({ naoFeita: true, itemBacklogId: null }));
      await expect(
        criarGestor().definirNaoFeita(outroUsuario, { id: String(tarefa) }, { naoFeita: false }),
      ).rejects.toThrow("Tarefa nao encontrada");
    });
  });

  describe("excluir", () => {
    it("excluir a concluida que concluia o item o devolve ao quadro", async () => {
      const item = await criarItem("Item da concluida excluida");
      const tarefa = await ligarTarefa(item, "2026-11-23");
      await criarGestor(agoraDoPreparo).definirConclusao(
        usuario,
        { id: String(tarefa) },
        { concluida: true },
      );

      await criarGestor().excluir(usuario, { id: String(tarefa) });

      expect(await itemDe(item)).toEqual({
        situacao: "quadro",
        concluido_em: null,
        atualizado_em: new Date(agoraDaOperacao),
      });
    });

    it("excluir uma de duas concluidas deixa o item concluido", async () => {
      const item = await criarItem("Item com duas concluidas");
      await ligarTarefa(item, "2026-11-24", "concluida");
      const tarefa = await ligarTarefa(item, "2026-11-25", "naoFeita");
      await criarGestor(agoraDoPreparo).definirConclusao(
        usuario,
        { id: String(tarefa) },
        { concluida: true },
      );

      await criarGestor().excluir(usuario, { id: String(tarefa) });

      expect(await itemDe(item)).toEqual({
        situacao: "concluido",
        concluido_em: new Date(agoraDoPreparo),
        atualizado_em: new Date(agoraDoPreparo),
      });
    });
  });
});
