import { SessaoInvalidaException } from "../../excecoes/SessaoInvalidaException.js";
import { type RequisicaoAutenticada } from "../../infraestrutura/AutenticacaoMiddleware.js";
import { type Resposta } from "../../infraestrutura/http.js";
import { type GestorAnalise } from "./GestorAnalise.js";

/**
 * Adaptador HTTP da Analise. Rotas protegidas pelo autenticador, que grava o
 * dono da sessao em `usuarioIdAutenticado`.
 */
export class AnaliseControlador {
  constructor(private readonly gestorAnalise: GestorAnalise) {}

  async doPeriodo(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const analise = await this.gestorAnalise.doPeriodo(this.usuarioId(req), req.query);

    return res.json(analise);
  }

  async dasFatias(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const fatias = await this.gestorAnalise.dasFatias(this.usuarioId(req), req.query);

    return res.json(fatias);
  }

  async dosDias(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const dias = await this.gestorAnalise.dosDias(this.usuarioId(req), req.query);

    return res.json(dias);
  }

  // Defesa em profundidade, como nas tarefas: sem o dono nao ha como filtrar.
  private usuarioId(req: RequisicaoAutenticada): number {
    if (req.usuarioIdAutenticado === undefined) {
      throw new SessaoInvalidaException();
    }

    return req.usuarioIdAutenticado;
  }
}
