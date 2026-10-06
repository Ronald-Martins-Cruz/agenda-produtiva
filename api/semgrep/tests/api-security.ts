class ExcecaoHttp extends Error {
  status = 400;

  toJSON() {
    return { errors: [this.message] };
  }
}

interface RequestLike {
  body: { senha?: string; nome?: string };
  params: { id: string };
  query: { termo?: string };
  headers: { authorization?: string };
  cookies: { token?: string };
}

interface ResponseLike {
  status(code: number): ResponseLike;
  json(body: unknown): void;
  send(body: unknown): void;
}

interface LoggerLike {
  info(evento: string, contexto?: unknown): void;
  aviso(evento: string, contexto?: unknown): void;
  erro(evento: string, contexto?: unknown): void;
}

interface BancoLike {
  query(sql: string, params?: unknown[]): Promise<unknown>;
  execute(sql: string, params?: unknown[]): Promise<unknown>;
}

declare const req: RequestLike;
declare const res: ResponseLike;
declare const logger: LoggerLike;
declare const pool: BancoLike;

async function sqlComEntradaExterna() {
  // ruleid: api.security.sql-dinamico-com-entrada-externa
  await pool.query(`select * from usuarios where id = ${req.params.id}`);

  const termo = req.query.termo;
  const sql = "select * from usuarios where nome = '" + termo + "'";
  // ruleid: api.security.sql-dinamico-com-entrada-externa
  await pool.query(sql);

  // ok: api.security.sql-dinamico-com-entrada-externa
  await pool.query("select * from usuarios where id = $1", [req.params.id]);

  // ok: api.security.sql-dinamico-com-entrada-externa
  await pool.query("select 1");
}

function respostaComErroCru(error: unknown) {
  // ruleid: api.security.resposta-erro-cru-sem-excecao-http
  res.status(500).json(error);

  if (error instanceof ExcecaoHttp) {
    // ok: api.security.resposta-erro-cru-sem-excecao-http
    res.status(error.status).json(error);
  }

  // ok: api.security.resposta-erro-cru-sem-excecao-http
  res.status(500).json({ errors: ["Erro inesperado"] });
}

function respostaComDetalheInterno(error: Error & { erroOriginal?: unknown }) {
  // ruleid: api.security.resposta-http-com-detalhe-interno-de-erro
  res.status(500).json({ stack: error.stack });

  // ruleid: api.security.resposta-http-com-detalhe-interno-de-erro
  res.status(500).send(error.erroOriginal);

  // ok: api.security.resposta-http-com-detalhe-interno-de-erro
  res.status(500).json({ errors: ["Erro inesperado"] });
}

function logComDadoSensivel() {
  // ruleid: api.security.logger-com-dado-sensivel
  logger.erro("falha_cadastro", { senha: req.body.senha });

  // ruleid: api.security.logger-com-dado-sensivel
  logger.info("requisicao_recebida", { headers: req.headers });

  // ok: api.security.logger-com-dado-sensivel
  logger.info("usuario_criado", { usuarioId: req.params.id });
}

async function controladorSemNext(next: (error: unknown) => void) {
  try {
    await Promise.resolve();
    // ruleid: api.security.catch-controlador-deve-chamar-next
  } catch (_error) {
    res.status(500).json({ errors: ["Erro inesperado"] });
  }

  try {
    await Promise.resolve();
    // ok: api.security.catch-controlador-deve-chamar-next
  } catch (error) {
    return next(error);
  }
}

function apiInsegura() {
  // ruleid: api.security.api-insegura-proibida
  eval("console.log('nao use eval')");

  // ruleid: api.security.api-insegura-proibida
  new Function("return process.env");

  // ok: api.security.api-insegura-proibida
  setTimeout(() => undefined, 10);
}
