import { SessaoInvalidaException } from "../../excecoes/SessaoInvalidaException.js";
import { type RequisicaoAutenticada } from "../../infraestrutura/AutenticacaoMiddleware.js";
import { type Resposta } from "../../infraestrutura/http.js";
import { type GestorCategoria } from "./GestorCategoria.js";

/**
 * Adaptador HTTP das categorias. Rotas protegidas pelo autenticador, que grava
 * o dono da sessao em `usuarioIdAutenticado`.
 */
export class CategoriaControlador {
  constructor(private readonly gestorCategoria: GestorCategoria) {}

  async listar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const categorias = await this.gestorCategoria.listar(this.usuarioId(req));

    return res.json(categorias);
  }

  async criar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const categoria = await this.gestorCategoria.criar(
      this.usuarioId(req),
      req.body,
    );

    return res.status(201).json(categoria);
  }

  async editar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const categoria = await this.gestorCategoria.editar(
      this.usuarioId(req),
      req.params,
      req.body,
    );

    return res.json(categoria);
  }

  async excluir(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    await this.gestorCategoria.excluir(this.usuarioId(req), req.params);

    return res.status(204).send();
  }

  // Defesa em profundidade, como nas tarefas: sem o dono nao ha como filtrar
  // por usuario.
  private usuarioId(req: RequisicaoAutenticada): number {
    if (req.usuarioIdAutenticado === undefined) {
      throw new SessaoInvalidaException();
    }

    return req.usuarioIdAutenticado;
  }
}
