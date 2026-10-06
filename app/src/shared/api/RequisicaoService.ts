/**
 * Código que a API devolve, com 401, numa rota protegida quando a sessão
 * expirou ou não vale mais. O login recusado (`NaoAutorizadoException`) e a
 * consulta `GET /sessao` (`SemSessaoException`) usam outros códigos, de
 * propósito: só este derruba a sessão em uso.
 */
const CODIGO_SESSAO_INVALIDA = "SessaoInvalidaException";
const NAO_AUTORIZADO = 401;

type OuvinteSessaoPerdida = () => void;

export class RequisicaoService {
  private readonly baseURL: string;
  private readonly ouvintesSessaoPerdida = new Set<OuvinteSessaoPerdida>();

  constructor(baseURL: string) {
    this.baseURL = baseURL.replace(/\/$/, "");
  }

  async fetch(caminho: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);

    if (init.body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const resposta = await fetch(`${this.baseURL}${caminho}`, {
      credentials: "include",
      ...init,
      headers,
    });

    if (resposta.status === NAO_AUTORIZADO) {
      await this.avisarSeSessaoPerdida(resposta);
    }

    return resposta;
  }

  /**
   * Registra quem reage a uma sessão que caiu no meio do uso (qualquer
   * requisição com 401 `SessaoInvalidaException`). Devolve o cancelamento.
   */
  aoPerderSessao(ouvinte: OuvinteSessaoPerdida): () => void {
    this.ouvintesSessaoPerdida.add(ouvinte);
    return () => {
      this.ouvintesSessaoPerdida.delete(ouvinte);
    };
  }

  private async avisarSeSessaoPerdida(resposta: Response): Promise<void> {
    const corpo: unknown = await resposta
      .clone()
      .json()
      .catch(() => null);
    const codigo =
      typeof corpo === "object" && corpo !== null && "codigo" in corpo
        ? corpo.codigo
        : null;
    if (codigo === CODIGO_SESSAO_INVALIDA) {
      this.ouvintesSessaoPerdida.forEach((ouvinte) => {
        ouvinte();
      });
    }
  }
}

export const requisicaoService = new RequisicaoService(import.meta.env.VITE_API_URL ?? "");
