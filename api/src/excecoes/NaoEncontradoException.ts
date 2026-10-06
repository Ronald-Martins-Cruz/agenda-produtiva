import { ExcecaoHttp } from "./ExcecaoHttp.js";

export class NaoEncontradoException extends ExcecaoHttp {

  constructor(message = "Não encontrado", status = 404) {
    super(message, status);
    this.name = "NaoEncontradoException";
  }
}
