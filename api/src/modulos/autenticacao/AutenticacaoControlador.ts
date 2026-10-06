import { type GestorCookie } from "../../infraestrutura/GestorCookie.js";
import {
  type Requisicao,
  type Resposta,
} from "../../infraestrutura/http.js";
import { type GestorAutenticacao } from "./GestorAutenticacao.js";

export class AutenticacaoControlador {
  constructor(
    private readonly gestorAutenticacao: GestorAutenticacao,
    private readonly gestorCookie: GestorCookie,
  ) {}

  async login(req: Requisicao, res: Resposta): Promise<Resposta> {
    const { token, usuario } = await this.gestorAutenticacao.login(req.body);
    this.gestorCookie.definirCookieSessao(res, token);

    // O token vai apenas no cookie httpOnly; devolve-lo tambem no corpo o
    // exporia ao JavaScript da pagina e anularia a protecao.
    return res.json({ usuario });
  }

  async sessao(req: Requisicao, res: Resposta): Promise<Resposta> {
    const token = this.gestorCookie.obterCookieSessao(req);
    const { usuario } = await this.gestorAutenticacao.sessao(token);

    return res.json({ usuario });
  }

  logout(_req: Requisicao, res: Resposta): Resposta {
    this.gestorCookie.limparCookieSessao(res);

    return res.status(204).send();
  }
}
