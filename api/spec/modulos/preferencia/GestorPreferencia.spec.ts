import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { type Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { carregarEnv } from "../../../src/config/env.js";
import { GestorConexao } from "../../../src/conexao/GestorConexao.js";
import { EntradaInvalidaException } from "../../../src/excecoes/EntradaInvalidaException.js";
import { GestorPreferencia } from "../../../src/modulos/preferencia/GestorPreferencia.js";
import { Preferencias } from "../../../src/modulos/preferencia/Preferencias.js";
import { RepositorioPreferenciaEmBDR } from "../../../src/modulos/preferencia/RepositorioPreferenciaEmBDR.js";
import { ValidadorPreferencia } from "../../../src/modulos/preferencia/ValidadorPreferencia.js";
import { type Relogio } from "../../../src/modulos/relogio/Relogio.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

const agoraDoTeste = "2026-10-06T15:00:00.000Z";
const agoraDepois = "2026-10-07T09:30:00.000Z";

// Os usuarios da massa (api/sql/teste/005, 006 e 050): nenhum tem
// preferencia gravada. Cada teste que escreve usa o seu usuario, para nao
// depender da ordem.
const usuario1 = 1;
const usuario2 = 2;
const usuario3 = 3;
const usuario4 = 4;
const usuario5 = 5;

type LinhaPreferencia = { visaoInicial: string; atualizadoEm: Date };

describe("GestorPreferencia", () => {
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

  function criarGestor(agoraIso = agoraDoTeste): GestorPreferencia {
    const relogio: Relogio = { agora: () => new Date(agoraIso) };

    return new GestorPreferencia(
      new RepositorioPreferenciaEmBDR(exigirPool()),
      new ValidadorPreferencia(),
      relogio,
    );
  }

  // So para confirmar a persistencia (e o instante), que o retorno nao mostra.
  async function linhasDe(usuarioId: number): Promise<LinhaPreferencia[]> {
    const { rows } = await exigirPool().query<LinhaPreferencia>(
      `
        select visao_inicial as "visaoInicial", atualizado_em as "atualizadoEm"
        from preferencia
        where usuario_id = $1
      `,
      [usuarioId],
    );

    return rows;
  }

  describe("buscar", () => {
    it("sem preferencia gravada, devolve os padroes", async () => {
      const preferencias = await criarGestor().buscar(usuario1);

      expect(preferencias).toBeInstanceOf(Preferencias);
      expect(preferencias).toEqual(
        expect.objectContaining({ visaoInicial: "semana" }),
      );
      expect(await linhasDe(usuario1)).toEqual([]);
    });
  });

  describe("editar", () => {
    it("cria a linha no primeiro salvar, e o buscar devolve o que foi gravado", async () => {
      const gestor = criarGestor();

      const salvas = await gestor.editar(usuario2, { visaoInicial: "dia" });

      expect(salvas).toBeInstanceOf(Preferencias);
      expect(salvas).toEqual(expect.objectContaining({ visaoInicial: "dia" }));
      expect(await gestor.buscar(usuario2)).toEqual(
        expect.objectContaining({ visaoInicial: "dia" }),
      );
      expect(await linhasDe(usuario2)).toEqual([
        { visaoInicial: "dia", atualizadoEm: new Date(agoraDoTeste) },
      ]);
    });

    it("salvar de novo atualiza a mesma linha", async () => {
      await criarGestor().editar(usuario3, { visaoInicial: "dia" });

      const salvas = await criarGestor(agoraDepois).editar(usuario3, {
        visaoInicial: "semana",
      });

      expect(salvas).toEqual(expect.objectContaining({ visaoInicial: "semana" }));
      expect(await criarGestor().buscar(usuario3)).toEqual(
        expect.objectContaining({ visaoInicial: "semana" }),
      );
      expect(await linhasDe(usuario3)).toEqual([
        { visaoInicial: "semana", atualizadoEm: new Date(agoraDepois) },
      ]);
    });

    it("o corpo sem campo nenhum devolve as preferencias e nao grava nada", async () => {
      const preferencias = await criarGestor().editar(usuario1, {});

      expect(preferencias).toBeInstanceOf(Preferencias);
      expect(preferencias).toEqual(
        expect.objectContaining({ visaoInicial: "semana" }),
      );
      expect(await linhasDe(usuario1)).toEqual([]);
    });

    it("dois usuarios nao se misturam", async () => {
      await criarGestor().editar(usuario4, { visaoInicial: "dia" });

      expect(await criarGestor().buscar(usuario5)).toEqual(
        expect.objectContaining({ visaoInicial: "semana" }),
      );

      await criarGestor().editar(usuario5, { visaoInicial: "semana" });

      expect(await criarGestor().buscar(usuario4)).toEqual(
        expect.objectContaining({ visaoInicial: "dia" }),
      );
      expect(await criarGestor().buscar(usuario5)).toEqual(
        expect.objectContaining({ visaoInicial: "semana" }),
      );
    });

    it.each([
      [
        "a visao mes, que saiu da agenda",
        { visaoInicial: "mes" },
        "visaoInicial: visaoInicial deve ser dia ou semana",
      ],
      [
        "uma visao fora da lista",
        { visaoInicial: "ano" },
        "visaoInicial: visaoInicial deve ser dia ou semana",
      ],
      [
        "a visao com maiuscula",
        { visaoInicial: "Semana" },
        "visaoInicial: visaoInicial deve ser dia ou semana",
      ],
      [
        "a visao nula",
        { visaoInicial: null },
        "visaoInicial: visaoInicial deve ser dia ou semana",
      ],
      [
        "a visao em numero",
        { visaoInicial: 2 },
        "visaoInicial: visaoInicial deve ser dia ou semana",
      ],
      ["um campo desconhecido", { tema: "escuro" }, "campo desconhecido: tema"],
      [
        "um campo desconhecido junto de um valido",
        { visaoInicial: "dia", primeiroDia: 1 },
        "campo desconhecido: primeiroDia",
      ],
      ["um corpo que nao e objeto", "mes", "Preferencias devem formar um objeto"],
      ["uma lista", ["mes"], "Preferencias devem formar um objeto"],
      ["um corpo ausente", undefined, "Preferencias devem formar um objeto"],
    ])("recusa %s com 422, sem gravar", async (_caso, corpo, mensagem) => {
      const promessa = criarGestor().editar(usuario1, corpo);

      await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(promessa).rejects.toThrow(mensagem);
      await expect(promessa).rejects.toMatchObject({ status: 422 });
      expect(await linhasDe(usuario1)).toEqual([]);
    });
  });
});
