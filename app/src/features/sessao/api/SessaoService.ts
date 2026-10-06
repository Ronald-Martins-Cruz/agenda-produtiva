import { requisicaoService } from "@/shared/api";

import { Usuario } from "../model";

const NAO_AUTORIZADO = 401;

export class SessaoService {
  /** O usuário da sessão atual, ou `null` se não há sessão (401). */
  async consultar(signal?: AbortSignal): Promise<Usuario | null> {
    const resposta = await requisicaoService.fetch(
      "/sessao",
      signal ? { signal } : {},
    );
    if (resposta.status === NAO_AUTORIZADO) {
      return null;
    }
    if (!resposta.ok) {
      throw new Error("Falha ao consultar a sessão");
    }
    return this.usuarioDaResposta(resposta);
  }

  /** Abre a sessão; `null` se o e-mail ou a senha forem recusados (401). */
  async entrar(email: string, senha: string): Promise<Usuario | null> {
    const resposta = await requisicaoService.fetch("/login", {
      method: "POST",
      body: JSON.stringify({ email, senha }),
    });
    if (resposta.status === NAO_AUTORIZADO) {
      return null;
    }
    if (!resposta.ok) {
      throw new Error("Falha ao entrar");
    }
    return this.usuarioDaResposta(resposta);
  }

  async sair(): Promise<void> {
    const resposta = await requisicaoService.fetch("/logout", {
      method: "POST",
    });
    if (!resposta.ok) {
      throw new Error("Falha ao sair");
    }
  }

  private async usuarioDaResposta(resposta: Response): Promise<Usuario> {
    // A API responde `{ usuario }`; o `deObjeto` é quem converte o usuário.
    const { usuario } = (await resposta.json()) as { usuario: unknown };
    return Usuario.deObjeto(usuario);
  }
}

export const sessaoService = new SessaoService();
