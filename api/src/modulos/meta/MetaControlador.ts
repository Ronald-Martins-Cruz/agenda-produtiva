import { SessaoInvalidaException } from "../../excecoes/SessaoInvalidaException.js";
import { type RequisicaoAutenticada } from "../../infraestrutura/AutenticacaoMiddleware.js";
import { type Resposta } from "../../infraestrutura/http.js";
import { type GestorMeta } from "./GestorMeta.js";

/**
 * Adaptador HTTP das metas. Rotas protegidas pelo autenticador; nenhuma
 * responde `alteracaoId` (as metas nao tem desfazer).
 */
export class MetaControlador {
  constructor(private readonly gestorMeta: GestorMeta) {}

  async listar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const metas = await this.gestorMeta.listar(this.usuarioId(req), req.query);

    return res.json(metas);
  }

  async daSemana(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const metas = await this.gestorMeta.daSemana(this.usuarioId(req), req.query);

    return res.json(metas);
  }

  async criar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const meta = await this.gestorMeta.criar(this.usuarioId(req), req.query, req.body);

    return res.status(201).json(meta);
  }

  async editar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const meta = await this.gestorMeta.editar(
      this.usuarioId(req),
      req.params,
      req.query,
      req.body,
    );

    return res.json(meta);
  }

  async encerrar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const meta = await this.gestorMeta.encerrar(this.usuarioId(req), req.params, req.query);

    return res.json(meta);
  }

  async excluir(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    await this.gestorMeta.excluir(this.usuarioId(req), req.params);

    return res.status(204).send();
  }

  private usuarioId(req: RequisicaoAutenticada): number {
    if (req.usuarioIdAutenticado === undefined) {
      throw new SessaoInvalidaException();
    }

    return req.usuarioIdAutenticado;
  }
}
