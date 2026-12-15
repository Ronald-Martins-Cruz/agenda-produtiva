import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import { NaoEncontradoException } from "../../../src/excecoes/NaoEncontradoException.js";
import { RegraNegocioException } from "../../../src/excecoes/RegraNegocioException.js";
import { GestorAlteracao } from "../../../src/modulos/alteracao/GestorAlteracao.js";
import { RepositorioAlteracaoEmBDR } from "../../../src/modulos/alteracao/RepositorioAlteracaoEmBDR.js";
import { ValidadorAlteracao } from "../../../src/modulos/alteracao/ValidadorAlteracao.js";
import { GestorBacklog } from "../../../src/modulos/backlog/GestorBacklog.js";
import {
  DetalhesItemBacklogDto,
  ItemBacklogDto,
} from "../../../src/modulos/backlog/ItemBacklogDto.js";
import { RepositorioItemBacklogEmBDR } from "../../../src/modulos/backlog/RepositorioItemBacklogEmBDR.js";
import { ValidadorBacklog } from "../../../src/modulos/backlog/ValidadorBacklog.js";
import { RepositorioCategoriaEmBDR } from "../../../src/modulos/categoria/RepositorioCategoriaEmBDR.js";
import { type Relogio } from "../../../src/modulos/relogio/Relogio.js";
import { RepositorioTarefaEmBDR } from "../../../src/modulos/tarefa/RepositorioTarefaEmBDR.js";
import { ResultadoTarefa } from "../../../src/modulos/tarefa/TarefaDto.js";
import { ValidadorTarefa } from "../../../src/modulos/tarefa/ValidadorTarefa.js";

// O agendamento do backlog (v3.1, fase 47): agendar, "Concluir" direto, "Nao
// fiz e agendar de novo", os detalhes com o historico e a marca do cartao. O
// usuario 4 nao tem tarefa nem item na massa; o 2 e o "outro usuario".

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

const usuario = 4;
const outroUsuario = 2;
const hoje = "2026-10-21";
const agoraDoPreparo = "2026-10-12T09:00:00.000Z";
const agoraDaOperacao = "2026-10-21T12:00:00.000Z";
const agoraDoDesfazer = "2026-10-21T12:00:05.000Z";

const jaAgendado = "O item já possui uma tarefa agendada pendente.";
const soDoQuadroAgenda = "So um item do quadro pode ser agendado";
const soDoQuadroConclui = "So um item do quadro pode ser concluido";
const semAtrasada = "O item nao possui tarefa atrasada";
const itemNaoEncontrado = "Item do backlog nao encontrado";

type EstadoTarefa = "pendente" | "concluida" | "naoFeita";
type LinhaTarefa = {
  id: string;
  titulo: string;
  descricao: string;
  data: string;
  hora: string | null;
  peso: number;
  categoria_id: string;
  concluida_em: Date | null;
  nao_feita_em: Date | null;
};

describe("GestorBacklog", () => {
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

  function criarGestor(agoraIso = agoraDaOperacao): GestorBacklog {
    const p = exigirPool();
    const relogio: Relogio = { agora: () => new Date(agoraIso) };

    return new GestorBacklog(
      new RepositorioItemBacklogEmBDR(p),
      new RepositorioCategoriaEmBDR(p),
      new RepositorioTarefaEmBDR(p),
      new ValidadorBacklog(),
      new ValidadorTarefa(),
      relogio,
    );
  }

  async function desfazer(alteracaoId: number): Promise<void> {
    const relogio: Relogio = { agora: () => new Date(agoraDoDesfazer) };
    await new GestorAlteracao(
      new RepositorioAlteracaoEmBDR(exigirPool()),
      new ValidadorAlteracao(),
      relogio,
    ).desfazer(usuario, { id: String(alteracaoId) });
  }

  async function categoria(nome: string, dono = usuario): Promise<number> {
    const { rows } = await exigirPool().query<{ id: string }>(
      "select id from categoria where usuario_id = $1 and nome = $2",
      [dono, nome],
    );
    return Number(rows[0]?.id);
  }

  async function criarSubcategoria(nome: string): Promise<number> {
    const { rows } = await exigirPool().query<{ id: string }>(
      "insert into categoria (usuario_id, nome, pai_id) values ($1, $2, $3) returning id",
      [usuario, nome, await categoria("Carreira")],
    );
    return Number(rows[0]?.id);
  }

  async function arquivar(categoriaId: number): Promise<void> {
    await exigirPool().query("update categoria set arquivada_em = $2 where id = $1", [
      categoriaId,
      agoraDoPreparo,
    ]);
  }

  async function criarItem(
    titulo: string,
    extra: { descricao?: string; peso?: number; categoriaId?: number } = {},
    dono = usuario,
  ): Promise<ItemBacklogDto> {
    return criarGestor(agoraDoPreparo).criar(dono, {
      titulo,
      categoriaId: extra.categoriaId ?? (await categoria("Saúde", dono)),
      ...(extra.descricao === undefined ? {} : { descricao: extra.descricao }),
      ...(extra.peso === undefined ? {} : { peso: extra.peso }),
    });
  }

  /** Uma avulsa ligada ao item, por SQL, para montar o historico. */
  async function ligarTarefa(
    itemId: number,
    data: string,
    estado: EstadoTarefa = "pendente",
    hora: string | null = null,
  ): Promise<number> {
    const { rows } = await exigirPool().query<{ id: string }>(
      `insert into tarefa
         (usuario_id, titulo, data, hora, hora_fim, peso, categoria_id, item_backlog_id,
          concluida_em, nao_feita_em)
       values ($1, 'Tentativa', $2, $3, $4, 4, $5, $6, $7, $8)
       returning id`,
      [
        usuario,
        data,
        hora,
        hora === null ? null : "23:59",
        await categoria("Saúde"),
        itemId,
        estado === "concluida" ? agoraDoPreparo : null,
        estado === "naoFeita" ? agoraDoPreparo : null,
      ],
    );
    return Number(rows[0]?.id);
  }

  async function marcarConcluido(itemId: number): Promise<void> {
    await exigirPool().query(
      "update item_backlog set situacao = 'concluido', concluido_em = $2 where id = $1",
      [itemId, agoraDoPreparo],
    );
  }

  async function tarefasDoItem(itemId: number): Promise<LinhaTarefa[]> {
    const { rows } = await exigirPool().query<LinhaTarefa>(
      `select id, titulo, descricao, data, to_char(hora, 'HH24:MI') as hora, peso,
              categoria_id, concluida_em, nao_feita_em
       from tarefa where item_backlog_id = $1 order by id`,
      [itemId],
    );
    return rows;
  }

  async function quantasAlteracoes(): Promise<number> {
    const { rows } = await exigirPool().query<{ total: string }>(
      "select count(*) as total from alteracao where usuario_id = $1",
      [usuario],
    );
    return Number(rows[0]?.total);
  }

  async function situacaoDe(itemId: number): Promise<ItemBacklogDto | null> {
    return criarGestor().buscarPorId(usuario, itemId);
  }

  describe("agendar", () => {
    it("cria a tarefa avulsa ligada com o titulo, a descricao, o peso e a categoria do item, e o item fica no quadro", async () => {
      const concursos = await categoria("Concursos");
      const item = await criarItem("Ler o edital", {
        descricao: "Capitulo 3",
        peso: 7,
        categoriaId: concursos,
      });

      const resultado = await criarGestor().agendar(
        usuario,
        { id: String(item.id) },
        { data: "2026-10-23", hora: "14:00", horaFim: "15:30" },
      );

      expect(resultado).toBeInstanceOf(ResultadoTarefa);
      expect(resultado.alteracaoId).toEqual(expect.any(Number));
      expect(resultado.tarefa).toEqual(
        expect.objectContaining({
          titulo: "Ler o edital",
          descricao: "Capitulo 3",
          data: "2026-10-23",
          hora: "14:00",
          horaFim: "15:30",
          peso: 7,
          categoriaId: concursos,
          concluida: false,
          naoFeita: false,
          repeticao: null,
          itemBacklogId: item.id,
          origemBacklog: { id: item.id, criadoEm: agoraDoPreparo },
        }),
      );
      expect(await situacaoDe(item.id)).toEqual(
        expect.objectContaining({
          situacao: "quadro",
          tarefaAgendada: {
            id: resultado.tarefa.id,
            data: "2026-10-23",
            hora: "14:00",
            horaFim: "15:30",
          },
        }),
      );
    });

    it("o peso e a categoria do corpo valem no lugar dos do item; sem hora, a tarefa e de dia inteiro", async () => {
      const sono = await categoria("Sono");
      const item = await criarItem("Dormir cedo", { peso: 8 });

      const { tarefa } = await criarGestor().agendar(
        usuario,
        { id: String(item.id) },
        { data: "2026-10-24", peso: 3, categoriaId: sono },
      );

      expect(tarefa).toEqual(
        expect.objectContaining({ hora: null, horaFim: null, peso: 3, categoriaId: sono }),
      );
      expect((await situacaoDe(item.id))?.peso).toBe(8);
    });

    it("recusa com 409 o item que ja tem uma tarefa ligada pendente, inclusive atrasada", async () => {
      const item = await criarItem("Ja agendado");
      await ligarTarefa(item.id, "2026-10-19");

      const promessa = criarGestor().agendar(usuario, { id: String(item.id) }, { data: "2026-10-25" });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(jaAgendado);
      expect(await tarefasDoItem(item.id)).toHaveLength(1);
    });

    it("recusa com 409 o item concluido e o descartado", async () => {
      const concluido = await criarItem("Concluido antes");
      await marcarConcluido(concluido.id);
      const descartado = await criarItem("Descartado antes");
      await criarGestor().descartar(usuario, { id: String(descartado.id) });

      for (const item of [concluido, descartado]) {
        const promessa = criarGestor().agendar(usuario, { id: String(item.id) }, { data: "2026-10-25" });

        await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
        await expect(promessa).rejects.toThrow(soDoQuadroAgenda);
        expect(await tarefasDoItem(item.id)).toEqual([]);
      }
    });

    it("recusa com 409 a categoria arquivada, a do item e a do corpo", async () => {
      const arquivada = await criarSubcategoria("Arquivada do agendar");
      const naArquivada = await criarItem("Item na arquivada", { categoriaId: arquivada });
      await arquivar(arquivada);
      const naSaude = await criarItem("Item que pede a arquivada");

      const doItem = () =>
        criarGestor().agendar(usuario, { id: String(naArquivada.id) }, { data: "2026-10-25" });
      const doCorpo = () =>
        criarGestor().agendar(
          usuario,
          { id: String(naSaude.id) },
          { data: "2026-10-25", categoriaId: arquivada },
        );

      for (const agendar of [doItem, doCorpo]) {
        const promessa = agendar();
        await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
        await expect(promessa).rejects.toThrow('A categoria "Arquivada do agendar" está arquivada.');
      }
      expect(await tarefasDoItem(naArquivada.id)).toEqual([]);
      expect(await tarefasDoItem(naSaude.id)).toEqual([]);
    });

    it("recusa com 404 o item de outro usuario e a categoria de outro usuario", async () => {
      const doOutro = await criarItem("Do outro", {}, outroUsuario);
      const meu = await criarItem("Meu, com a categoria do outro");

      const saudeDoOutro = await categoria("Saúde", outroUsuario);

      const itemAlheio = criarGestor().agendar(usuario, { id: String(doOutro.id) }, { data: "2026-10-25" });
      await expect(itemAlheio).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(itemAlheio).rejects.toThrow(itemNaoEncontrado);
      const categoriaAlheia = criarGestor().agendar(
        usuario,
        { id: String(meu.id) },
        { data: "2026-10-25", categoriaId: saudeDoOutro },
      );
      await expect(categoriaAlheia).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(categoriaAlheia).rejects.toThrow("Categoria nao encontrada");
      expect(await tarefasDoItem(doOutro.id)).toEqual([]);
      expect(await tarefasDoItem(meu.id)).toEqual([]);
    });

    it("a de dia inteiro leva a duracaoMinutos do corpo, e sem ela a duracao e nula", async () => {
      const comDuracao = await criarItem("Estudar 2 h");
      const semDuracao = await criarItem("Estudar quando der");

      const resultado = await criarGestor().agendar(
        usuario,
        { id: String(comDuracao.id) },
        { data: "2026-10-26", duracaoMinutos: 120 },
      );
      const { tarefa } = await criarGestor().agendar(
        usuario,
        { id: String(semDuracao.id) },
        { data: "2026-10-26" },
      );

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ hora: null, horaFim: null, duracaoMinutos: 120, itemBacklogId: comDuracao.id }),
      );
      expect(tarefa).toEqual(expect.objectContaining({ hora: null, duracaoMinutos: null }));
      const { rows } = await exigirPool().query<{ duracao_minutos: number | null }>(
        "select duracao_minutos from tarefa where id = $1",
        [resultado.tarefa.id],
      );
      expect(rows).toEqual([{ duracao_minutos: 120 }]);
    });

    it("recusa com 422 a duracao com hora e fora de 1 a 1439, sem criar nada", async () => {
      const item = await criarItem("Duracao invalida");
      const antes = await quantasAlteracoes();

      const casos: [unknown, string][] = [
        [{ data: "2026-10-25", hora: "10:00", duracaoMinutos: 60 }, "duracaoMinutos: duracaoMinutos so existe sem hora"],
        [{ data: "2026-10-25", duracaoMinutos: 0 }, "duracaoMinutos: duracaoMinutos deve ser maior que zero"],
        [{ data: "2026-10-25", duracaoMinutos: 1440 }, "duracaoMinutos: duracaoMinutos deve ser no maximo 1439"],
      ];
      for (const [corpo, mensagem] of casos) {
        const promessa = criarGestor().agendar(usuario, { id: String(item.id) }, corpo);

        await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
        await expect(promessa).rejects.toThrow(mensagem);
      }
      expect(await tarefasDoItem(item.id)).toEqual([]);
      expect(await quantasAlteracoes()).toBe(antes);
    });

    it("recusa com 422 a data, o horario e o peso como a criacao da tarefa", async () => {
      const item = await criarItem("Corpo invalido");
      const antes = await quantasAlteracoes();

      const casos: [unknown, string][] = [
        [{}, "data: data deve ser uma data no formato AAAA-MM-DD"],
        [{ data: "2026-02-30" }, "data: data deve ser uma data valida no formato AAAA-MM-DD"],
        [{ data: "2026-10-25", horaFim: "10:00" }, "horaFim: horaFim so existe com hora"],
        [{ data: "2026-10-25", hora: "10:00", horaFim: "10:00" }, "horaFim: horaFim deve ser diferente de hora"],
        [{ data: "2026-10-25", peso: 0 }, "peso: peso deve ser maior que zero"],
        [{ data: "2026-10-25", peso: 1.2345 }, "peso: peso deve ter no maximo 3 casas decimais"],
      ];
      for (const [corpo, mensagem] of casos) {
        const promessa = criarGestor().agendar(usuario, { id: String(item.id) }, corpo);

        await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
        await expect(promessa).rejects.toThrow(mensagem);
      }
      expect(await tarefasDoItem(item.id)).toEqual([]);
      expect(await quantasAlteracoes()).toBe(antes);
    });

    it("o desfazer apaga a tarefa criada, e o item continua no quadro", async () => {
      const item = await criarItem("Agendado e desfeito");
      const { alteracaoId } = await criarGestor().agendar(
        usuario,
        { id: String(item.id) },
        { data: "2026-10-26" },
      );

      await desfazer(alteracaoId);

      expect(await tarefasDoItem(item.id)).toEqual([]);
      expect(await situacaoDe(item.id)).toEqual(
        expect.objectContaining({ situacao: "quadro", tarefaAgendada: null }),
      );
    });

    it("depois do Nao fiz, o item se agenda de novo, e a tentativa fica no historico", async () => {
      const item = await criarItem("Tentado de novo");
      const anterior = await ligarTarefa(item.id, "2026-10-15", "naoFeita");

      const { tarefa } = await criarGestor().agendar(
        usuario,
        { id: String(item.id) },
        { data: "2026-10-27" },
      );

      expect((await tarefasDoItem(item.id)).map((linha) => Number(linha.id))).toEqual([
        anterior,
        tarefa.id,
      ]);
    });
  });

  describe("concluir", () => {
    it("sem tarefa pendente, cria a tarefa concluida hoje, sem hora, com os campos do item, e conclui o item", async () => {
      const carreira = await categoria("Carreira");
      const item = await criarItem("Feito sem agendar", {
        descricao: "Sem agenda",
        peso: 6,
        categoriaId: carreira,
      });

      const resultado = await criarGestor().concluir(usuario, { id: String(item.id) }, { hoje });

      expect(resultado.alteracaoId).toEqual(expect.any(Number));
      expect(await tarefasDoItem(item.id)).toEqual([
        {
          id: expect.any(String) as string,
          titulo: "Feito sem agendar",
          descricao: "Sem agenda",
          data: hoje,
          hora: null,
          peso: 6,
          categoria_id: String(carreira),
          concluida_em: new Date(agoraDaOperacao),
          nao_feita_em: null,
        },
      ]);
      expect(await situacaoDe(item.id)).toEqual(
        expect.objectContaining({
          situacao: "concluido",
          concluidoEm: agoraDaOperacao,
          tarefaAgendada: null,
        }),
      );
    });

    it("o alteracaoId desfaz: apaga a tarefa criada e devolve o item ao quadro, no lugar dele", async () => {
      const item = await criarItem("Concluido e desfeito");
      const { alteracaoId } = await criarGestor().concluir(usuario, { id: String(item.id) }, { hoje });

      await desfazer(alteracaoId);

      expect(await tarefasDoItem(item.id)).toEqual([]);
      expect(await situacaoDe(item.id)).toEqual(
        expect.objectContaining({
          situacao: "quadro",
          concluidoEm: null,
          ordem: item.ordem,
          atualizadoEm: item.atualizadoEm,
        }),
      );
    });

    it("com tarefa pendente, conclui essa tarefa no dia dela, sem criar outra, e o desfazer a devolve", async () => {
      const item = await criarItem("Agendado e concluido direto");
      const pendente = await ligarTarefa(item.id, "2026-10-25");

      const { alteracaoId } = await criarGestor().concluir(usuario, { id: String(item.id) }, { hoje });

      expect(await tarefasDoItem(item.id)).toEqual([
        expect.objectContaining({
          id: String(pendente),
          data: "2026-10-25",
          concluida_em: new Date(agoraDaOperacao),
        }),
      ]);
      expect((await situacaoDe(item.id))?.situacao).toBe("concluido");

      await desfazer(alteracaoId);

      expect(await tarefasDoItem(item.id)).toEqual([
        expect.objectContaining({ id: String(pendente), concluida_em: null }),
      ]);
      expect((await situacaoDe(item.id))?.situacao).toBe("quadro");
    });

    it("recusa com 409 o item concluido e o descartado", async () => {
      const concluido = await criarItem("Ja concluido");
      await marcarConcluido(concluido.id);
      const descartado = await criarItem("Ja descartado");
      await criarGestor().descartar(usuario, { id: String(descartado.id) });

      for (const item of [concluido, descartado]) {
        const promessa = criarGestor().concluir(usuario, { id: String(item.id) }, { hoje });

        await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
        await expect(promessa).rejects.toThrow(soDoQuadroConclui);
        expect(await tarefasDoItem(item.id)).toEqual([]);
      }
    });

    it("recusa com 409 a categoria arquivada do item, sem criar tarefa", async () => {
      const arquivada = await criarSubcategoria("Arquivada do concluir");
      const item = await criarItem("Concluir na arquivada", { categoriaId: arquivada });
      await arquivar(arquivada);

      const promessa = criarGestor().concluir(usuario, { id: String(item.id) }, { hoje });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow('A categoria "Arquivada do concluir" está arquivada.');
      expect(await tarefasDoItem(item.id)).toEqual([]);
      expect((await situacaoDe(item.id))?.situacao).toBe("quadro");
    });

    it("recusa com 422 sem hoje ou com hoje fora do formato, e com 404 o item de outro usuario", async () => {
      const item = await criarItem("Sem hoje");
      const doOutro = await criarItem("Do outro no concluir", {}, outroUsuario);

      const semHoje = criarGestor().concluir(usuario, { id: String(item.id) }, {});
      await expect(semHoje).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(semHoje).rejects.toThrow("hoje: hoje deve ser uma data no formato AAAA-MM-DD");
      await expect(
        criarGestor().concluir(usuario, { id: String(item.id) }, { hoje: "21/10/2026" }),
      ).rejects.toThrow("hoje: hoje deve ser uma data valida no formato AAAA-MM-DD");
      await expect(
        criarGestor().concluir(usuario, { id: String(doOutro.id) }, { hoje }),
      ).rejects.toBeInstanceOf(NaoEncontradoException);
      expect(await tarefasDoItem(item.id)).toEqual([]);
    });
  });

  describe("reagendarAtrasada", () => {
    it("marca Nao fiz na atrasada, que fica no dia dela, e cria a nova ligada, numa alteracao so", async () => {
      const item = await criarItem("Atrasado e reagendado", { peso: 9 });
      const atrasada = await ligarTarefa(item.id, "2026-10-19");
      const antes = await quantasAlteracoes();

      const resultado = await criarGestor().reagendarAtrasada(
        usuario,
        { id: String(item.id) },
        { hoje },
        { data: "2026-10-24", hora: "07:00", horaFim: "08:00" },
      );

      expect(resultado).toBeInstanceOf(ResultadoTarefa);
      expect(resultado.tarefa).toEqual(
        expect.objectContaining({
          titulo: "Atrasado e reagendado",
          data: "2026-10-24",
          hora: "07:00",
          peso: 9,
          naoFeita: false,
          itemBacklogId: item.id,
        }),
      );
      expect(await tarefasDoItem(item.id)).toEqual([
        expect.objectContaining({
          id: String(atrasada),
          data: "2026-10-19",
          nao_feita_em: new Date(agoraDaOperacao),
        }),
        expect.objectContaining({ id: String(resultado.tarefa.id), nao_feita_em: null }),
      ]);
      expect(await quantasAlteracoes()).toBe(antes + 1);
      expect(await situacaoDe(item.id)).toEqual(
        expect.objectContaining({
          situacao: "quadro",
          tarefaAgendada: expect.objectContaining({ id: resultado.tarefa.id }) as unknown,
          ultimaNaoFeita: { data: "2026-10-19" },
        }),
      );
    });

    it("a nova de dia inteiro leva a duracaoMinutos do corpo", async () => {
      const item = await criarItem("Atrasado com duracao");
      await ligarTarefa(item.id, "2026-10-19");

      const resultado = await criarGestor().reagendarAtrasada(
        usuario,
        { id: String(item.id) },
        { hoje },
        { data: "2026-10-27", duracaoMinutos: 90 },
      );

      expect(resultado.tarefa).toEqual(
        expect.objectContaining({ data: "2026-10-27", hora: null, duracaoMinutos: 90 }),
      );
    });

    it("o desfazer apaga a nova e devolve a atrasada a pendente", async () => {
      const item = await criarItem("Reagendado e desfeito");
      const atrasada = await ligarTarefa(item.id, "2026-10-18");
      const { alteracaoId } = await criarGestor().reagendarAtrasada(
        usuario,
        { id: String(item.id) },
        { hoje },
        { data: "2026-10-25" },
      );

      await desfazer(alteracaoId);

      expect(await tarefasDoItem(item.id)).toEqual([
        expect.objectContaining({ id: String(atrasada), nao_feita_em: null, concluida_em: null }),
      ]);
    });

    it("recusa com 409 o item sem pendente e o com a pendente de hoje em diante", async () => {
      const semPendente = await criarItem("Sem pendente");
      await ligarTarefa(semPendente.id, "2026-10-10", "naoFeita");
      const deHoje = await criarItem("Pendente de hoje");
      const pendenteDeHoje = await ligarTarefa(deHoje.id, hoje);

      for (const item of [semPendente, deHoje]) {
        const promessa = criarGestor().reagendarAtrasada(
          usuario,
          { id: String(item.id) },
          { hoje },
          { data: "2026-10-25" },
        );

        await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
        await expect(promessa).rejects.toThrow(semAtrasada);
      }
      expect(await tarefasDoItem(deHoje.id)).toEqual([
        expect.objectContaining({ id: String(pendenteDeHoje), nao_feita_em: null }),
      ]);
    });

    it("recusa o item fora do quadro com 409, e sem hoje ou com o corpo invalido com 422, sem marcar a atrasada", async () => {
      const descartado = await criarItem("Descartado com atrasada");
      await ligarTarefa(descartado.id, "2026-10-10", "naoFeita");
      await criarGestor().descartar(usuario, { id: String(descartado.id) });
      await ligarTarefa(descartado.id, "2026-10-11");
      const item = await criarItem("Atrasado com corpo invalido");
      const atrasada = await ligarTarefa(item.id, "2026-10-17");

      await expect(
        criarGestor().reagendarAtrasada(
          usuario,
          { id: String(descartado.id) },
          { hoje },
          { data: "2026-10-25" },
        ),
      ).rejects.toThrow(soDoQuadroAgenda);
      await expect(
        criarGestor().reagendarAtrasada(usuario, { id: String(item.id) }, {}, { data: "2026-10-25" }),
      ).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(
        criarGestor().reagendarAtrasada(usuario, { id: String(item.id) }, { hoje }, { hora: "10:00" }),
      ).rejects.toBeInstanceOf(EntradaInvalidaException);
      expect(await tarefasDoItem(item.id)).toEqual([
        expect.objectContaining({ id: String(atrasada), nao_feita_em: null }),
      ]);
    });
  });

  describe("detalhar", () => {
    it("traz a situacao, a tarefa agendada e o historico ordenado, com o estado de cada tentativa", async () => {
      const item = await criarItem("Com historico");
      const antiga = await ligarTarefa(item.id, "2026-10-10", "naoFeita");
      const semHora = await ligarTarefa(item.id, "2026-10-14", "naoFeita");
      const comHora = await ligarTarefa(item.id, "2026-10-14", "naoFeita", "08:00");
      const atrasada = await ligarTarefa(item.id, "2026-10-19");

      const detalhes = await criarGestor().detalhar(usuario, { id: String(item.id) }, { hoje });

      expect(detalhes).toBeInstanceOf(DetalhesItemBacklogDto);
      expect(detalhes).toEqual(
        expect.objectContaining({
          id: item.id,
          titulo: "Com historico",
          situacao: "quadro",
          criadoEm: agoraDoPreparo,
          situacaoAgendamento: "atrasado",
          tarefaAgendada: { id: atrasada, data: "2026-10-19", hora: null, horaFim: null },
          ultimaNaoFeita: { data: "2026-10-14" },
        }),
      );
      expect(detalhes.historico).toEqual([
        {
          id: atrasada,
          data: "2026-10-19",
          hora: null,
          horaFim: null,
          peso: 4,
          situacao: "atrasada",
          concluidaEm: null,
          naoFeitaEm: null,
        },
        {
          id: comHora,
          data: "2026-10-14",
          hora: "08:00",
          horaFim: "23:59",
          peso: 4,
          situacao: "nao_feita",
          concluidaEm: null,
          naoFeitaEm: agoraDoPreparo,
        },
        expect.objectContaining({ id: semHora, situacao: "nao_feita", hora: null }),
        expect.objectContaining({ id: antiga, situacao: "nao_feita" }),
      ]);
    });

    it("a agendada de hoje em diante e a concluida", async () => {
      const agendado = await criarItem("Agendado para hoje");
      const deHoje = await ligarTarefa(agendado.id, hoje);
      const concluido = await criarItem("Concluido pela tarefa");
      const feita = await ligarTarefa(concluido.id, "2026-10-13", "concluida");
      await marcarConcluido(concluido.id);

      const doAgendado = await criarGestor().detalhar(usuario, { id: String(agendado.id) }, { hoje });
      const doConcluido = await criarGestor().detalhar(usuario, { id: String(concluido.id) }, { hoje });

      expect(doAgendado.situacaoAgendamento).toBe("agendado");
      expect(doAgendado.historico).toEqual([
        expect.objectContaining({ id: deHoje, situacao: "agendada" }),
      ]);
      expect(doConcluido).toEqual(
        expect.objectContaining({
          situacao: "concluido",
          situacaoAgendamento: "sem_agenda",
          tarefaAgendada: null,
          ultimaNaoFeita: null,
        }),
      );
      expect(doConcluido.historico).toEqual([
        expect.objectContaining({ id: feita, situacao: "concluida", concluidaEm: agoraDoPreparo }),
      ]);
    });

    it("sem tarefa ligada: sem agenda, sem tarefa agendada e com o historico vazio; a excluida sai dele", async () => {
      const item = await criarItem("Sem historico");
      const excluida = await ligarTarefa(item.id, "2026-10-16", "naoFeita");
      await exigirPool().query("delete from tarefa where id = $1", [excluida]);

      const detalhes = await criarGestor().detalhar(usuario, { id: String(item.id) }, { hoje });

      expect(detalhes).toEqual(
        expect.objectContaining({
          situacaoAgendamento: "sem_agenda",
          tarefaAgendada: null,
          ultimaNaoFeita: null,
          historico: [],
        }),
      );
    });

    it("recusa com 404 o item de outro usuario e com 422 sem hoje", async () => {
      const doOutro = await criarItem("Do outro nos detalhes", {}, outroUsuario);
      const meu = await criarItem("Meu sem hoje");

      const alheio = criarGestor().detalhar(usuario, { id: String(doOutro.id) }, { hoje });
      await expect(alheio).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(alheio).rejects.toThrow(itemNaoEncontrado);
      const semHoje = criarGestor().detalhar(usuario, { id: String(meu.id) }, {});
      await expect(semHoje).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(semHoje).rejects.toThrow("hoje: hoje deve ser uma data no formato AAAA-MM-DD");
    });
  });

  describe("listar", () => {
    it("com hoje, cada item traz a situacao do agendamento, a tarefa agendada e a ultima Nao fiz", async () => {
      const carreira = await categoria("Carreira");
      const atrasado = await criarItem("No quadro atrasado", { categoriaId: carreira });
      const atrasada = await ligarTarefa(atrasado.id, "2026-10-20", "pendente", "21:00");
      await ligarTarefa(atrasado.id, "2026-10-18", "naoFeita");
      const semAgenda = await criarItem("No quadro sem agenda", { categoriaId: carreira });

      const colunas = await criarGestor().listar(usuario, { hoje });

      const itens = colunas.find((coluna) => coluna.id === carreira)?.itens ?? [];
      expect(itens).toContainEqual(
        expect.objectContaining({
          id: atrasado.id,
          situacaoAgendamento: "atrasado",
          tarefaAgendada: { id: atrasada, data: "2026-10-20", hora: "21:00", horaFim: "23:59" },
          ultimaNaoFeita: { data: "2026-10-18" },
        }),
      );
      expect(itens).toContainEqual(
        expect.objectContaining({
          id: semAgenda.id,
          situacaoAgendamento: "sem_agenda",
          tarefaAgendada: null,
          ultimaNaoFeita: null,
        }),
      );
    });

    it("sem hoje, a situacao do agendamento nao vem, e a tarefa agendada vem sempre", async () => {
      const far = await categoria("FAR");
      const item = await criarItem("Agendado sem hoje", { categoriaId: far });
      const pendente = await ligarTarefa(item.id, "2026-10-30");

      const colunas = await criarGestor().listar(usuario, {});

      const dto = colunas.find((coluna) => coluna.id === far)?.itens.find((i) => i.id === item.id);
      expect(dto).toBeInstanceOf(ItemBacklogDto);
      expect(dto).toEqual(
        expect.objectContaining({
          tarefaAgendada: { id: pendente, data: "2026-10-30", hora: null, horaFim: null },
          ultimaNaoFeita: null,
        }),
      );
      expect(JSON.parse(JSON.stringify(dto))).not.toHaveProperty("situacaoAgendamento");
    });

    it("recusa hoje fora do formato com 422", async () => {
      const promessa = criarGestor().listar(usuario, { hoje: "amanha" });

      await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(promessa).rejects.toThrow(
        "hoje: hoje deve ser uma data valida no formato AAAA-MM-DD",
      );
    });
  });

  describe("editar", () => {
    it("devolve o item com a tarefa agendada e a ultima Nao fiz, e sem a situacao do agendamento", async () => {
      const item = await criarItem("Editado com agenda");
      const pendente = await ligarTarefa(item.id, "2026-10-28");
      await ligarTarefa(item.id, "2026-10-11", "naoFeita");

      const editado = await criarGestor().editar(usuario, { id: String(item.id) }, { peso: 2 });

      expect(editado).toEqual(
        expect.objectContaining({
          peso: 2,
          tarefaAgendada: { id: pendente, data: "2026-10-28", hora: null, horaFim: null },
          ultimaNaoFeita: { data: "2026-10-11" },
        }),
      );
      expect(JSON.parse(JSON.stringify(editado))).not.toHaveProperty("situacaoAgendamento");
    });
  });
});
