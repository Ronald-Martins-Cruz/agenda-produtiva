import pg, { type CustomTypesConfig, Pool } from "pg";

/** OID do tipo `date` no PostgreSQL. */
const OID_DATE = 1082;
/** OID do tipo `date[]`. */
const OID_DATE_ARRAY = 1182;

/**
 * Por padrao o `pg` converte `date` em `Date` local, o que desloca a data
 * civil conforme o fuso do processo. Aqui `date` e `date[]` voltam como string
 * `AAAA-MM-DD`, sem passar por `Date` (design 8.2). Os demais tipos seguem o
 * parser padrao.
 */
const tipos: CustomTypesConfig = {
  getTypeParser: ((oid: number) => {
    if (oid === OID_DATE) {
      return (valor: string): string => valor;
    }
    if (oid === OID_DATE_ARRAY) {
      // Literal de array de datas: `{2026-10-06,NULL}`; datas nao levam aspas.
      return (valor: string): (string | null)[] =>
        valor === "{}"
          ? []
          : valor
              .slice(1, -1)
              .split(",")
              .map((item) => (item === "NULL" ? null : item));
    }
    // O `pg` tipa o parser padrao como `any`; aqui ele e so repassado.
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const padrao: (valor: string) => unknown = pg.types.getTypeParser(oid);
    return padrao;
  }) as CustomTypesConfig["getTypeParser"],
};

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
      types: tipos,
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
