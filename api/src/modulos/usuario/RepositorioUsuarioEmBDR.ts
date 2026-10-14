import { type Pool } from "pg";
import { RegraNegocioException } from "../../excecoes/RegraNegocioException.js";
import { RepositorioException } from "../../excecoes/RepositorioException.js";
import {
  type DadosCadastroUsuario,
  type RepositorioUsuario,
} from "./RepositorioUsuario.js";
import { Usuario } from "./Usuario.js";

// Codigo de violacao de chave estrangeira no PostgreSQL (foreign_key_violation).
const CODIGO_VIOLACAO_CHAVE_ESTRANGEIRA = "23503";

function ehViolacaoChaveEstrangeira(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === CODIGO_VIOLACAO_CHAVE_ESTRANGEIRA
  );
}

type LinhaUsuario = {
  id: string | number | null;
  nome: string | null;
  email: string | null;
  senhaHash: string | null;
  ativo: boolean | null;
};

const COLUNAS_USUARIO = `
  id,
  nome,
  email,
  senha_hash as "senhaHash",
  ativo
`;

export class RepositorioUsuarioEmBDR implements RepositorioUsuario {
  constructor(private readonly pool: Pool) {}

  async buscarPorEmail(email: string): Promise<Usuario | null> {
    try {
      const { rows } = await this.pool.query<LinhaUsuario>(
        `
          select
            ${COLUNAS_USUARIO}
          from usuario
          where lower(email) = lower($1)
        `,
        [email],
      );

      return this.mapearPrimeiraLinha(rows);
    } catch (error) {
      throw new RepositorioException("Erro ao buscar usuario", error);
    }
  }

  async buscarPorId(id: number): Promise<Usuario | null> {
    try {
      const { rows } = await this.pool.query<LinhaUsuario>(
        `
          select
            ${COLUNAS_USUARIO}
          from usuario
          where id = $1
        `,
        [id],
      );

      return this.mapearPrimeiraLinha(rows);
    } catch (error) {
      throw new RepositorioException("Erro ao buscar usuario", error);
    }
  }

  // O usuario nasce com a lista inicial de categorias (migracao 005), na
  // mesma transacao do insert.
  async cadastrar(dados: DadosCadastroUsuario): Promise<Usuario> {
    const cliente = await this.pool.connect().catch((error: unknown) => {
      throw new RepositorioException("Erro ao cadastrar usuario", error);
    });
    try {
      await cliente.query("begin");
      const { rows } = await cliente.query<LinhaUsuario>(
        `
          insert into usuario (nome, email, senha_hash)
          values ($1, $2, $3)
          returning ${COLUNAS_USUARIO}
        `,
        [dados.nome, dados.email, dados.senhaHash],
      );

      const usuario = this.mapearPrimeiraLinha(rows);
      if (!usuario) {
        throw new RepositorioException("Erro ao cadastrar usuario");
      }

      await cliente.query("select criar_categorias_iniciais($1)", [usuario.id]);
      await cliente.query("commit");

      return usuario;
    } catch (error) {
      await cliente.query("rollback").catch(() => undefined);
      if (error instanceof RepositorioException) {
        throw error;
      }

      throw new RepositorioException("Erro ao cadastrar usuario", error);
    } finally {
      cliente.release();
    }
  }

  async excluir(id: number): Promise<boolean> {
    try {
      const { rowCount } = await this.pool.query(
        "delete from usuario where id = $1",
        [id],
      );

      return (rowCount ?? 0) > 0;
    } catch (error) {
      // Ponto de extensao: assim que o projeto tiver a primeira tabela com
      // chave estrangeira para `usuario`, excluir um usuario referenciado
      // passa a violar a restricao. Traduzir a violacao aqui, no limite da
      // persistencia, entrega um 409 claro em vez de um 500 e evita acoplar o
      // gestor de usuario aos dominios que o referenciam. Se a mensagem
      // generica abaixo nao servir, especialize-a por `error.constraint`.
      if (ehViolacaoChaveEstrangeira(error)) {
        throw new RegraNegocioException(
          "Usuario possui registros vinculados e nao pode ser excluido",
        );
      }

      throw new RepositorioException("Erro ao excluir usuario", error);
    }
  }

  private mapearPrimeiraLinha(linhas: LinhaUsuario[]): Usuario | null {
    const linha = linhas[0];
    if (!linha) {
      return null;
    }

    return new Usuario({
      id: Number(linha.id ?? 0),
      nome: linha.nome ?? "",
      email: linha.email ?? "",
      senhaHash: linha.senhaHash,
      ativo: linha.ativo ?? false,
    });
  }
}
