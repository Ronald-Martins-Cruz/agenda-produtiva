import { type z, type ZodType } from "zod";
import { EntradaInvalidaException } from "../excecoes/EntradaInvalidaException.js";

/**
 * `status` e o HTTP da falha: 400 por padrao (usuario e autenticacao); o
 * dominio de tarefas passa 422.
 */
export function parsearEntrada<S extends ZodType>(
  schema: S,
  dados: unknown,
  status?: number,
): z.infer<S> {
  const resultado = schema.safeParse(dados);

  if (!resultado.success) {
    const mensagens = resultado.error.issues.map((issue) => {
      const caminho = issue.path.join(".");
      return caminho ? `${caminho}: ${issue.message}` : issue.message;
    });

    throw new EntradaInvalidaException(
      mensagens.length ? mensagens : "Entrada inválida",
      status,
    );
  }

  return resultado.data;
}
