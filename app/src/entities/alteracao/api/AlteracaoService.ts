import { requisicaoService } from "@/shared/api";

/** As rotas de `/alteracoes`. Qualquer resposta não-ok vira `Error`. */
export class AlteracaoService {
  /**
   * `POST /alteracoes/:id/desfazer`: devolve o banco ao estado anterior à
   * alteração (só a última pode ser desfeita; senão a API responde 409). Não
   * devolve tarefa: quem desfaz recarrega a grade e a produtividade.
   */
  async desfazer(id: number): Promise<void> {
    const res = await requisicaoService.fetch(
      `/alteracoes/${String(id)}/desfazer`,
      { method: "POST" },
    );
    if (!res.ok) {
      throw new Error("Não foi possível desfazer.");
    }
  }
}

export const alteracaoService = new AlteracaoService();
