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
import { ItemBacklogDto } from "../../../src/modulos/backlog/ItemBacklogDto.js";
import { RepositorioItemBacklogEmBDR } from "../../../src/modulos/backlog/RepositorioItemBacklogEmBDR.js";
import { ValidadorBacklog } from "../../../src/modulos/backlog/ValidadorBacklog.js";
import { RepositorioCategoriaEmBDR } from "../../../src/modulos/categoria/RepositorioCategoriaEmBDR.js";
import { type Relogio } from "../../../src/modulos/relogio/Relogio.js";
import { RepositorioTarefaEmBDR } from "../../../src/modulos/tarefa/RepositorioTarefaEmBDR.js";
import { ValidadorTarefa } from "../../../src/modulos/tarefa/ValidadorTarefa.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

const usuario1 = 1;
const usuario2 = 2;
// O usuario 3 so e usado pelos testes da correcao da fase 46 (situacao,
// subcategoria e ordem), para nao mexer nas listas do usuario 1.
const usuario3 = 3;
const agoraFixadoIso = "2026-10-29T15:00:00.000Z";

const MENSAGEM_SO_DO_QUADRO_DESCARTA = "So um item do quadro pode ser descartado";
const MENSAGEM_SO_DESCARTADO_RESTAURA = "So um item descartado pode ser restaurado";
const MENSAGEM_SO_DO_QUADRO_REORDENA = "So itens do quadro podem ser reordenados";

type EstadoTarefa = "pendente" | "concluida" | "naoFeita";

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

  function criarGestor(agoraIso = agoraFixadoIso): GestorBacklog {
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

  function criarGestorAlteracao(agoraIso = agoraFixadoIso): GestorAlteracao {
    const p = exigirPool();
    const relogio: Relogio = { agora: () => new Date(agoraIso) };

    return new GestorAlteracao(
      new RepositorioAlteracaoEmBDR(p),
      new ValidadorAlteracao(),
      relogio,
    );
  }

  async function obterCategoriaId(usuarioId: number, nome: string): Promise<number> {
    const { rows } = await exigirPool().query<{ id: string }>(
      "select id from categoria where usuario_id = $1 and nome = $2",
      [usuarioId, nome],
    );
    return Number(rows[0]?.id);
  }

  /** A situacao "concluido" ainda nao tem rota (fase 47): entra por SQL. */
  async function marcarConcluido(id: number): Promise<void> {
    await exigirPool().query(
      "update item_backlog set situacao = 'concluido', concluido_em = $2 where id = $1",
      [id, agoraFixadoIso],
    );
  }

  async function criarSubcategoria(
    usuarioId: number,
    nome: string,
    paiId: number,
  ): Promise<number> {
    const { rows } = await exigirPool().query<{ id: string }>(
      "insert into categoria (usuario_id, nome, pai_id) values ($1, $2, $3) returning id",
      [usuarioId, nome, paiId],
    );
    return Number(rows[0]?.id);
  }

  async function arquivarCategoria(id: number): Promise<void> {
    await exigirPool().query(
      "update categoria set arquivada_em = $2 where id = $1",
      [id, agoraFixadoIso],
    );
  }

  /** Uma tarefa avulsa ligada ao item, por SQL: o agendamento e da fase 47. */
  async function ligarTarefa(
    usuarioId: number,
    itemId: number,
    categoriaId: number,
    data: string,
    estado: EstadoTarefa = "pendente",
  ): Promise<number> {
    const { rows } = await exigirPool().query<{ id: string }>(
      `insert into tarefa
         (usuario_id, titulo, data, item_backlog_id, categoria_id, concluida_em, nao_feita_em)
       values ($1, 'Tarefa do item', $2, $3, $4, $5, $6)
       returning id`,
      [
        usuarioId,
        data,
        itemId,
        categoriaId,
        estado === "concluida" ? agoraFixadoIso : null,
        estado === "naoFeita" ? agoraFixadoIso : null,
      ],
    );
    return Number(rows[0]?.id);
  }

  /** O `item_backlog_id` de cada tarefa que ainda existe. */
  async function ligacoes(tarefas: number[]): Promise<Record<number, number | null>> {
    const { rows } = await exigirPool().query<{
      id: string;
      item_backlog_id: string | null;
    }>("select id, item_backlog_id from tarefa where id = any($1::bigint[])", [tarefas]);

    return Object.fromEntries(
      rows.map((linha) => [
        Number(linha.id),
        linha.item_backlog_id === null ? null : Number(linha.item_backlog_id),
      ]),
    );
  }

  describe("criar", () => {
    it("cria item com campos padrao (peso 5, situacao quadro, carimbo criado_em)", async () => {
      const saudeId = await obterCategoriaId(usuario1, "Saúde");
      const gestor = criarGestor();

      const item = await gestor.criar(usuario1, {
        titulo: "Comprar remédios",
        categoriaId: saudeId,
      });

      expect(item).toBeInstanceOf(ItemBacklogDto);
      expect(item).toEqual(
        expect.objectContaining({
          id: expect.any(Number) as number,
          titulo: "Comprar remédios",
          descricao: "",
          peso: 5,
          categoriaId: saudeId,
          subcategoria: null,
          ordem: 0,
          situacao: "quadro",
          descartadoEm: null,
          concluidoEm: null,
          criadoEm: agoraFixadoIso,
          atualizadoEm: agoraFixadoIso,
        }),
      );
    });

    it("cria segundo item na mesma categoria com ordem incremental", async () => {
      const saudeId = await obterCategoriaId(usuario1, "Saúde");
      const gestor = criarGestor();

      const segundo = await gestor.criar(usuario1, {
        titulo: "Agendar dentista",
        categoriaId: saudeId,
        peso: 8,
        descricao: "Limpeza semestral",
      });

      expect(segundo.ordem).toBe(1);
      expect(segundo.peso).toBe(8);
      expect(segundo.descricao).toBe("Limpeza semestral");
    });

    it("cria item em subcategoria vinculando a subcategoria no DTO e mantendo ordem na coluna pai", async () => {
      const sonoId = await obterCategoriaId(usuario1, "Sono");
      const gestor = criarGestor();

      const itemSono = await gestor.criar(usuario1, {
        titulo: "Comprar travesseiro novo",
        categoriaId: sonoId,
      });

      expect(itemSono.categoriaId).toBe(sonoId);
      expect(itemSono.subcategoria).toEqual({ id: sonoId, nome: "Sono" });
      // Sono pertence a Saúde, que já tem itens com ordem 0 e 1, então entra com ordem 2
      expect(itemSono.ordem).toBe(2);
    });

    it("recusa categoria inexistente com 404", async () => {
      const gestor = criarGestor();
      const promessa = gestor.criar(usuario1, {
        titulo: "Item invalido",
        categoriaId: 99999,
      });

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow("Categoria nao encontrada");
    });

    it("recusa categoria de outro usuario com 404", async () => {
      const saudeUsuario2 = await obterCategoriaId(usuario2, "Saúde");
      const gestor = criarGestor();
      const promessa = gestor.criar(usuario1, {
        titulo: "Item de outro",
        categoriaId: saudeUsuario2,
      });

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow("Categoria nao encontrada");
    });

    it("recusa categoria arquivada com 409", async () => {
      const p = exigirPool();
      const { rows } = await p.query<{ id: string }>(
        `insert into categoria (usuario_id, nome, cor, arquivada_em)
         values ($1, 'Arquivada Teste', 'cinza', now())
         returning id`,
        [usuario1],
      );
      const arquivadaId = Number(rows[0]?.id);

      const gestor = criarGestor();
      const promessa = gestor.criar(usuario1, {
        titulo: "Item em arquivada",
        categoriaId: arquivadaId,
      });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow('A categoria "Arquivada Teste" está arquivada.');
    });

    it("recusa titulo vazio com 422", async () => {
      const saudeId = await obterCategoriaId(usuario1, "Saúde");
      const gestor = criarGestor();
      const promessa = gestor.criar(usuario1, {
        titulo: "   ",
        categoriaId: saudeId,
      });

      await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(promessa).rejects.toThrow("titulo: titulo nao pode ser vazio");
    });

    it("recusa peso menor ou igual a zero ou com mais de 3 casas decimais com 422", async () => {
      const saudeId = await obterCategoriaId(usuario1, "Saúde");
      const gestor = criarGestor();
      const promessaZero = gestor.criar(usuario1, {
        titulo: "Peso invalido",
        categoriaId: saudeId,
        peso: 0,
      });

      await expect(promessaZero).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(promessaZero).rejects.toThrow("peso: peso deve ser maior que zero");

      const promessaCasas = gestor.criar(usuario1, {
        titulo: "Peso com muitas casas",
        categoriaId: saudeId,
        peso: 1.2345,
      });

      await expect(promessaCasas).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(promessaCasas).rejects.toThrow(
        "peso: peso deve ter no maximo 3 casas decimais",
      );
    });

    it("aceita peso decimal e peso acima de 10 sem limite superior", async () => {
      const carreiraId = await obterCategoriaId(usuario1, "Carreira");
      const gestor = criarGestor();
      const decimal = await gestor.criar(usuario1, {
        titulo: "Item decimal",
        categoriaId: carreiraId,
        peso: 0.1,
      });
      const alto = await gestor.criar(usuario1, {
        titulo: "Item alto",
        categoriaId: carreiraId,
        peso: 100.2,
      });

      expect(decimal.peso).toBe(0.1);
      expect(alto.peso).toBe(100.2);

      const colunas = await gestor.listar(usuario1, {});
      const carreira = colunas.find((c) => c.nome === "Carreira");
      expect(carreira?.somaPesos).toBe(100.3);

      // Limpa para nao interferir nos testes seguintes de `listar`
      await gestor.excluir(usuario1, { id: String(decimal.id) });
      await gestor.excluir(usuario1, { id: String(alto.id) });
    });
  });

  describe("listar", () => {
    it("devolve categorias ativas ordenadas por nome pt-BR com totalItens e somaPesos", async () => {
      const gestor = criarGestor();
      const colunas = await gestor.listar(usuario1, {});

      // O usuário 1 tem Saúde, FAR, Carreira como ativas raízes
      // Em pt-BR: Carreira (azul), FAR (rosa), Saúde (verde)
      expect(colunas.map((c) => c.nome)).toEqual(["Carreira", "FAR", "Saúde"]);

      const colunaSaude = colunas.find((c) => c.nome === "Saúde")!;
      expect(colunaSaude.cor).toBe("verde");
      expect(colunaSaude.totalItens).toBe(3); // 3 criados no describe anterior
      expect(colunaSaude.somaPesos).toBe(5 + 8 + 5); // 18
      expect(colunaSaude.itens).toHaveLength(3);
      expect(colunaSaude.itens[0]?.ordem).toBe(0);
      expect(colunaSaude.itens[1]?.ordem).toBe(1);
      expect(colunaSaude.itens[2]?.ordem).toBe(2);
      expect(colunaSaude.concluidosCount).toBe(0);
      expect(colunaSaude.descartadosCount).toBe(0);
    });

    it("traz concluidos e descartados quando solicitados por query param", async () => {
      const p = exigirPool();
      const saudeId = await obterCategoriaId(usuario1, "Saúde");
      // Insere um concluído e um descartado diretamente
      await p.query(
        `insert into item_backlog (usuario_id, titulo, peso, categoria_id, ordem, situacao, concluido_em)
         values ($1, 'Item Feito', 3, $2, 10, 'concluido', now())`,
        [usuario1, saudeId],
      );
      await p.query(
        `insert into item_backlog (usuario_id, titulo, peso, categoria_id, ordem, situacao, descartado_em)
         values ($1, 'Item Desistido', 2, $2, 11, 'descartado', now())`,
        [usuario1, saudeId],
      );

      const gestor = criarGestor();
      const colunas = await gestor.listar(usuario1, {
        incluirConcluidos: true,
        incluirDescartados: true,
      });

      const saude = colunas.find((c) => c.nome === "Saúde")!;
      expect(saude.totalItens).toBe(3);
      expect(saude.concluidosCount).toBe(1);
      expect(saude.descartadosCount).toBe(1);
      expect(saude.concluidos).toHaveLength(1);
      expect(saude.concluidos![0]?.titulo).toBe("Item Feito");
      expect(saude.descartados).toHaveLength(1);
      expect(saude.descartados![0]?.titulo).toBe("Item Desistido");
    });

    it("ordena concluidos e descartados por data decrescente", async () => {
      const p = exigirPool();
      const farId = await obterCategoriaId(usuario1, "FAR");
      await p.query(
        `insert into item_backlog (usuario_id, titulo, peso, categoria_id, ordem, situacao, concluido_em)
         values ($1, 'Mais Antigo Concluido', 1, $2, 0, 'concluido', '2026-01-01T10:00:00Z'),
                ($1, 'Mais Recente Concluido', 1, $2, 0, 'concluido', '2026-06-01T10:00:00Z')`,
        [usuario1, farId],
      );
      await p.query(
        `insert into item_backlog (usuario_id, titulo, peso, categoria_id, ordem, situacao, descartado_em)
         values ($1, 'Mais Antigo Descartado', 1, $2, 0, 'descartado', '2026-01-01T10:00:00Z'),
                ($1, 'Mais Recente Descartado', 1, $2, 0, 'descartado', '2026-06-01T10:00:00Z')`,
        [usuario1, farId],
      );

      const gestor = criarGestor();
      const colunas = await gestor.listar(usuario1, {
        incluirConcluidos: true,
        incluirDescartados: true,
      });

      const far = colunas.find((c) => c.nome === "FAR")!;
      expect(far.concluidos?.map((i) => i.titulo)).toEqual([
        "Mais Recente Concluido",
        "Mais Antigo Concluido",
      ]);
      expect(far.descartados?.map((i) => i.titulo)).toEqual([
        "Mais Recente Descartado",
        "Mais Antigo Descartado",
      ]);
    });

    it("trata strings 'false' como falso e nao inclui concluidos nem descartados", async () => {
      const gestor = criarGestor();
      const colunas = await gestor.listar(usuario1, {
        incluirConcluidos: "false",
        incluirDescartados: "false",
      });

      for (const col of colunas) {
        expect(col.concluidos).toBeUndefined();
        expect(col.descartados).toBeUndefined();
      }
    });
  });

  describe("editar", () => {
    it("atualiza campos editaveis (titulo, descricao, peso, categoriaId)", async () => {
      const gestor = criarGestor();
      const saudeId = await obterCategoriaId(usuario1, "Saúde");
      const farId = await obterCategoriaId(usuario1, "FAR");

      const criado = await gestor.criar(usuario1, {
        titulo: "Item original",
        categoriaId: saudeId,
        peso: 4,
      });

      const editado = await gestor.editar(usuario1, { id: String(criado.id) }, {
        titulo: "Item modificado",
        descricao: "Nova descricao",
        peso: 9,
        categoriaId: farId,
      });

      expect(editado.id).toBe(criado.id);
      expect(editado.titulo).toBe("Item modificado");
      expect(editado.descricao).toBe("Nova descricao");
      expect(editado.peso).toBe(9);
      expect(editado.categoriaId).toBe(farId);
    });

    it("recusa atualizar item inexistente com 404", async () => {
      const gestor = criarGestor();
      const promessa = gestor.editar(usuario1, { id: "999999" }, { titulo: "Novo" });

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow("Item do backlog nao encontrado");
    });

    it("recusa atualizar item de outro usuario com 404", async () => {
      const gestor = criarGestor();
      const saudeUsuario2 = await obterCategoriaId(usuario2, "Saúde");
      const itemU2 = await gestor.criar(usuario2, {
        titulo: "Item do u2",
        categoriaId: saudeUsuario2,
      });

      const promessa = gestor.editar(usuario1, { id: String(itemU2.id) }, { titulo: "Invasao" });

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow("Item do backlog nao encontrado");
    });

    it("trocar a categoria raiz leva o item para o fim da lista nova", async () => {
      const gestor = criarGestor();
      const carreira = await obterCategoriaId(usuario3, "Carreira");
      const faculdade = await obterCategoriaId(usuario3, "Faculdade");
      const saude = await obterCategoriaId(usuario3, "Saúde");
      const primeiro = await gestor.criar(usuario3, { titulo: "Ja em Carreira", categoriaId: carreira });
      const segundo = await gestor.criar(usuario3, { titulo: "Ja em Faculdade", categoriaId: faculdade });
      const movido = await gestor.criar(usuario3, { titulo: "Vem de Saude", categoriaId: saude });
      expect([primeiro.ordem, segundo.ordem, movido.ordem]).toEqual([0, 1, 0]);

      const editado = await gestor.editar(
        usuario3,
        { id: String(movido.id) },
        { categoriaId: faculdade },
      );

      expect(editado).toEqual(
        expect.objectContaining({
          categoriaId: faculdade,
          subcategoria: { id: faculdade, nome: "Faculdade" },
          ordem: 2,
        }),
      );
      const coluna = (await gestor.listar(usuario3, {})).find((c) => c.id === carreira);
      expect(coluna?.itens.map((i) => i.id)).toEqual([primeiro.id, segundo.id, movido.id]);
    });

    it("trocar so a subcategoria dentro da mesma raiz mantem a ordem", async () => {
      const gestor = criarGestor();
      const carreira = await obterCategoriaId(usuario3, "Carreira");
      const faculdade = await obterCategoriaId(usuario3, "Faculdade");
      const concursos = await obterCategoriaId(usuario3, "Concursos");
      const item = await gestor.criar(usuario3, { titulo: "Troca de subcategoria", categoriaId: faculdade });
      const depois = await gestor.criar(usuario3, { titulo: "Depois da troca", categoriaId: carreira });

      const editado = await gestor.editar(
        usuario3,
        { id: String(item.id) },
        { categoriaId: concursos },
      );

      expect(editado).toEqual(
        expect.objectContaining({
          categoriaId: concursos,
          subcategoria: { id: concursos, nome: "Concursos" },
          ordem: item.ordem,
        }),
      );
      const ids = (await gestor.listar(usuario3, {}))
        .find((c) => c.id === carreira)
        ?.itens.map((i) => i.id) ?? [];
      expect(ids.indexOf(item.id)).toBeLessThan(ids.indexOf(depois.id));
    });

    it("aceita a subcategoria arquivada quando ela ja e a do item", async () => {
      const gestor = criarGestor();
      const carreira = await obterCategoriaId(usuario3, "Carreira");
      const arquivada = await criarSubcategoria(usuario3, "Arquivada do editar", carreira);
      const item = await gestor.criar(usuario3, { titulo: "Na subcategoria que arquiva", categoriaId: arquivada });
      await arquivarCategoria(arquivada);

      const editado = await gestor.editar(
        usuario3,
        { id: String(item.id) },
        { titulo: "Titulo novo", categoriaId: arquivada },
      );

      expect(editado).toEqual(
        expect.objectContaining({
          titulo: "Titulo novo",
          categoriaId: arquivada,
          subcategoria: { id: arquivada, nome: "Arquivada do editar" },
          ordem: item.ordem,
        }),
      );
    });

    it("recusa trocar para uma categoria arquivada que nao e a do item com 409", async () => {
      const gestor = criarGestor();
      const carreira = await obterCategoriaId(usuario3, "Carreira");
      const saude = await obterCategoriaId(usuario3, "Saúde");
      const arquivada = await criarSubcategoria(usuario3, "Arquivada alheia do editar", carreira);
      await arquivarCategoria(arquivada);
      const item = await gestor.criar(usuario3, { titulo: "Quer ir para a arquivada", categoriaId: saude });

      const promessa = gestor.editar(
        usuario3,
        { id: String(item.id) },
        { categoriaId: arquivada },
      );

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        'A categoria "Arquivada alheia do editar" está arquivada.',
      );
      expect(await gestor.buscarPorId(usuario3, item.id)).toEqual(
        expect.objectContaining({ categoriaId: saude }),
      );
    });
  });

  describe("reordenar", () => {
    it("reordena multiplos itens na mesma lista e entre listas em transacao", async () => {
      const gestor = criarGestor();
      const carreiraId = await obterCategoriaId(usuario1, "Carreira");
      const farId = await obterCategoriaId(usuario1, "FAR");

      const item1 = await gestor.criar(usuario1, { titulo: "Item A", categoriaId: carreiraId });
      const item2 = await gestor.criar(usuario1, { titulo: "Item B", categoriaId: carreiraId });
      const item3 = await gestor.criar(usuario1, { titulo: "Item C", categoriaId: farId });

      await gestor.reordenar(usuario1, {
        itens: [
          { id: item1.id, categoriaId: farId, ordem: 0 },
          { id: item3.id, categoriaId: farId, ordem: 1 },
          { id: item2.id, categoriaId: carreiraId, ordem: 0 },
        ],
      });

      const colunas = await gestor.listar(usuario1, {});
      const carreira = colunas.find((c) => c.nome === "Carreira")!;
      const far = colunas.find((c) => c.nome === "FAR")!;

      expect(carreira.itens.map((i) => ({ id: i.id, ordem: i.ordem }))).toEqual([
        { id: item2.id, ordem: 0 },
      ]);
      expect(
        far.itens
          .filter((i) => i.id === item1.id || i.id === item3.id)
          .map((i) => ({ id: i.id, ordem: i.ordem })),
      ).toEqual([
        { id: item1.id, ordem: 0 },
        { id: item3.id, ordem: 1 },
      ]);
    });

    it("o categoriaId da raiz da categoria do item mantem a subcategoria; o de outra lista leva o item para ela", async () => {
      const gestor = criarGestor();
      const carreira = await obterCategoriaId(usuario3, "Carreira");
      const faculdade = await obterCategoriaId(usuario3, "Faculdade");
      const saude = await obterCategoriaId(usuario3, "Saúde");
      const fica = await gestor.criar(usuario3, { titulo: "Fica na Faculdade", categoriaId: faculdade });
      const sai = await gestor.criar(usuario3, { titulo: "Sai da Faculdade", categoriaId: faculdade });

      await gestor.reordenar(usuario3, {
        itens: [
          { id: fica.id, categoriaId: carreira, ordem: 0 },
          { id: sai.id, categoriaId: saude, ordem: 0 },
        ],
      });

      expect(await gestor.buscarPorId(usuario3, fica.id)).toEqual(
        expect.objectContaining({
          categoriaId: faculdade,
          subcategoria: { id: faculdade, nome: "Faculdade" },
          ordem: 0,
        }),
      );
      expect(await gestor.buscarPorId(usuario3, sai.id)).toEqual(
        expect.objectContaining({ categoriaId: saude, subcategoria: null, ordem: 0 }),
      );
    });

    it("aceita a subcategoria arquivada do item, pela raiz dela ou por ela mesma", async () => {
      const gestor = criarGestor();
      const carreira = await obterCategoriaId(usuario3, "Carreira");
      const arquivada = await criarSubcategoria(usuario3, "Arquivada do reordenar", carreira);
      const item = await gestor.criar(usuario3, { titulo: "Na arquivada do reordenar", categoriaId: arquivada });
      await arquivarCategoria(arquivada);

      await gestor.reordenar(usuario3, {
        itens: [{ id: item.id, categoriaId: carreira, ordem: 7 }],
      });
      await gestor.reordenar(usuario3, {
        itens: [{ id: item.id, categoriaId: arquivada, ordem: 8 }],
      });

      expect(await gestor.buscarPorId(usuario3, item.id)).toEqual(
        expect.objectContaining({
          categoriaId: arquivada,
          subcategoria: { id: arquivada, nome: "Arquivada do reordenar" },
          ordem: 8,
        }),
      );
    });

    it("recusa com 409 o item que nao esta no quadro, sem mexer nos outros", async () => {
      const gestor = criarGestor();
      const saude = await obterCategoriaId(usuario3, "Saúde");
      const noQuadro = await gestor.criar(usuario3, { titulo: "No quadro, junto", categoriaId: saude });
      const descartado = await gestor.criar(usuario3, { titulo: "Descartado nao reordena", categoriaId: saude });
      await gestor.descartar(usuario3, { id: String(descartado.id) });
      const concluido = await gestor.criar(usuario3, { titulo: "Concluido nao reordena", categoriaId: saude });
      await marcarConcluido(concluido.id);

      for (const fora of [descartado, concluido]) {
        const promessa = gestor.reordenar(usuario3, {
          itens: [
            { id: noQuadro.id, categoriaId: saude, ordem: 90 },
            { id: fora.id, categoriaId: saude, ordem: 0 },
          ],
        });

        await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
        await expect(promessa).rejects.toThrow(MENSAGEM_SO_DO_QUADRO_REORDENA);
      }
      expect((await gestor.buscarPorId(usuario3, noQuadro.id))?.ordem).toBe(noQuadro.ordem);
    });

    it("recusa com 404 o item de outro usuario", async () => {
      const gestor = criarGestor();
      const saudeUsuario2 = await obterCategoriaId(usuario2, "Saúde");
      const saude = await obterCategoriaId(usuario3, "Saúde");
      const doOutro = await gestor.criar(usuario2, { titulo: "Do usuario 2", categoriaId: saudeUsuario2 });

      const promessa = gestor.reordenar(usuario3, {
        itens: [{ id: doOutro.id, categoriaId: saude, ordem: 0 }],
      });

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow("Item do backlog nao encontrado");
      expect(await gestor.buscarPorId(usuario2, doOutro.id)).toEqual(
        expect.objectContaining({ categoriaId: saudeUsuario2, ordem: doOutro.ordem }),
      );
    });

    it("recusa com 404 a categoria de destino de outro usuario", async () => {
      const gestor = criarGestor();
      const saudeUsuario2 = await obterCategoriaId(usuario2, "Saúde");
      const saude = await obterCategoriaId(usuario3, "Saúde");
      const item = await gestor.criar(usuario3, { titulo: "Nao vai para o outro", categoriaId: saude });

      const promessa = gestor.reordenar(usuario3, {
        itens: [{ id: item.id, categoriaId: saudeUsuario2, ordem: 0 }],
      });

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow("Categoria nao encontrada");
      expect(await gestor.buscarPorId(usuario3, item.id)).toEqual(
        expect.objectContaining({ categoriaId: saude, ordem: item.ordem }),
      );
    });

    it("recusa com 409 a categoria arquivada que nao e a do item", async () => {
      const gestor = criarGestor();
      const carreira = await obterCategoriaId(usuario3, "Carreira");
      const saude = await obterCategoriaId(usuario3, "Saúde");
      const arquivada = await criarSubcategoria(usuario3, "Arquivada alheia do reordenar", carreira);
      await arquivarCategoria(arquivada);
      const item = await gestor.criar(usuario3, { titulo: "Nao vai para a arquivada", categoriaId: saude });

      const promessa = gestor.reordenar(usuario3, {
        itens: [{ id: item.id, categoriaId: arquivada, ordem: 0 }],
      });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow(
        'A categoria "Arquivada alheia do reordenar" está arquivada.',
      );
      expect(await gestor.buscarPorId(usuario3, item.id)).toEqual(
        expect.objectContaining({ categoriaId: saude, ordem: item.ordem }),
      );
    });
  });

  describe("descartar", () => {
    it("recusa com 409 o item concluido ou ja descartado, sem mexer nele", async () => {
      const gestor = criarGestor();
      const saude = await obterCategoriaId(usuario3, "Saúde");
      const concluido = await gestor.criar(usuario3, { titulo: "Concluido nao descarta", categoriaId: saude });
      await marcarConcluido(concluido.id);
      const descartado = await gestor.criar(usuario3, { titulo: "Descartado de novo", categoriaId: saude });
      const primeiroDescarte = await criarGestor("2026-10-28T10:00:00.000Z").descartar(
        usuario3,
        { id: String(descartado.id) },
      );

      for (const [fora, situacao] of [
        [concluido, "concluido"],
        [descartado, "descartado"],
      ] as const) {
        const promessa = gestor.descartar(usuario3, { id: String(fora.id) });

        await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
        await expect(promessa).rejects.toThrow(MENSAGEM_SO_DO_QUADRO_DESCARTA);
        expect((await gestor.buscarPorId(usuario3, fora.id))?.situacao).toBe(situacao);
      }
      expect((await gestor.buscarPorId(usuario3, descartado.id))?.descartadoEm).toBe(
        primeiroDescarte.descartadoEm,
      );
    });

    it("recusa descartar item com tarefa ligada pendente com 409", async () => {
      const gestor = criarGestor();
      const farId = await obterCategoriaId(usuario1, "FAR");
      const item = await gestor.criar(usuario1, { titulo: "Item com tarefa", categoriaId: farId });

      // Cria tarefa pendente vinculada a esse item
      await exigirPool().query(
        `insert into tarefa (usuario_id, titulo, data, item_backlog_id, categoria_id)
         values ($1, 'Tarefa agendada', '2028-06-01', $2, $3)`,
        [usuario1, item.id, farId],
      );

      const promessa = gestor.descartar(usuario1, { id: String(item.id) });
      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow("O item possui tarefa agendada pendente");
    });
  });

  describe("restaurar", () => {
    it("descarta item e posiciona no fim da lista ao restaurar", async () => {
      const gestor = criarGestor();
      const farId = await obterCategoriaId(usuario1, "FAR");

      const itemX = await gestor.criar(usuario1, { titulo: "Item X", categoriaId: farId });
      const itemY = await gestor.criar(usuario1, { titulo: "Item Y, depois do X", categoriaId: farId });
      const descartado = await gestor.descartar(usuario1, { id: String(itemX.id) });

      expect(descartado.situacao).toBe("descartado");
      expect(descartado.descartadoEm).toBe(agoraFixadoIso);

      // O item não aparece mais entre os ativos
      let colunas = await gestor.listar(usuario1, {});
      let far = colunas.find((c) => c.nome === "FAR")!;
      expect(far.itens.find((i) => i.id === itemX.id)).toBeUndefined();

      // Restaura o item
      const restaurado = await gestor.restaurar(usuario1, { id: String(itemX.id) });
      expect(restaurado.situacao).toBe("quadro");
      expect(restaurado.descartadoEm).toBeNull();

      // Ele volta depois do Y, que entrou na lista depois dele
      expect(restaurado.ordem).toBeGreaterThan(itemY.ordem);
      colunas = await gestor.listar(usuario1, {});
      far = colunas.find((c) => c.nome === "FAR")!;
      expect(far.itens.map((i) => i.id).slice(-2)).toEqual([itemY.id, itemX.id]);
      expect(far.itens.at(-1)?.ordem).toBe(restaurado.ordem);
    });

    it("recusa com 409 o item que nao esta descartado, sem mexer nele", async () => {
      const gestor = criarGestor();
      const saude = await obterCategoriaId(usuario3, "Saúde");
      const noQuadro = await gestor.criar(usuario3, { titulo: "No quadro nao restaura", categoriaId: saude });
      const concluido = await gestor.criar(usuario3, { titulo: "Concluido nao restaura", categoriaId: saude });
      await marcarConcluido(concluido.id);

      for (const [fora, situacao] of [
        [noQuadro, "quadro"],
        [concluido, "concluido"],
      ] as const) {
        const promessa = gestor.restaurar(usuario3, { id: String(fora.id) });

        await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
        await expect(promessa).rejects.toThrow(MENSAGEM_SO_DESCARTADO_RESTAURA);
        expect(await gestor.buscarPorId(usuario3, fora.id)).toEqual(
          expect.objectContaining({ situacao, ordem: fora.ordem }),
        );
      }
    });

    // Fase 47: a situacao do item segue as tarefas ligadas, tambem ao
    // restaurar (a ligada pode ter sido concluida com o item descartado).
    it("com uma tarefa ligada concluida, o item restaurado vai para Concluidos, com o instante do restaurar", async () => {
      const saude = await obterCategoriaId(usuario3, "Saúde");
      const item = await criarGestor().criar(usuario3, {
        titulo: "Concluido enquanto descartado",
        categoriaId: saude,
      });
      await ligarTarefa(usuario3, item.id, saude, "2028-09-01", "naoFeita");
      await criarGestor().descartar(usuario3, { id: String(item.id) });
      await ligarTarefa(usuario3, item.id, saude, "2028-09-02", "concluida");
      const agoraDoRestaurar = "2026-10-30T08:00:00.000Z";

      const restaurado = await criarGestor(agoraDoRestaurar).restaurar(usuario3, {
        id: String(item.id),
      });

      expect(restaurado).toEqual(
        expect.objectContaining({
          situacao: "concluido",
          concluidoEm: agoraDoRestaurar,
          descartadoEm: null,
          atualizadoEm: agoraDoRestaurar,
        }),
      );
      expect(await criarGestor().buscarPorId(usuario3, item.id)).toEqual(restaurado);
    });

    it("so com tentativas Nao fiz, o item restaurado fica no quadro", async () => {
      const saude = await obterCategoriaId(usuario3, "Saúde");
      const item = await criarGestor().criar(usuario3, {
        titulo: "Descartado sem conclusao",
        categoriaId: saude,
      });
      await ligarTarefa(usuario3, item.id, saude, "2028-09-03", "naoFeita");
      await criarGestor().descartar(usuario3, { id: String(item.id) });

      const restaurado = await criarGestor().restaurar(usuario3, { id: String(item.id) });

      expect(restaurado).toEqual(
        expect.objectContaining({ situacao: "quadro", concluidoEm: null, descartadoEm: null }),
      );
    });
  });

  describe("excluir", () => {
    it("exclui item de backlog, retorna alteracaoId e desfaz com sucesso", async () => {
      const gestor = criarGestor();
      const gestorAlteracao = criarGestorAlteracao();
      const carreiraId = await obterCategoriaId(usuario1, "Carreira");

      const item = await gestor.criar(usuario1, {
        titulo: "Item efêmero",
        descricao: "Sera excluido",
        peso: 7,
        categoriaId: carreiraId,
      });

      const { alteracaoId } = await gestor.excluir(usuario1, { id: String(item.id) });
      expect(alteracaoId).toEqual(expect.any(Number));

      // Item não existe mais no banco
      const buscado = await gestor.buscarPorId(usuario1, item.id);
      expect(buscado).toBeNull();

      // Executa o desfazer
      const desfeita = await gestorAlteracao.desfazer(usuario1, { id: String(alteracaoId) });
      expect(desfeita.alteracaoId).toBe(alteracaoId);

      // Item restaurado exatamente como era
      const restaurado = await gestor.buscarPorId(usuario1, item.id);
      expect(restaurado).toBeInstanceOf(ItemBacklogDto);
      expect(restaurado).toEqual(item);
      expect(restaurado?.id).toBe(item.id);
      expect(restaurado?.titulo).toBe("Item efêmero");
      expect(restaurado?.descricao).toBe("Sera excluido");
      expect(restaurado?.peso).toBe(7);
      expect(restaurado?.categoriaId).toBe(carreiraId);
      expect(restaurado?.ordem).toBe(item.ordem);
      expect(restaurado?.situacao).toBe("quadro");
    });

    it("desfazer a exclusao religa as tarefas que o item tinha e que ainda podem voltar a ele", async () => {
      const gestor = criarGestor();
      const saude = await obterCategoriaId(usuario3, "Saúde");
      const item = await gestor.criar(usuario3, { titulo: "Item com historico", categoriaId: saude });
      const outro = await gestor.criar(usuario3, { titulo: "Outro item", categoriaId: saude });
      const concluida = await ligarTarefa(usuario3, item.id, saude, "2028-07-01", "concluida");
      const naoFeita = await ligarTarefa(usuario3, item.id, saude, "2028-07-02", "naoFeita");
      const virouSerie = await ligarTarefa(usuario3, item.id, saude, "2028-07-03");
      const doOutroItem = await ligarTarefa(usuario3, item.id, saude, "2028-07-04", "concluida");
      const apagada = await ligarTarefa(usuario3, item.id, saude, "2028-07-05", "concluida");
      const todas = [concluida, naoFeita, virouSerie, doOutroItem, apagada];

      const { alteracaoId } = await gestor.excluir(usuario3, { id: String(item.id) });

      expect(await ligacoes(todas)).toEqual({
        [concluida]: null,
        [naoFeita]: null,
        [virouSerie]: null,
        [doOutroItem]: null,
        [apagada]: null,
      });

      // Entre a exclusao e o desfazer, sem diario: uma vira serie, outra se liga
      // a outro item e outra some.
      await exigirPool().query(
        "update tarefa set regra = 'FREQ=DAILY;INTERVAL=1' where id = $1",
        [virouSerie],
      );
      await exigirPool().query("update tarefa set item_backlog_id = $2 where id = $1", [
        doOutroItem,
        outro.id,
      ]);
      await exigirPool().query("delete from tarefa where id = $1", [apagada]);

      await criarGestorAlteracao().desfazer(usuario3, { id: String(alteracaoId) });

      // Fase 47: o item volta com a marca da agenda da tentativa religada.
      expect(await gestor.buscarPorId(usuario3, item.id)).toEqual({
        ...item,
        ultimaNaoFeita: { data: "2028-07-02" },
      });
      expect(await ligacoes(todas)).toEqual({
        [concluida]: item.id,
        [naoFeita]: item.id,
        [virouSerie]: null,
        [doOutroItem]: outro.id,
      });
    });
  });
});
