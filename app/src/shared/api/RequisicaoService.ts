/**
 * Código que a API devolve, com 401, numa rota protegida quando a sessão
 * expirou ou não vale mais. O login recusado (`NaoAutorizadoException`) e a
 * consulta `GET /sessao` (`SemSessaoException`) usam outros códigos, de
 * propósito: só este derruba a sessão em uso.
 */
const CODIGO_SESSAO_INVALIDA = "SessaoInvalidaException";
const NAO_AUTORIZADO = 401;

/**
 * O que falta, e onde, quando o app sobe sem `VITE_API_PORTA`: vai para o
 * console e para a tela de login. Não há porta padrão de propósito.
 */
export const AVISO_SEM_PORTA_DA_API =
  "Falta VITE_API_PORTA no app/.env.development: ponha nele a porta da API (o PORT do api/.env.development) e reinicie o app.";

type OuvinteSessaoPerdida = () => void;

/**
 * O endereço da API: o host da página, na porta `VITE_API_PORTA`. A mesma
 * cópia em execução serve o PC (`localhost`) e o celular (o host da tailnet),
 * e o protocolo acompanha a página (HTTPS no `tailscale serve --https`).
 * Sem a porta, `null`.
 */
function enderecoDaApi(
  porta: string | undefined,
  pagina: Pick<Location, "protocol" | "hostname">,
): string | null {
  if (porta === undefined || porta.trim() === "") {
    return null;
  }
  return `${pagina.protocol}//${pagina.hostname}:${porta.trim()}`;
}

export class RequisicaoService {
  private readonly baseURL: string | null;
  private readonly ouvintesSessaoPerdida = new Set<OuvinteSessaoPerdida>();

  /** `null` quando o app não sabe onde está a API: toda requisição falha. */
  constructor(baseURL: string | null) {
    this.baseURL = baseURL === null ? null : baseURL.replace(/\/$/, "");
  }

  /** Falso quando o app subiu sem `VITE_API_PORTA` (o login avisa). */
  get temEndereco(): boolean {
    return this.baseURL !== null;
  }

  async fetch(caminho: string, init: RequestInit = {}): Promise<Response> {
    if (this.baseURL === null) {
      throw new Error(AVISO_SEM_PORTA_DA_API);
    }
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

const portaDaApi: unknown = import.meta.env.VITE_API_PORTA;
const enderecoDestaPagina = enderecoDaApi(
  typeof portaDaApi === "string" ? portaDaApi : undefined,
  window.location,
);
if (enderecoDestaPagina === null) {
  console.error(AVISO_SEM_PORTA_DA_API);
}

export const requisicaoService = new RequisicaoService(enderecoDestaPagina);
