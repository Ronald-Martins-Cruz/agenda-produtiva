import { type Pool } from "pg";
import { RepositorioException } from "../../excecoes/RepositorioException.js";
import { ehVisao, Preferencias } from "./Preferencias.js";
import { type RepositorioPreferencia } from "./RepositorioPreferencia.js";

type LinhaPreferencia = {
  visaoInicial: string;
};

export class RepositorioPreferenciaEmBDR implements RepositorioPreferencia {
  constructor(private readonly pool: Pool) {}

  async buscar(usuarioId: number): Promise<Preferencias | null> {
    try {
      const { rows } = await this.pool.query<LinhaPreferencia>(
        `
          select visao_inicial as "visaoInicial"
          from preferencia
          where usuario_id = $1
        `,
        [usuarioId],
      );

      const [linha] = rows;
      return linha ? this.mapearLinha(linha) : null;
    } catch (error) {
      throw new RepositorioException("Erro ao buscar preferencias", error);
    }
  }

  async gravar(
    usuarioId: number,
    preferencias: Preferencias,
    agora: Date,
  ): Promise<void> {
    try {
      await this.pool.query(
        `
          insert into preferencia (usuario_id, visao_inicial, atualizado_em)
          values ($1, $2, $3)
          on conflict (usuario_id) do update
          set visao_inicial = excluded.visao_inicial,
              atualizado_em = excluded.atualizado_em
        `,
        [usuarioId, preferencias.visaoInicial, agora],
      );
    } catch (error) {
      throw new RepositorioException("Erro ao gravar preferencias", error);
    }
  }

  private mapearLinha(linha: LinhaPreferencia): Preferencias {
    // O check `preferencia_visao_inicial_valida` garante a visao.
    const padroes = Preferencias.padroes();
    return new Preferencias({
      visaoInicial: ehVisao(linha.visaoInicial)
        ? linha.visaoInicial
        : padroes.visaoInicial,
    });
  }
}
