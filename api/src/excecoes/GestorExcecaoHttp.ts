import { ExcecaoHttp } from "./ExcecaoHttp.js";

type EventoLogErroHttp = "erro_http" | "erro_inesperado";

type ClassificacaoErroHttp =
  | {
      status: number;
      codigoPublico: string;
      mensagensPublicas: string[];
      deveRegistrarLog: true;
      eventoLog: EventoLogErroHttp;
    }
  | {
      status: number;
      codigoPublico: string;
      mensagensPublicas: string[];
      deveRegistrarLog: false;
      eventoLog?: undefined;
    };

export class GestorExcecaoHttp {
  classificarErroHttp(error: unknown): ClassificacaoErroHttp {
    if (error instanceof ExcecaoHttp) {
      if (error.status >= 500) {
        return {
          status: error.status,
          codigoPublico: error.name,
          mensagensPublicas: error.mensagens,
          deveRegistrarLog: true,
          eventoLog: "erro_http",
        };
      }

      return {
        status: error.status,
        codigoPublico: error.name,
        mensagensPublicas: error.mensagens,
        deveRegistrarLog: false,
      };
    }

    return {
      status: 500,
      codigoPublico: "ErroInesperado",
      mensagensPublicas: ["Erro inesperado"],
      deveRegistrarLog: true,
      eventoLog: "erro_inesperado",
    };
  }
}
