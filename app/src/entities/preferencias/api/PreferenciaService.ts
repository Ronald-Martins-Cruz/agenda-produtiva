import { requisicaoService } from "@/shared/api";

import { Preferencias, type MudancasPreferencias } from "../model";

/**
 * As rotas de `/preferencias` (fase 37). Sem desfazer e sem `alteracaoId`:
 * quem salva chama `usePreferencias().recarregar()` depois. Qualquer
 * resposta não-ok vira `Error`; o 401 de sessão já foi tratado pelo
 * `requisicaoService`.
 */
export class PreferenciaService {
  /** `GET /preferencias`: as preferências inteiras, com os padrões onde nada foi salvo. */
  async buscar(signal?: AbortSignal): Promise<Preferencias> {
    const res = await requisicaoService.fetch("/preferencias", {
      signal: signal ?? null,
    });
    if (!res.ok) {
      throw new Error("Não foi possível carregar as preferências.");
    }
    return Preferencias.deObjeto(await res.json());
  }

  /** `PATCH /preferencias`: grava só o que muda e devolve as preferências inteiras. */
  async salvar(mudancas: MudancasPreferencias): Promise<Preferencias> {
    const res = await requisicaoService.fetch("/preferencias", {
      method: "PATCH",
      body: JSON.stringify(mudancas),
    });
    if (!res.ok) {
      throw new Error("Não foi possível salvar as preferências.");
    }
    return Preferencias.deObjeto(await res.json());
  }
}

export const preferenciaService = new PreferenciaService();
