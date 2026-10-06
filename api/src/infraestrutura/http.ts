import type { Request, RequestHandler, Response } from "express";

/**
 * Aliases HTTP do projeto. Existem por um motivo concreto: `Request`,
 * `Response` e `RequestHandler` do Express trazem `any` nos parametros
 * genericos de corpo, resposta e locals, e o template nasce exigindo 100% de
 * cobertura de tipos (`pnpm type-coverage`). Fixar os genericos aqui mantem o
 * `any` fora do codigo da aplicacao e ainda deixa `req.body` como `unknown`,
 * que e exatamente a forma que os gestores esperam receber como entrada bruta.
 *
 * Use estes aliases no lugar dos tipos crus do Express em controladores,
 * middlewares e callbacks de rota — inclusive anotando os parametros das
 * callbacks registradas em `registrarRotas`, que sem anotacao explicita voltam
 * a ser inferidas com os genericos padrao do Express.
 */
type ParametrosRota = Record<string, string>;
type ConsultaRota = Record<string, unknown>;
type LocaisResposta = Record<string, unknown>;

export type Requisicao = Request<
  ParametrosRota,
  unknown,
  unknown,
  ConsultaRota,
  LocaisResposta
>;

export type Resposta = Response<unknown, LocaisResposta>;

export type Manipulador = RequestHandler<
  ParametrosRota,
  unknown,
  unknown,
  ConsultaRota,
  LocaisResposta
>;
