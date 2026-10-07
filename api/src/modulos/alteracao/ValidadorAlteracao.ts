import { z } from "zod";
import { parsearEntrada } from "../../validacao/entrada.js";

// Como nas tarefas, a validacao do desfazer responde 422.
const STATUS_ENTRADA_INVALIDA = 422;

const parametrosAlteracaoSchema = z.object(
  {
    id: z.coerce
      .number({ error: "id deve ser um numero" })
      .int({ error: "id deve ser um numero inteiro" })
      .positive({ error: "id deve ser maior que zero" })
      .max(Number.MAX_SAFE_INTEGER, { error: "id deve ser um numero valido" }),
  },
  { error: "Parametros da alteracao devem formar um objeto" },
);

type ParametrosAlteracao = z.infer<typeof parametrosAlteracaoSchema>;

export class ValidadorAlteracao {
  parametros(brutos: unknown): ParametrosAlteracao {
    return parsearEntrada(
      parametrosAlteracaoSchema,
      brutos,
      STATUS_ENTRADA_INVALIDA,
    );
  }
}
