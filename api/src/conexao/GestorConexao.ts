import { Pool } from "pg";

type ConfigConexaoPostgres = {
  database: string;
  host: string;
  port: number;
  user: string;
  password: string;
  /** Numero maximo de conexoes no pool. Padrao: 20. */
  max?: number;
};

export class GestorConexao {
  async conexaoPostgres(config: ConfigConexaoPostgres): Promise<Pool> {
    const pool = new Pool({
      database: config.database,
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      max: config.max ?? 20,
    });

    try {
      await this.validarConexao(pool);
      return pool;
    } catch (error) {
      await pool.end().catch(() => undefined);
      throw error;
    }
  }

  /**
   * Forca uma consulta simples para abrir uma conexao do Pool.
   *
   * O pg cria pools de forma lazy: new Pool(...) monta o objeto, mas
   * nao garante que host, porta, credenciais e banco estao validos.
   * Esta sonda preserva o fail-fast na criacao da conexao.
   */
  private async validarConexao(pool: Pool): Promise<void> {
    await pool.query("select 1");
  }
}
