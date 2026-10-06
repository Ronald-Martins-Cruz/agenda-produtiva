import { carregarEnv } from "../config/env.js";
import { type Requisicao, type Resposta } from "./http.js";

/**
 * Unico ponto que sabe o nome e os atributos do cookie de sessao. `httpOnly`
 * fica fixo aqui, e nao em variavel de ambiente: um cookie de sessao legivel
 * por JavaScript seria um defeito, nunca uma configuracao.
 */
export class GestorCookie {
  constructor(public nomeSessao = "sessao") {}

  definirCookieSessao(res: Resposta, token: string): void {
    const { cookie } = carregarEnv();

    res.cookie(this.nomeSessao, token, {
      secure: cookie.secure,
      httpOnly: true,
      sameSite: cookie.sameSite,
      path: "/",
      maxAge: cookie.maxAge,
    });
  }

  limparCookieSessao(res: Resposta): void {
    const { cookie } = carregarEnv();

    res.clearCookie(this.nomeSessao, {
      httpOnly: true,
      secure: cookie.secure,
      sameSite: cookie.sameSite,
      path: "/",
    });
  }

  obterCookieSessao(req: Requisicao): string | undefined {
    // Os tipos do Express declaram `cookies` como `any`, e o template nasce
    // exigindo 100% de cobertura de tipos. Estreitar aqui, no unico lugar que
    // le o cookie, mantem o `any` fora do resto do codigo.
    const cookies: Record<string, unknown> =
      (req as { cookies?: Record<string, unknown> }).cookies ?? {};
    const valor = cookies[this.nomeSessao];

    if (typeof valor !== "string" || valor.trim() === "") {
      return undefined;
    }

    return valor;
  }
}
