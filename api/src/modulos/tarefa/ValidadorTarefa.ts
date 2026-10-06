import { z } from "zod";
import {
  DESCRICAO_MAXIMA,
  PERIODO_MAXIMO_DIAS,
  PESO_MAXIMO,
  PESO_MINIMO,
  PESO_PADRAO,
  TITULO_MAXIMO,
} from "../../config/constantes.js";
import { parsearEntrada } from "../../validacao/entrada.js";
import {
  type DataCivil,
  diasEntre,
  ehDataCivil,
  ehHoraValida,
} from "../data-civil/DataCivil.js";

// Toda falha de validacao de tarefa responde 422 (a validacao de usuario e
// autenticacao, de outras fases, continua em 400).
const STATUS_ENTRADA_INVALIDA = 422;

// Campos compartilhados por criar e editar. A fase 04 troca `repeticao`
// (hoje recusada) pelo schema estruturado do design 8.3.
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

const dataValida = (nome: string): z.ZodType<DataCivil> =>
  z
    .string({ error: `${nome} deve ser uma data no formato AAAA-MM-DD` })
    .refine(ehDataCivil, {
      error: `${nome} deve ser uma data valida no formato AAAA-MM-DD`,
      abort: true,
    });

const hora = z
  .string({ error: "hora deve ser um texto no formato HH:mm" })
  .refine(ehHoraValida, { error: "hora deve estar no formato HH:mm" })
  .nullable();

const peso = z
  .number({ error: "peso deve ser um numero" })
  .int({ error: "peso deve ser um numero inteiro" })
  .min(PESO_MINIMO, {
    error: `peso deve ser no minimo ${String(PESO_MINIMO)}`,
  })
  .max(PESO_MAXIMO, {
    error: `peso deve ser no maximo ${String(PESO_MAXIMO)}`,
  });

const repeticaoNaoSuportada = z
  .never({ error: "repetição ainda não suportada" })
  .optional();

const criarTarefaSchema = z.object(
  {
    titulo,
    descricao: descricao.default(""),
    data: dataValida("data"),
    hora: hora.default(null),
    peso: peso.default(PESO_PADRAO),
    repeticao: repeticaoNaoSuportada,
  },
  { error: "Dados da tarefa devem formar um objeto" },
);

const editarTarefaSchema = z.object(
  {
    titulo: titulo.optional(),
    descricao: descricao.optional(),
    data: dataValida("data").optional(),
    hora: hora.optional(),
    peso: peso.optional(),
    repeticao: repeticaoNaoSuportada,
  },
  { error: "Dados da tarefa devem formar um objeto" },
);

const parametrosTarefaSchema = z.object(
  {
    id: z.coerce
      .number({ error: "id deve ser um numero" })
      .int({ error: "id deve ser um numero inteiro" })
      .positive({ error: "id deve ser maior que zero" })
      .max(Number.MAX_SAFE_INTEGER, { error: "id deve ser um numero valido" }),
  },
  { error: "Parametros da tarefa devem formar um objeto" },
);

const conclusaoSchema = z.object(
  {
    concluida: z.boolean({ error: "concluida deve ser verdadeiro ou falso" }),
  },
  { error: "Dados da conclusao devem formar um objeto" },
);

const ocorrenciasSchema = z
  .object(
    {
      de: dataValida("de"),
      ate: dataValida("ate"),
    },
    { error: "Filtros das ocorrencias devem formar um objeto" },
  )
  .refine(({ de, ate }) => diasEntre(de, ate) >= 0, {
    error: "de deve ser anterior ou igual a ate",
  })
  .refine(({ de, ate }) => diasEntre(de, ate) <= PERIODO_MAXIMO_DIAS, {
    error: `o periodo deve ter no maximo ${String(PERIODO_MAXIMO_DIAS)} dias`,
  });

type DadosCriarTarefa = Omit<
  z.infer<typeof criarTarefaSchema>,
  "repeticao"
>;
type DadosEditarTarefa = Omit<
  z.infer<typeof editarTarefaSchema>,
  "repeticao"
>;
type ParametrosTarefa = z.infer<typeof parametrosTarefaSchema>;
type DadosConclusao = z.infer<typeof conclusaoSchema>;
type FiltroOcorrencias = z.infer<typeof ocorrenciasSchema>;

export class ValidadorTarefa {
  criar(brutos: unknown): DadosCriarTarefa {
    return parsearEntrada(criarTarefaSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  parametros(brutos: unknown): ParametrosTarefa {
    return parsearEntrada(
      parametrosTarefaSchema,
      brutos,
      STATUS_ENTRADA_INVALIDA,
    );
  }

  editar(brutos: unknown): DadosEditarTarefa {
    return parsearEntrada(editarTarefaSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  conclusao(brutos: unknown): DadosConclusao {
    return parsearEntrada(conclusaoSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  ocorrencias(brutos: unknown): FiltroOcorrencias {
    return parsearEntrada(ocorrenciasSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }
}
