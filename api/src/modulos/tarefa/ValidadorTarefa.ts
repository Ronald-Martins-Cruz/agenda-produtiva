import { z } from "zod";
import {
  DESCRICAO_MAXIMA,
  DURACAO_MAXIMA_MINUTOS,
  PERIODO_MAXIMO_DIAS,
  PESO_CASAS_DECIMAIS,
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
import { esquemaRepeticao } from "../repeticao/ValidadorRepeticao.js";

// Toda falha de validacao de tarefa responde 422 (a validacao de usuario e
// autenticacao, de outras fases, continua em 400). O gestor usa o mesmo nas
// regras que dependem da tarefa (escopo e dataOriginal).
export const STATUS_ENTRADA_INVALIDA = 422;

// Campos compartilhados por criar e editar, inclusive a repeticao
// estruturada (design 8.3).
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

// O termino (design 2). Ausente = o padrao na criacao e a duracao de antes na
// edicao; as regras que dependem da hora (existir com ela, ser diferente dela)
// ficam com o gestor, que conhece a tarefa (`resolverHorario`).
const horaFim = z
  .string({ error: "horaFim deve ser um texto no formato HH:mm" })
  .refine(ehHoraValida, { error: "horaFim deve estar no formato HH:mm" })
  .nullable();

// A duracao da de dia inteiro (fase 53), de 1 min a `DURACAO_MAXIMA_MINUTOS`
// (23 h 59), como a da tarefa com hora (o termino diferente da hora, dando a
// volta no dia). Ausente = a que `resolverHorario` decide; nula = sem duracao.
// So existir sem hora fica com o gestor, que conhece a tarefa.
const duracaoMinutos = z
  .number({ error: "duracaoMinutos deve ser um numero" })
  .int({ error: "duracaoMinutos deve ser um numero inteiro" })
  .positive({ error: "duracaoMinutos deve ser maior que zero" })
  .max(DURACAO_MAXIMA_MINUTOS, {
    error: `duracaoMinutos deve ser no maximo ${String(DURACAO_MAXIMA_MINUTOS)}`,
  })
  .nullable();

function temAteCasasDecimais(valor: number, casas: number): boolean {
  const texto = valor.toString();
  if (texto.includes("e") || texto.includes("E")) {
    const [mantissa = "", expTexto = "0"] = texto.split(/[eE]/);
    const parteDecimal = mantissa.split(".")[1] ?? "";
    return parteDecimal.length - Number(expTexto) <= casas;
  }
  const parteDecimal = texto.split(".")[1];
  return parteDecimal === undefined || parteDecimal.length <= casas;
}

export const esquemaPeso = z
  .number({ error: "peso deve ser um numero" })
  .positive({ error: "peso deve ser maior que zero" })
  .refine((valor) => temAteCasasDecimais(valor, PESO_CASAS_DECIMAIS), {
    error: `peso deve ter no maximo ${String(PESO_CASAS_DECIMAIS)} casas decimais`,
  });

const peso = esquemaPeso;

// A categoria ou subcategoria, obrigatoria em toda tarefa (fase 27). Aqui so o
// formato: existir, ser do usuario e nao estar arquivada, o gestor decide. No
// POST, ausente ou nula e 422; no PATCH, ausente nao muda e nula e 422.
const categoriaId = z
  .number({
    error: (issue) => {
      if (issue.input === undefined) {
        return "categoriaId e obrigatorio";
      }
      return issue.input === null
        ? "categoriaId deve ser o id de uma categoria"
        : "categoriaId deve ser um numero";
    },
  })
  .int({ error: "categoriaId deve ser um numero inteiro" })
  .positive({ error: "categoriaId deve ser maior que zero" })
  .max(Number.MAX_SAFE_INTEGER, { error: "categoriaId deve ser um numero valido" });

// "esta", "seguintes" ou "todas" (design 3.1), no PATCH e no DELETE de uma
// repetida.
const escopo = z.enum(["esta", "seguintes", "todas"], {
  error: "escopo deve ser esta, seguintes ou todas",
});

const criarTarefaSchema = z.object(
  {
    titulo,
    descricao: descricao.default(""),
    data: dataValida("data"),
    hora: hora.default(null),
    horaFim: horaFim.optional(),
    duracaoMinutos: duracaoMinutos.optional(),
    peso: peso.default(PESO_PADRAO),
    categoriaId,
    repeticao: esquemaRepeticao.nullable().default(null),
  },
  { error: "Dados da tarefa devem formar um objeto" },
);

const editarTarefaSchema = z.object(
  {
    titulo: titulo.optional(),
    descricao: descricao.optional(),
    data: dataValida("data").optional(),
    hora: hora.optional(),
    horaFim: horaFim.optional(),
    duracaoMinutos: duracaoMinutos.optional(),
    peso: peso.optional(),
    // Ausente = nao muda.
    categoriaId: categoriaId.optional(),
    // Ausente = nao muda; nula = tira a repeticao; objeto = a repeticao nova.
    repeticao: esquemaRepeticao.nullable().optional(),
    // Obrigatorios na repetida e proibidos na avulsa: o gestor decide.
    escopo: escopo.optional(),
    dataOriginal: dataValida("dataOriginal").optional(),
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
    // Obrigatoria na repetida e proibida na avulsa: quem decide e o gestor,
    // que conhece a tarefa.
    dataOriginal: dataValida("dataOriginal").optional(),
  },
  { error: "Dados da conclusao devem formar um objeto" },
);

// O "Nao fiz" (fase 33), como a conclusao: a `dataOriginal` segue a mesma
// regra, decidida pelo gestor.
const naoFeitaSchema = z.object(
  {
    naoFeita: z.boolean({ error: "naoFeita deve ser verdadeiro ou falso" }),
    dataOriginal: dataValida("dataOriginal").optional(),
  },
  { error: "Dados do nao fiz devem formar um objeto" },
);

// O tempo realizado (fase 55): de 1 min a `DURACAO_MAXIMA_MINUTOS`, como a
// duracao; nulo volta ao planejado. A `dataOriginal` segue a regra da
// conclusao, e ser da concluida com duracao fica com o gestor.
const tempoRealizadoSchema = z.object(
  {
    minutos: z
      .number({ error: "minutos deve ser um numero ou nulo" })
      .int({ error: "minutos deve ser um numero inteiro" })
      .positive({ error: "minutos deve ser maior que zero" })
      .max(DURACAO_MAXIMA_MINUTOS, {
        error: `minutos deve ser no maximo ${String(DURACAO_MAXIMA_MINUTOS)}`,
      })
      .nullable(),
    dataOriginal: dataValida("dataOriginal").optional(),
  },
  { error: "Dados do tempo realizado devem formar um objeto" },
);

// O agendar de um item do backlog (v3.1, fase 47): os campos da tarefa nova
// que o item nao da, com as regras do POST. Sem `peso` e `categoriaId`, valem
// os do item; o horario segue `resolverHorario`, como na criacao.
const agendamentoSchema = z.object(
  {
    data: dataValida("data"),
    hora: hora.default(null),
    horaFim: horaFim.optional(),
    duracaoMinutos: duracaoMinutos.optional(),
    peso: peso.optional(),
    categoriaId: categoriaId.optional(),
  },
  { error: "Dados do agendamento devem formar um objeto" },
);

// Query string do DELETE. Obrigatorios na repetida e proibidos na avulsa (o
// gestor decide).
const exclusaoSchema = z.object(
  {
    escopo: escopo.optional(),
    dataOriginal: dataValida("dataOriginal").optional(),
  },
  { error: "Parametros da exclusao devem formar um objeto" },
);

export const ocorrenciasSchema = z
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

type DadosCriarTarefa = z.infer<typeof criarTarefaSchema>;
export type DadosEditarTarefa = z.infer<typeof editarTarefaSchema>;
type ParametrosTarefa = z.infer<typeof parametrosTarefaSchema>;
type DadosConclusao = z.infer<typeof conclusaoSchema>;
type DadosNaoFeita = z.infer<typeof naoFeitaSchema>;
type DadosTempoRealizado = z.infer<typeof tempoRealizadoSchema>;
type DadosExclusao = z.infer<typeof exclusaoSchema>;
export type DadosAgendamento = z.infer<typeof agendamentoSchema>;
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

  naoFeita(brutos: unknown): DadosNaoFeita {
    return parsearEntrada(naoFeitaSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  tempoRealizado(brutos: unknown): DadosTempoRealizado {
    return parsearEntrada(tempoRealizadoSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  agendamento(brutos: unknown): DadosAgendamento {
    return parsearEntrada(agendamentoSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  exclusao(brutos: unknown): DadosExclusao {
    return parsearEntrada(exclusaoSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  ocorrencias(brutos: unknown): FiltroOcorrencias {
    return parsearEntrada(ocorrenciasSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }
}
