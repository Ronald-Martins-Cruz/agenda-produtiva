import { SessaoInvalidaException } from "../../excecoes/SessaoInvalidaException.js";
import { type RequisicaoAutenticada } from "../../infraestrutura/AutenticacaoMiddleware.js";
import { type Resposta } from "../../infraestrutura/http.js";
import { type GestorProdutividade } from "./GestorProdutividade.js";

/**
 * Adaptador HTTP da produtividade. Rotas protegidas pelo autenticador, que
 * grava o dono da sessao em `usuarioIdAutenticado`.
 */
export class ProdutividadeControlador {
  constructor(private readonly gestorProdutividade: GestorProdutividade) {}

  async doPeriodo(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const produtividade = await this.gestorProdutividade.doPeriodo(
      this.usuarioId(req),
      req.query,
    );

    return res.json(produtividade);
  }

  async dosDias(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const dias = await this.gestorProdutividade.dosDias(
      this.usuarioId(req),
      req.query,
    );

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
