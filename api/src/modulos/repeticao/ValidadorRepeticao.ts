import { z } from "zod";
import { INTERVALO_REPETICAO_MAXIMO, OCORRENCIAS_MAXIMAS } from "../../config/constantes.js";
import { parsearEntrada } from "../../validacao/entrada.js";
import { type DataCivil, ehDataCivil } from "../data-civil/DataCivil.js";

/**
 * A repeticao estruturada (design 8.3), como viaja na fronteira HTTP. O dia do
 * mes da mensal "diaDoMes", o dia da semana da mensal "diaDaSemana" e o dia e o
 * mes da anual nao estao aqui: vem da data de inicio da serie.
 */

const MENSAGEM_CAMPO_EXTRA = "campo nao permitido nesta frequencia";

const intervalo = z
  .number({ error: "intervalo deve ser um numero" })
  .int({ error: "intervalo deve ser um numero inteiro" })
  .min(1, { error: `intervalo deve ser de 1 a ${INTERVALO_REPETICAO_MAXIMO}` })
  .max(INTERVALO_REPETICAO_MAXIMO, {
    error: `intervalo deve ser de 1 a ${INTERVALO_REPETICAO_MAXIMO}`,
  });

const MENSAGEM_TERMINO = "termino deve ser nunca, em ou apos";
const MENSAGEM_OCORRENCIAS = `ocorrencias deve ser um inteiro de 1 a ${OCORRENCIAS_MAXIMAS}`;

const termino = z.discriminatedUnion(
  "tipo",
  [
    z.strictObject({ tipo: z.literal("nunca") }, { error: MENSAGEM_TERMINO }),
    z.strictObject(
      {
        tipo: z.literal("em"),
        data: z.custom<DataCivil>((v) => typeof v === "string" && ehDataCivil(v), {
          error: "data do termino deve ser uma data AAAA-MM-DD valida",
        }),
      },
      { error: MENSAGEM_TERMINO },
    ),
    z.strictObject(
      {
        tipo: z.literal("apos"),
        ocorrencias: z
          .number({ error: MENSAGEM_OCORRENCIAS })
          .int({ error: MENSAGEM_OCORRENCIAS })
          .min(1, { error: MENSAGEM_OCORRENCIAS })
          .max(OCORRENCIAS_MAXIMAS, { error: MENSAGEM_OCORRENCIAS }),
      },
      { error: MENSAGEM_TERMINO },
    ),
  ],
  { error: MENSAGEM_TERMINO },
);

const MENSAGEM_DIA_SEMANA = "cada dia da semana deve ser um inteiro de 0 a 6";

const diasSemana = z
  .array(
    z
      .number({ error: MENSAGEM_DIA_SEMANA })
      .int({ error: MENSAGEM_DIA_SEMANA })
      .min(0, { error: MENSAGEM_DIA_SEMANA })
      .max(6, { error: MENSAGEM_DIA_SEMANA }),
    { error: "diasSemana deve ser uma lista" },
  )
  .min(1, { error: "diasSemana nao pode ser vazio" })
  .refine((dias) => new Set(dias).size === dias.length, {
    error: "diasSemana nao pode repetir dias",
  });

const MENSAGEM_MENSAL = "mensal deve ser diaDoMes ou diaDaSemana";
const MENSAGEM_ORDINAL = "ordinal deve ser 1, 2, 3, 4 ou -1";

const mensal = z.discriminatedUnion(
  "tipo",
  [
    z.strictObject({ tipo: z.literal("diaDoMes") }, { error: MENSAGEM_MENSAL }),
    z.strictObject(
      {
        tipo: z.literal("diaDaSemana"),
        ordinal: z.union(
          [z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(-1)],
          { error: MENSAGEM_ORDINAL },
        ),
      },
      { error: MENSAGEM_MENSAL },
    ),
  ],
  { error: MENSAGEM_MENSAL },
);

/** Mensagem do objeto: campo de outra frequencia ou entrada que nao e objeto. */
function erroDoObjeto(issue: { code: string }): string {
  return issue.code === "unrecognized_keys" ? MENSAGEM_CAMPO_EXTRA : "repeticao deve ser um objeto";
}

export const esquemaRepeticao = z.discriminatedUnion(
  "frequencia",
  [
    z.strictObject({ frequencia: z.literal("diaria"), intervalo, termino }, { error: erroDoObjeto }),
    z.strictObject(
      { frequencia: z.literal("semanal"), intervalo, diasSemana, termino },
      { error: erroDoObjeto },
    ),
    z.strictObject(
      { frequencia: z.literal("mensal"), intervalo, mensal, termino },
      { error: erroDoObjeto },
    ),
    z.strictObject({ frequencia: z.literal("anual"), intervalo, termino }, { error: erroDoObjeto }),
  ],
  {
    // Objeto com frequencia desconhecida, ou entrada que nem e objeto.
    error: (issue) =>
      typeof issue.input === "object" && issue.input !== null
        ? "frequencia deve ser diaria, semanal, mensal ou anual"
        : "repeticao deve ser um objeto",
  },
);

export type Repeticao = z.infer<typeof esquemaRepeticao>;

export class ValidadorRepeticao {
  validar(brutos: unknown): Repeticao {
    return parsearEntrada(esquemaRepeticao, brutos);
  }
}
