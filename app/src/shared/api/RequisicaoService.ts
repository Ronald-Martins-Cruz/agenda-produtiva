export class RequisicaoService {
  private readonly baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL.replace(/\/$/, "");
  }

  fetch(caminho: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);

    if (init.body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    return fetch(`${this.baseURL}${caminho}`, {
      credentials: "include",
      ...init,
      headers,
    });
  }
}

export const requisicaoService = new RequisicaoService(import.meta.env.VITE_API_URL ?? "");
