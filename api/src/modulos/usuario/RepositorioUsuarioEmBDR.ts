import { type Pool } from "pg";
import { RepositorioException } from "../../excecoes/RepositorioException.js";
import { type RepositorioUsuario } from "./RepositorioUsuario.js";
import { Usuario } from "./Usuario.js";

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
