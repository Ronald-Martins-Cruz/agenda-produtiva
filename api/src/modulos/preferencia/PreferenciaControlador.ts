import { SessaoInvalidaException } from "../../excecoes/SessaoInvalidaException.js";
import { type RequisicaoAutenticada } from "../../infraestrutura/AutenticacaoMiddleware.js";
import { type Resposta } from "../../infraestrutura/http.js";
import { type GestorPreferencia } from "./GestorPreferencia.js";

/**
 * Adaptador HTTP das preferencias. Rotas protegidas pelo autenticador: valem
 * sempre para o usuario da sessao.
 */
export class PreferenciaControlador {
  constructor(private readonly gestorPreferencia: GestorPreferencia) {}

  async buscar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const preferencias = await this.gestorPreferencia.buscar(
      this.usuarioId(req),
    );

    return res.json(preferencias);
  }

  async editar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const preferencias = await this.gestorPreferencia.editar(
      this.usuarioId(req),
      req.body,
    );

    return res.json(preferencias);
  }

  // Defesa em profundidade, como nas categorias: sem o dono nao ha como
  // filtrar por usuario.
  private usuarioId(req: RequisicaoAutenticada): number {
    if (req.usuarioIdAutenticado === undefined) {
      throw new SessaoInvalidaException();
    }

    return req.usuarioIdAutenticado;
  }
}
