import { z } from "zod";
import { parsearEntrada } from "../../validacao/entrada.js";

const cadastrarUsuarioSchema = z.object(
  {
    nome: z
      .string({ error: "nome deve ser um texto" })
      .trim()
      .min(1, { error: "nome nao pode ser vazio" })
      .max(160, { error: "nome deve ter no maximo 160 caracteres" }),
    email: z
      .string({ error: "email deve ser um texto" })
      .trim()
      .min(1, { error: "email nao pode ser vazio" })
      .max(254, { error: "email deve ter no maximo 254 caracteres" })
      .email({ error: "email deve ser valido" })
      .toLowerCase(),
    // Minimo maior que o do login (que aceita qualquer senha nao vazia): aqui a
    // senha esta sendo definida, entao a regra de forca se aplica; no login, ela
    // so e conferida contra o hash ja gravado.
    senha: z
      .string({ error: "senha deve ser um texto" })
      .min(8, { error: "senha deve ter no minimo 8 caracteres" })
      .max(1024, { error: "senha deve ter no maximo 1024 caracteres" }),
  },
  { error: "Dados do usuario devem formar um objeto" },
);

const excluirUsuarioSchema = z.object(
  {
    id: z.coerce
      .number({ error: "id deve ser um numero" })
      .int({ error: "id deve ser um numero inteiro" })
      .positive({ error: "id deve ser maior que zero" }),
  },
  { error: "Parametros da exclusao devem formar um objeto" },
);

type DadosCadastroUsuario = z.infer<typeof cadastrarUsuarioSchema>;
type ParametrosExcluirUsuario = z.infer<typeof excluirUsuarioSchema>;

export class ValidadorUsuario {
  cadastrar(brutos: unknown): DadosCadastroUsuario {
    return parsearEntrada(cadastrarUsuarioSchema, brutos);
  }

  excluir(brutos: unknown): ParametrosExcluirUsuario {
    return parsearEntrada(excluirUsuarioSchema, brutos);
  }
}
