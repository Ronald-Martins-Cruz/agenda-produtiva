import { ExcecaoHttp } from "./ExcecaoHttp.js";

export class NaoAutorizadoException extends ExcecaoHttp {

  constructor(message = "Requisição não autorizada", status = 401) {
    super(message, status);
    this.name = "NaoAutorizadoException";
  }
}
