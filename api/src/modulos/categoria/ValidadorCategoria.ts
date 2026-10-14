import { z } from "zod";
import {
  NOME_CATEGORIA_MAXIMO,
  PALETA_CATEGORIAS,
} from "../../config/constantes.js";
import { parsearEntrada } from "../../validacao/entrada.js";

// Como nas tarefas, entrada que nao vale em estado nenhum responde 422. O
// gestor usa o mesmo nas regras que dependem do nivel da categoria (cor numa
// subcategoria, paiId numa categoria).
export const STATUS_ENTRADA_INVALIDA = 422;

export const MENSAGEM_SUBCATEGORIA_SEM_COR = "a subcategoria nao tem cor";
export const MENSAGEM_CATEGORIA_NAO_VIRA_SUBCATEGORIA =
  "a categoria nao vira subcategoria";
const MENSAGEM_CATEGORIA_PRECISA_DE_COR = "a categoria precisa de uma cor";
// `paiId: null` (a forma em que o GET mostra a categoria) nao move nada: vale
// para a categoria e para a subcategoria.
const MENSAGEM_PAI_NULO = "paiId deve ser o id de uma categoria";

const nome = z
  .string({ error: "nome deve ser um texto" })
  .trim()
  .min(1, { error: "nome nao pode ser vazio" })
  .max(NOME_CATEGORIA_MAXIMO, {
    error: `nome deve ter no maximo ${String(NOME_CATEGORIA_MAXIMO)} caracteres`,
  });

const cor = z.enum(PALETA_CATEGORIAS, {
  error: "cor deve ser uma das cores da paleta",
});

// No corpo, o `paiId` nao passa por coercao: so o `id` da rota chega como
// texto.
const paiId = z
  .number({
    error: (issue) =>
      issue.input === null
        ? MENSAGEM_PAI_NULO
        : "paiId deve ser um numero",
  })
  .int({ error: "paiId deve ser um numero inteiro" })
  .positive({ error: "paiId deve ser maior que zero" })
  .max(Number.MAX_SAFE_INTEGER, { error: "paiId deve ser um numero valido" });

// `{ nome, cor }` cria uma categoria; `{ nome, paiId }`, uma subcategoria.
// `paiId: null` e `cor: null` valem como ausentes, a forma em que o GET mostra.
const criarCategoriaSchema = z
  .object(
    {
      nome,
      cor: cor.nullable().default(null),
      paiId: paiId.nullable().default(null),
    },
    { error: "Dados da categoria devem formar um objeto" },
  )
  .superRefine((dados, contexto) => {
    if (dados.paiId !== null && dados.cor !== null) {
      contexto.addIssue({
        code: "custom",
        path: ["cor"],
        message: MENSAGEM_SUBCATEGORIA_SEM_COR,
      });
    }

    if (dados.paiId === null && dados.cor === null) {
      contexto.addIssue({
        code: "custom",
        path: ["cor"],
        message: MENSAGEM_CATEGORIA_PRECISA_DE_COR,
      });
    }
  });

// Ausente = nao muda. `paiId` move a subcategoria; `arquivada` arquiva ou
// desarquiva. Cor numa subcategoria e paiId numa categoria: o gestor decide,
// porque so ele conhece o nivel.
const editarCategoriaSchema = z.object(
  {
    nome: nome.optional(),
    cor: cor.optional(),
    paiId: paiId.optional(),
    arquivada: z
      .boolean({ error: "arquivada deve ser verdadeiro ou falso" })
      .optional(),
  },
  { error: "Dados da categoria devem formar um objeto" },
);

const parametrosCategoriaSchema = z.object(
  {
    id: z.coerce
      .number({ error: "id deve ser um numero" })
      .int({ error: "id deve ser um numero inteiro" })
      .positive({ error: "id deve ser maior que zero" })
      .max(Number.MAX_SAFE_INTEGER, { error: "id deve ser um numero valido" }),
  },
  { error: "Parametros da categoria devem formar um objeto" },
);

type DadosCriarCategoria = z.infer<typeof criarCategoriaSchema>;
export type DadosEditarCategoria = z.infer<typeof editarCategoriaSchema>;
type ParametrosCategoria = z.infer<typeof parametrosCategoriaSchema>;

export class ValidadorCategoria {
  criar(brutos: unknown): DadosCriarCategoria {
    return parsearEntrada(
      criarCategoriaSchema,
      brutos,
      STATUS_ENTRADA_INVALIDA,
    );
  }

  editar(brutos: unknown): DadosEditarCategoria {
    return parsearEntrada(
      editarCategoriaSchema,
      brutos,
      STATUS_ENTRADA_INVALIDA,
    );
  }

  parametros(brutos: unknown): ParametrosCategoria {
    return parsearEntrada(
      parametrosCategoriaSchema,
      brutos,
      STATUS_ENTRADA_INVALIDA,
    );
  }
}
