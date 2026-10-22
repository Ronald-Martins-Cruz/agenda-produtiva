import { z } from "zod";
import { parsearEntrada } from "../../validacao/entrada.js";

const loginSchema = z.object(
  {
    email: z
      .string({ error: "email deve ser um texto" })
      .trim()
      .min(1, { error: "email nao pode ser vazio" })
      .max(254, { error: "email deve ter no maximo 254 caracteres" })
      // Como checagem, e nao como base: o formato vale depois do `trim`.
      .check(z.email({ error: "email deve ser valido" }))
      .toLowerCase(),
    senha: z
      .string({ error: "senha deve ser um texto" })
      .min(1, { error: "senha nao pode ser vazia" })
      .max(1024, { error: "senha deve ter no maximo 1024 caracteres" }),
  },
  { error: "Credenciais devem formar um objeto" },
);

type CredenciaisLogin = z.infer<typeof loginSchema>;

export class ValidadorAutenticacao {
  login(brutos: unknown): CredenciaisLogin {
    return parsearEntrada(loginSchema, brutos);
  }
}
