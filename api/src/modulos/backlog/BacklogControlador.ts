import { SessaoInvalidaException } from "../../excecoes/SessaoInvalidaException.js";
import { type RequisicaoAutenticada } from "../../infraestrutura/AutenticacaoMiddleware.js";
import { type Resposta } from "../../infraestrutura/http.js";
import { type GestorBacklog } from "./GestorBacklog.js";

/**
 * Adaptador HTTP para endpoints de Backlog.
 * Rotas protegidas pelo autenticador.
 */
export class BacklogControlador {
  constructor(private readonly gestorBacklog: GestorBacklog) {}

  async listar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const colunas = await this.gestorBacklog.listar(
      this.usuarioId(req),
      req.query,
    );

    return res.json(colunas);
  }

  async criar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const item = await this.gestorBacklog.criar(this.usuarioId(req), req.body);

    return res.status(201).json(item);
  }

  async editar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const item = await this.gestorBacklog.editar(
      this.usuarioId(req),
      req.params,
      req.body,
    );

    return res.json(item);
  }

  async reordenar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    await this.gestorBacklog.reordenar(this.usuarioId(req), req.body);

    return res.status(204).send();
  }

  async descartar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const item = await this.gestorBacklog.descartar(
      this.usuarioId(req),
      req.params,
    );

    return res.json(item);
  }

  async restaurar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const item = await this.gestorBacklog.restaurar(
      this.usuarioId(req),
      req.params,
    );

    return res.json(item);
  }

  async excluir(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const resultado = await this.gestorBacklog.excluir(
      this.usuarioId(req),
      req.params,
    );

    return res.json(resultado);
  }

  async detalhar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const detalhes = await this.gestorBacklog.detalhar(
      this.usuarioId(req),
      req.params,
      req.query,
    );

    return res.json(detalhes);
  }

  async agendar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const resultado = await this.gestorBacklog.agendar(
      this.usuarioId(req),
      req.params,
      req.body,
    );

    return res.status(201).json(resultado);
  }

  async concluir(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const resultado = await this.gestorBacklog.concluir(
      this.usuarioId(req),
      req.params,
      req.query,
    );

    return res.json(resultado);
  }

  async reagendarAtrasada(
    req: RequisicaoAutenticada,
    res: Resposta,
  ): Promise<Resposta> {
    const resultado = await this.gestorBacklog.reagendarAtrasada(
      this.usuarioId(req),
      req.params,
      req.query,
      req.body,
    );

    return res.status(201).json(resultado);
  }

  private usuarioId(req: RequisicaoAutenticada): number {
    if (req.usuarioIdAutenticado === undefined) {
      throw new SessaoInvalidaException();
    }

    return req.usuarioIdAutenticado;
  }
}
