import {
  type Requisicao,
  type Resposta,
} from "../../infraestrutura/http.js";
import { type GestorUsuario } from "./GestorUsuario.js";

export class UsuarioControlador {
  constructor(private readonly gestorUsuario: GestorUsuario) {}

  async cadastrar(req: Requisicao, res: Resposta): Promise<Resposta> {
    const usuario = await this.gestorUsuario.cadastrar(req.body);

    return res.status(201).json({ usuario });
  }

  async excluir(req: Requisicao, res: Resposta): Promise<Resposta> {
    await this.gestorUsuario.excluir(req.params);

    return res.status(204).send();
  }
}
