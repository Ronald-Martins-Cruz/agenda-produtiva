import { z } from "zod";
import {
  META_HORAS_MAXIMAS,
  META_VEZES_MAXIMA,
  PERIODO_MAXIMO_DIAS,
} from "../../config/constantes.js";
import { EntradaInvalidaException } from "../../excecoes/EntradaInvalidaException.js";
import { parsearEntrada } from "../../validacao/entrada.js";
import { type DataCivil, diasEntre, ehDataCivil } from "../data-civil/DataCivil.js";
import { horaDoAgora } from "../produtividade/ValidadorProdutividade.js";
import { MEDIDAS_META, type MedidaMeta, PERIODOS_META } from "./Meta.js";

export const STATUS_ENTRADA_INVALIDA = 422;

/** O percentual da produtividade vai de 1 a 100 (escopo v3.2 3.1). */
const PERCENTUAL_MAXIMO = 100;
const MINUTOS_NA_HORA = 60;
const VALOR_MINIMO = 1;

/** O maior valor de cada medida, na unidade gravada (as horas, em minutos). */
const VALOR_MAXIMO: Record<MedidaMeta, number> = {
  produtividade: PERCENTUAL_MAXIMO,
  vezes: META_VEZES_MAXIMA,
  horas: META_HORAS_MAXIMAS * MINUTOS_NA_HORA,
};

const faixaDoValor = (medida: MedidaMeta): string =>
  `valor deve ser entre ${String(VALOR_MINIMO)} e ${String(VALOR_MAXIMO[medida])}`;

const dentroDaFaixa = (medida: MedidaMeta, valor: number): boolean =>
  valor >= VALOR_MINIMO && valor <= VALOR_MAXIMO[medida];

const MENSAGEM_ORDEM_DAS_DATAS = "de deve ser anterior ou igual a ate";
const MENSAGEM_PERIODO_LONGO = `o periodo deve ter no maximo ${String(PERIODO_MAXIMO_DIAS)} dias`;
const soNaFixa = (campo: string): string => `so a meta de periodo fixo tem ${campo}`;
const obrigatorioNaFixa = (campo: string): string =>
  `${campo} e obrigatorio na meta de periodo fixo`;

/** O problema do periodo fixo (as duas pontas inclusas), ou `null`. */
function problemaDoPeriodo(de: DataCivil, ate: DataCivil): string | null {
  const dias = diasEntre(de, ate);
  if (dias < 0) {
    return MENSAGEM_ORDEM_DAS_DATAS;
  }
  return dias > PERIODO_MAXIMO_DIAS ? MENSAGEM_PERIODO_LONGO : null;
}

const data = (campo: string): z.ZodType<DataCivil> =>
  z
    .string({ error: `${campo} deve ser uma data no formato AAAA-MM-DD` })
    .refine(ehDataCivil, {
      error: `${campo} deve ser uma data valida no formato AAAA-MM-DD`,
    });

const valor = z
  .number({ error: "valor deve ser um numero" })
  .int({ error: "valor deve ser um numero inteiro" });

const categoriaId = z
  .number({ error: "categoriaId deve ser um numero ou nulo" })
  .int({ error: "categoriaId deve ser um numero inteiro" })
  .positive({ error: "categoriaId deve ser maior que zero" })
  .max(Number.MAX_SAFE_INTEGER, { error: "categoriaId deve ser um numero valido" })
  .nullable();

const medida = z.enum(MEDIDAS_META, {
  error: "medida deve ser produtividade, vezes ou horas",
});

const periodo = z.enum(PERIODOS_META, { error: "periodo deve ser semanal ou fixo" });

const criarMetaSchema = z
  .object(
    {
      categoriaId,
      medida,
      periodo,
      valor,
      de: data("de").optional(),
      ate: data("ate").optional(),
    },
    { error: "Dados da meta devem formar um objeto" },
  )
  .superRefine((dados, contexto) => {
    if (!dentroDaFaixa(dados.medida, dados.valor)) {
      contexto.addIssue({ code: "custom", path: ["valor"], message: faixaDoValor(dados.medida) });
    }

    // A semanal comeca na semana de hoje; a fixa tem as duas pontas.
    const naFixa = dados.periodo === "fixo";
    for (const campo of ["de", "ate"] as const) {
      if (!naFixa && dados[campo] !== undefined) {
        contexto.addIssue({ code: "custom", path: [campo], message: soNaFixa(campo) });
      }
      if (naFixa && dados[campo] === undefined) {
        contexto.addIssue({ code: "custom", path: [campo], message: obrigatorioNaFixa(campo) });
      }
    }

    // A data invalida ja tem a mensagem dela: o refine da data nao interrompe.
    const { de, ate } = dados;
    if (naFixa && de !== undefined && ate !== undefined && ehDataCivil(de) && ehDataCivil(ate)) {
      const problema = problemaDoPeriodo(de, ate);
      if (problema) {
        contexto.addIssue({ code: "custom", message: problema });
      }
    }
  });

// O alvo, a medida e o periodo nao se editam: manda-los e 422 (escopo v3.2
// 3.3). Na semanal, `de` e `ate` tambem nao (`soNaFixa`).
const editarMetaSchema = z.object(
  {
    valor: valor.optional(),
    de: data("de").optional(),
    ate: data("ate").optional(),
    categoriaId: z.undefined({ error: "o alvo da meta nao se edita" }).optional(),
    medida: z.undefined({ error: "a medida da meta nao se edita" }).optional(),
    periodo: z.undefined({ error: "o periodo da meta nao se edita" }).optional(),
  },
  { error: "Dados da meta devem formar um objeto" },
);

const parametrosMetaSchema = z.object(
  {
    id: z.coerce
      .number({ error: "id deve ser um numero" })
      .int({ error: "id deve ser um numero inteiro" })
      .positive({ error: "id deve ser maior que zero" })
      .max(Number.MAX_SAFE_INTEGER, { error: "id deve ser um numero valido" }),
  },
  { error: "Parametros da meta devem formar um objeto" },
);

// "Hoje" vem do navegador (restricao 3 do CLAUDE.md): a semana de criar, de
// mudar o valor e de encerrar a semanal.
const consultaComHojeSchema = z.object(
  { hoje: data("hoje") },
  { error: "Parametros de consulta devem formar um objeto" },
);

// O progresso (fase 57): os periodos se julgam pelo `hoje` do navegador, e
// contam as tarefas que ja terminaram em `hoje` e `hora` (design 4.1, 2).
const consultaComAgoraSchema = z.object(
  { hoje: data("hoje"), hora: horaDoAgora },
  { error: "Parametros de consulta devem formar um objeto" },
);

// O painel "Metas da semana" (fase 57): a semana que contem `data`, julgada
// com o agora do navegador.
const consultaDaSemanaSchema = z.object(
  { data: data("data"), hoje: data("hoje"), hora: horaDoAgora },
  { error: "Parametros de consulta devem formar um objeto" },
);

const periodoFixoSchema = z
  .object({ de: data("de"), ate: data("ate") })
  .superRefine(({ de, ate }, contexto) => {
    const problema = problemaDoPeriodo(de, ate);
    if (problema) {
      contexto.addIssue({ code: "custom", message: problema });
    }
  });

type DadosCriarMetaEntrada = z.infer<typeof criarMetaSchema>;
type DadosEditarMeta = z.infer<typeof editarMetaSchema>;
type ParametrosMeta = z.infer<typeof parametrosMetaSchema>;
type ConsultaComHoje = z.infer<typeof consultaComHojeSchema>;
type ConsultaComAgora = z.infer<typeof consultaComAgoraSchema>;
type ConsultaDaSemana = z.infer<typeof consultaDaSemanaSchema>;

export class ValidadorMeta {
  criar(brutos: unknown): DadosCriarMetaEntrada {
    return parsearEntrada(criarMetaSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  editar(brutos: unknown): DadosEditarMeta {
    return parsearEntrada(editarMetaSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  parametros(brutos: unknown): ParametrosMeta {
    return parsearEntrada(parametrosMetaSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  comHoje(brutos: unknown): ConsultaComHoje {
    return parsearEntrada(consultaComHojeSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  comAgora(brutos: unknown): ConsultaComAgora {
    return parsearEntrada(consultaComAgoraSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  daSemana(brutos: unknown): ConsultaDaSemana {
    return parsearEntrada(consultaDaSemanaSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  /** O valor editado, na faixa da medida que a meta ja tem. */
  valorDaMedida(medidaDaMeta: MedidaMeta, valorNovo: number): number {
    const schema = z.object({
      valor: valor.refine((v) => dentroDaFaixa(medidaDaMeta, v), {
        error: faixaDoValor(medidaDaMeta),
      }),
    });
    return parsearEntrada(schema, { valor: valorNovo }, STATUS_ENTRADA_INVALIDA).valor;
  }

  /** As datas da fixa depois da edicao: o pedido sobre o que estava guardado. */
  periodoFixo(de: DataCivil, ate: DataCivil): { de: DataCivil; ate: DataCivil } {
    return parsearEntrada(periodoFixoSchema, { de, ate }, STATUS_ENTRADA_INVALIDA);
  }

  /** Na semanal, o corpo do PATCH so tem `valor`. */
  semDatas(dados: DadosEditarMeta): void {
    const mensagens = (["de", "ate"] as const)
      .filter((campo) => dados[campo] !== undefined)
      .map((campo) => `${campo}: ${soNaFixa(campo)}`);
    if (mensagens.length > 0) {
      throw new EntradaInvalidaException(mensagens, STATUS_ENTRADA_INVALIDA);
    }
  }
}
