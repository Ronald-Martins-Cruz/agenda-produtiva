import { ExcecaoHttp } from "./ExcecaoHttp.js";

export class RepositorioException extends ExcecaoHttp {
  constructor(
    message = "Erro de repositório",
    readonly erroOriginal?: unknown,
    status = 500,
  ) {
    super(message, status, { cause: erroOriginal });
    this.name = "RepositorioException";
  }
}
