import type { NextFunction } from "express";
import {
  ExcecaoHttp,
  type RespostaErroHttp,
} from "../excecoes/ExcecaoHttp.js";
import type { GestorExcecaoHttp } from "../excecoes/GestorExcecaoHttp.js";

type RespostaHttp = {
  status(codigo: number): {
    json(resposta: RespostaErroHttp): unknown;
  };
};

type ManipuladorExcecao = (
  error: unknown,
  req: unknown,
  res: RespostaHttp,
  next: NextFunction,
) => unknown;

export class ExceptionMiddleware {
  constructor(private gestorExcecaoHttp: GestorExcecaoHttp) {}

  criarExceptionsHandler(): ManipuladorExcecao {
    return (
      error: unknown,
      _req: unknown,
      res: RespostaHttp,
      _next: NextFunction,
    ) => {
      if (error instanceof ExcecaoHttp) {
        return res.status(error.status).json(error.toJSON());
      }

      const classificacao = this.gestorExcecaoHttp.classificarErroHttp(error);
      return res.status(classificacao.status).json({
        codigo: classificacao.codigoPublico,
        errors: classificacao.mensagensPublicas,
      });
    };
  }
}
