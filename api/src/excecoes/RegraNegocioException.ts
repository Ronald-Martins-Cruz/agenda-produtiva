import { ExcecaoHttp } from "./ExcecaoHttp.js";

export class RegraNegocioException extends ExcecaoHttp {

  constructor(message = "Operação não permitida pela regra de negócio", status = 409) {
    super(message, status);
    this.name = "RegraNegocioException";
  }
}
