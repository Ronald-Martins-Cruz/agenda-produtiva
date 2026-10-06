import { type z, type ZodType } from "zod";
import { EntradaInvalidaException } from "../excecoes/EntradaInvalidaException.js";

export function parsearEntrada<S extends ZodType>(
  schema: S,
  dados: unknown,
): z.infer<S> {
  const resultado = schema.safeParse(dados);

  if (!resultado.success) {
    const mensagens = resultado.error.issues.map((issue) => {
      const caminho = issue.path.join(".");
      return caminho ? `${caminho}: ${issue.message}` : issue.message;
    });

    throw new EntradaInvalidaException(
      mensagens.length ? mensagens : "Entrada inválida",
    );
  }

  return resultado.data;
}
