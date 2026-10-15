import { z } from "zod";
import { parsearEntrada } from "../../validacao/entrada.js";
import { type MudancasPreferencias, VISOES } from "./Preferencias.js";

// Como nos outros modulos da agenda, entrada que nao vale responde 422.
const STATUS_ENTRADA_INVALIDA = 422;

const MENSAGEM_NAO_OBJETO = "Preferencias devem formar um objeto";

/** O objeto recusa o que nao e objeto e, por ser estrito, o campo que nao existe. */
function erroDoObjeto(issue: { code: string; keys?: string[] }): string {
  return issue.code === "unrecognized_keys"
    ? `campo desconhecido: ${(issue.keys ?? []).join(", ")}`
    : MENSAGEM_NAO_OBJETO;
}

// So os campos que mudam; o ausente fica como esta. Campo desconhecido e erro,
// e nao silencio: uma preferencia com o nome errado nao seria gravada.
const editarPreferenciasSchema = z.strictObject(
  {
    visaoInicial: z
      .enum(VISOES, { error: "visaoInicial deve ser dia, semana ou mes" })
      .optional(),
  },
  { error: erroDoObjeto },
);

export class ValidadorPreferencia {
  editar(brutos: unknown): MudancasPreferencias {
    return parsearEntrada(
      editarPreferenciasSchema,
      brutos,
      STATUS_ENTRADA_INVALIDA,
    );
  }
}
