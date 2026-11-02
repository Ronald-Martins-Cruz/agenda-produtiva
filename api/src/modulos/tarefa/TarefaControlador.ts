import { SessaoInvalidaException } from "../../excecoes/SessaoInvalidaException.js";
import { type RequisicaoAutenticada } from "../../infraestrutura/AutenticacaoMiddleware.js";
import { type Resposta } from "../../infraestrutura/http.js";
import { type GestorTarefa } from "./GestorTarefa.js";

/**
 * Adaptador HTTP das tarefas. Rotas protegidas pelo autenticador, que grava o
 * dono da sessao em `usuarioIdAutenticado`.
 */
export class TarefaControlador {
  constructor(private readonly gestorTarefa: GestorTarefa) {}

  async criar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const resultado = await this.gestorTarefa.criar(
      this.usuarioId(req),
      req.body,
    );

    return res.status(201).json(resultado);
  }

  async buscar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const tarefa = await this.gestorTarefa.buscarPorId(
      this.usuarioId(req),
      req.params,
    );

    return res.json({ tarefa });
  }

  async editar(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const resultado = await this.gestorTarefa.editar(
      this.usuarioId(req),
      req.params,
      req.body,
    );

    return res.json(resultado);
  }

  async definirConclusao(
    req: RequisicaoAutenticada,
    res: Resposta,
  ): Promise<Resposta> {
    const resultado = await this.gestorTarefa.definirConclusao(
      this.usuarioId(req),
      req.params,
      req.body,
    );

    return res.json(resultado);
  }

  async definirNaoFeita(
    req: RequisicaoAutenticada,
    res: Resposta,
  ): Promise<Resposta> {
    const resultado = await this.gestorTarefa.definirNaoFeita(
      this.usuarioId(req),
      req.params,
      req.body,
    );

    return res.json(resultado);
  }

  async definirTempoRealizado(
    req: RequisicaoAutenticada,
    res: Resposta,
  ): Promise<Resposta> {
    const resultado = await this.gestorTarefa.definirTempoRealizado(
      this.usuarioId(req),
      req.params,
      req.body,
    );

    return res.json(resultado);
  }

  async excluir(req: RequisicaoAutenticada, res: Resposta): Promise<Resposta> {
    const resultado = await this.gestorTarefa.excluir(
      this.usuarioId(req),
      req.params,
      req.query,
    );

    return res.json(resultado);
  }

  async listarOcorrencias(
    req: RequisicaoAutenticada,
    res: Resposta,
  ): Promise<Resposta> {
    const ocorrencias = await this.gestorTarefa.listarOcorrencias(
      this.usuarioId(req),
      req.query,
    );

    return res.json(ocorrencias);
  }

  // Defesa em profundidade: a rota sempre passa pelo autenticador, mas sem o
  // dono nao ha como filtrar por usuario, entao a falta dele e erro de sessao.
  private usuarioId(req: RequisicaoAutenticada): number {
    if (req.usuarioIdAutenticado === undefined) {
      throw new SessaoInvalidaException();
    }

    return req.usuarioIdAutenticado;
  }
}
