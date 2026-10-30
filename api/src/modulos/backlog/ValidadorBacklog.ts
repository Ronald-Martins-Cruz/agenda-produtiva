import { z } from "zod";
import {
  DESCRICAO_MAXIMA,
  PESO_MAXIMO,
  PESO_MINIMO,
  PESO_PADRAO,
  TITULO_MAXIMO,
} from "../../config/constantes.js";
import { parsearEntrada } from "../../validacao/entrada.js";
import { type DataCivil, ehDataCivil } from "../data-civil/DataCivil.js";

const STATUS_ENTRADA_INVALIDA = 422;

const titulo = z
  .string({ error: "titulo deve ser um texto" })
  .trim()
  .min(1, { error: "titulo nao pode ser vazio" })
  .max(TITULO_MAXIMO, {
    error: `titulo deve ter no maximo ${String(TITULO_MAXIMO)} caracteres`,
  });

const descricao = z
  .string({ error: "descricao deve ser um texto" })
  .max(DESCRICAO_MAXIMA, {
    error: `descricao deve ter no maximo ${String(DESCRICAO_MAXIMA)} caracteres`,
  });

const peso = z
  .number({ error: "peso deve ser um numero" })
  .int({ error: "peso deve ser um numero inteiro" })
  .min(PESO_MINIMO, { error: `peso deve ser entre ${String(PESO_MINIMO)} e ${String(PESO_MAXIMO)}` })
  .max(PESO_MAXIMO, { error: `peso deve ser entre ${String(PESO_MINIMO)} e ${String(PESO_MAXIMO)}` });

const categoriaId = z
  .number({ error: "categoriaId deve ser um numero" })
  .int({ error: "categoriaId deve ser um numero inteiro" })
  .positive({ error: "categoriaId deve ser maior que zero" })
  .max(Number.MAX_SAFE_INTEGER, { error: "categoriaId deve ser um numero valido" });

const id = z.coerce
  .number({ error: "id deve ser um numero" })
  .int({ error: "id deve ser um numero inteiro" })
  .positive({ error: "id deve ser maior que zero" })
  .max(Number.MAX_SAFE_INTEGER, { error: "id deve ser um numero valido" });

const criarItemBacklogSchema = z.object(
  {
    titulo,
    descricao: descricao.optional().default(""),
    peso: peso.optional().default(PESO_PADRAO),
    categoriaId,
  },
  { error: "Dados do item devem formar um objeto" },
);

const editarItemBacklogSchema = z.object(
  {
    titulo: titulo.optional(),
    descricao: descricao.optional(),
    peso: peso.optional(),
    categoriaId: categoriaId.optional(),
  },
  { error: "Dados do item devem formar um objeto" },
);

const parametrosItemBacklogSchema = z.object(
  {
    id,
  },
  { error: "Parametros do item devem formar um objeto" },
);

const itemReordenacaoSchema = z.object({
  id: z
    .number({ error: "id deve ser um numero" })
    .int({ error: "id deve ser um numero inteiro" })
    .positive({ error: "id deve ser maior que zero" }),
  categoriaId: z
    .number({ error: "categoriaId deve ser um numero" })
    .int({ error: "categoriaId deve ser um numero inteiro" })
    .positive({ error: "categoriaId deve ser maior que zero" }),
  ordem: z
    .number({ error: "ordem deve ser um numero" })
    .int({ error: "ordem deve ser um numero inteiro" })
    .min(0, { error: "ordem deve ser maior ou igual a zero" }),
});

const reordenarBacklogSchema = z.object(
  {
    itens: z
      .array(itemReordenacaoSchema, { error: "itens deve ser uma lista" }),
  },
  { error: "Dados de reordenacao devem formar um objeto" },
);

const booleanoOpcional = z.preprocess((val) => {
  if (typeof val === "string") {
    const limpo = val.trim().toLowerCase();
    if (limpo === "true" || limpo === "1") return true;
    if (limpo === "false" || limpo === "0") return false;
  }
  return val;
}, z.boolean({ error: "deve ser verdadeiro ou falso" }).optional());

// "Hoje" vem do navegador (restricao 3 do CLAUDE.md), com as mensagens da
// produtividade.
const hoje: z.ZodType<DataCivil> = z
  .string({ error: "hoje deve ser uma data no formato AAAA-MM-DD" })
  .refine(ehDataCivil, {
    error: "hoje deve ser uma data valida no formato AAAA-MM-DD",
  });

const listarBacklogSchema = z.object(
  {
    incluirConcluidos: booleanoOpcional,
    incluirDescartados: booleanoOpcional,
    // Com ele, cada item traz a situacao do agendamento (fase 47).
    hoje: hoje.optional(),
  },
  { error: "Parametros de consulta devem formar um objeto" },
);

const consultaComHojeSchema = z.object(
  { hoje },
  { error: "Parametros de consulta devem formar um objeto" },
);

type DadosCriarItemBacklogEntrada = z.infer<typeof criarItemBacklogSchema>;
type DadosEditarItemBacklogEntrada = z.infer<typeof editarItemBacklogSchema>;
type ParametrosItemBacklog = z.infer<typeof parametrosItemBacklogSchema>;
type DadosReordenarBacklog = z.infer<typeof reordenarBacklogSchema>;
type ConsultaListarBacklog = z.infer<typeof listarBacklogSchema>;
type ConsultaComHoje = z.infer<typeof consultaComHojeSchema>;

export class ValidadorBacklog {
  criar(brutos: unknown): DadosCriarItemBacklogEntrada {
    return parsearEntrada(criarItemBacklogSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  editar(brutos: unknown): DadosEditarItemBacklogEntrada {
    return parsearEntrada(editarItemBacklogSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  parametros(brutos: unknown): ParametrosItemBacklog {
    return parsearEntrada(parametrosItemBacklogSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  reordenar(brutos: unknown): DadosReordenarBacklog {
    return parsearEntrada(reordenarBacklogSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  listar(brutos: unknown): ConsultaListarBacklog {
    return parsearEntrada(listarBacklogSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  /** O `hoje` obrigatorio dos detalhes, do "Concluir" e do reagendar. */
  comHoje(brutos: unknown): ConsultaComHoje {
    return parsearEntrada(consultaComHojeSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }
}
