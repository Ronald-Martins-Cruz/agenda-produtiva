import { SessaoInvalidaException } from "../../excecoes/SessaoInvalidaException.js";
import { type RequisicaoAutenticada } from "../../infraestrutura/AutenticacaoMiddleware.js";
import { type Resposta } from "../../infraestrutura/http.js";
import { type GestorAlteracao } from "./GestorAlteracao.js";

/**
 * Adaptador HTTP do desfazer. Rota protegida pelo autenticador, que grava o
 * dono da sessao em `usuarioIdAutenticado`.
 */
export class AlteracaoControlador {
  constructor(private readonly gestorAlteracao: GestorAlteracao) {}

  async desfazer(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const resultado = await this.gestorAlteracao.desfazer(
      this.usuarioId(req),
      req.params,
    );

    return res.json(resultado);
  }

  // Defesa em profundidade, como no `TarefaControlador`.
  private usuarioId(req: RequisicaoAutenticada): number {
    if (req.usuarioIdAutenticado === undefined) {
      throw new SessaoInvalidaException();
    }

    return req.usuarioIdAutenticado;
  }
}
