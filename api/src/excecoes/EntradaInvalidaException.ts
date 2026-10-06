import { ExcecaoHttp } from "./ExcecaoHttp.js";

export class EntradaInvalidaException extends ExcecaoHttp {


  constructor(mensagens: string | string[] = "Entrada inválida", status = 400) {
    super(mensagens, status);
    this.name = "EntradaInvalidaException";
  }
}
