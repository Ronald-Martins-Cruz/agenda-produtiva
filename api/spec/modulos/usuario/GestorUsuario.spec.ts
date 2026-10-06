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
import { GeradorHashSenhaBcrypt } from "../../../src/infraestrutura/GeradorHashSenhaBcrypt.js";
import { VerificadorSenhaBcrypt } from "../../../src/infraestrutura/VerificadorSenhaBcrypt.js";
import { GestorUsuario } from "../../../src/modulos/usuario/GestorUsuario.js";
import { RepositorioUsuarioEmBDR } from "../../../src/modulos/usuario/RepositorioUsuarioEmBDR.js";
import { ValidadorUsuario } from "../../../src/modulos/usuario/ValidadorUsuario.js";

const execFileAsync = promisify(execFile);
const raizApi = path.resolve(__dirname, "../../..");
const env = carregarEnv();

// Ancorado na massa de api/sql/teste/005-usuarios-login.sql.
const emailUsuarioJaCadastrado = "usuario.ativo@example.com";
const idUsuarioInexistente = 999;

describe("GestorUsuario", () => {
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

  function criarGestor(): GestorUsuario {
    return new GestorUsuario(
      new RepositorioUsuarioEmBDR(exigirPool()),
      new ValidadorUsuario(),
      new GeradorHashSenhaBcrypt(
        env.autenticacao.pepper,
        env.autenticacao.bcryptRounds,
      ),
    );
  }

  describe("cadastrar", () => {
    it("cadastra usuario ativo, normaliza o email e persiste o hash da senha", async () => {
      const senha = "senha-do-novo-usuario";

      const usuario = await criarGestor().cadastrar({
        nome: "  Novo Usuario  ",
        email: "  NOVO.USUARIO@EXAMPLE.COM ",
        senha,
      });

      expect(usuario.id).toBeGreaterThan(0);
      expect(usuario).toMatchObject({
        nome: "Novo Usuario",
        email: "novo.usuario@example.com",
        ativo: true,
      });

      // Confirma a persistencia que o retorno nao expoe: a senha e guardada como
      // hash (nunca em claro) e o hash valida contra a senha original.
      const { rows } = await exigirPool().query<{
        senha_hash: string | null;
        ativo: boolean;
      }>("select senha_hash, ativo from usuario where id = $1", [usuario.id]);

      expect(rows[0]?.ativo).toBe(true);
      const senhaHash = rows[0]?.senha_hash ?? null;
      expect(senhaHash).not.toBeNull();
      expect(senhaHash).not.toBe(senha);

      const verificador = new VerificadorSenhaBcrypt(
        env.autenticacao.pepper,
        env.autenticacao.bcryptRounds,
      );
      await expect(verificador.verificar(senha, senhaHash)).resolves.toBe(true);
    });

    it("rejeita email ja cadastrado", async () => {
      const promessa = criarGestor().cadastrar({
        nome: "Outro Usuario",
        email: emailUsuarioJaCadastrado,
        senha: "senha-valida-123",
      });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow("Email ja cadastrado");
    });

    // O indice unico do banco e sobre lower(email), e o validador normaliza a
    // entrada: as duas pontas precisam concordar, senao o cadastro passaria da
    // conferencia previa e estouraria no insert.
    it("rejeita email ja cadastrado ignorando maiusculas", async () => {
      const promessa = criarGestor().cadastrar({
        nome: "Outro Usuario",
        email: "USUARIO.ATIVO@EXAMPLE.COM",
        senha: "senha-valida-123",
      });

      await expect(promessa).rejects.toBeInstanceOf(RegraNegocioException);
      await expect(promessa).rejects.toThrow("Email ja cadastrado");
    });

    it("rejeita senha com menos de 8 caracteres", async () => {
      const promessa = criarGestor().cadastrar({
        nome: "Usuario Senha Curta",
        email: "senha.curta@example.com",
        senha: "1234567",
      });

      await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(promessa).rejects.toThrow(
        "senha: senha deve ter no minimo 8 caracteres",
      );
    });

    it("rejeita email em formato invalido", async () => {
      const promessa = criarGestor().cadastrar({
        nome: "Usuario Email Invalido",
        email: "email-invalido",
        senha: "senha-valida-123",
      });

      await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(promessa).rejects.toThrow("email: email deve ser valido");
    });

    it("rejeita nome vazio", async () => {
      const promessa = criarGestor().cadastrar({
        nome: "   ",
        email: "usuario.nome.vazio@example.com",
        senha: "senha-valida-123",
      });

      await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(promessa).rejects.toThrow("nome: nome nao pode ser vazio");
    });
  });

  describe("excluir", () => {
    // O alvo da exclusao e criado pelo proprio teste, e nao tirado da massa:
    // apagar um usuario do seed tornaria este spec dependente da ordem de
    // execucao dos demais.
    it("exclui usuario existente e o remove do banco", async () => {
      const gestor = criarGestor();
      const usuario = await gestor.cadastrar({
        nome: "Usuario Para Exclusao",
        email: "usuario.exclusao@example.com",
        senha: "senha-valida-123",
      });

      await gestor.excluir({ id: String(usuario.id) });

      const { rows } = await exigirPool().query(
        "select id from usuario where id = $1",
        [usuario.id],
      );

      expect(rows).toHaveLength(0);
    });

    it("rejeita exclusao de usuario inexistente", async () => {
      const promessa = criarGestor().excluir({
        id: String(idUsuarioInexistente),
      });

      await expect(promessa).rejects.toBeInstanceOf(NaoEncontradoException);
      await expect(promessa).rejects.toThrow("Usuario nao encontrado");
    });

    it("rejeita id sem valor positivo", async () => {
      const promessa = criarGestor().excluir({ id: "0" });

      await expect(promessa).rejects.toBeInstanceOf(EntradaInvalidaException);
      await expect(promessa).rejects.toThrow("id: id deve ser maior que zero");
    });
  });
});
