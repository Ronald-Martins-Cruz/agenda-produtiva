import { z } from "zod";
import { parsearEntrada } from "../../validacao/entrada.js";
import { type DataCivil, ehDataCivil, ehHoraValida } from "../data-civil/DataCivil.js";
import {
  ocorrenciasSchema,
  STATUS_ENTRADA_INVALIDA,
} from "../tarefa/ValidadorTarefa.js";

const hoje: z.ZodType<DataCivil> = z
  .string({ error: "hoje deve ser uma data no formato AAAA-MM-DD" })
  .refine(ehDataCivil, {
    error: "hoje deve ser uma data valida no formato AAAA-MM-DD",
  });

// A hora do agora do navegador (restricao 3 do CLAUDE.md), `HH:mm`: com o
// `hoje`, diz o que ja terminou (design 4.1, 2). As metas usam a mesma.
export const horaDoAgora: z.ZodType<string> = z
  .string({ error: "hora deve ser um texto no formato HH:mm" })
  .refine(ehHoraValida, { error: "hora deve estar no formato HH:mm" });

// O agora do navegador: o dia e a hora. Pode cair fora do periodo.
export const agoraSchema = z.object({ hoje, hora: horaDoAgora });

// O periodo e o do GET /ocorrencias, com as mesmas regras e mensagens (de <= ate,
// no maximo PERIODO_MAXIMO_DIAS), mais o agora do navegador. A Analise (fase
// 29) consulta com o mesmo schema.
export const consultaProdutividadeSchema = z.intersection(ocorrenciasSchema, agoraSchema);

type ConsultaProdutividade = z.infer<typeof consultaProdutividadeSchema>;

export class ValidadorProdutividade {
  consulta(brutos: unknown): ConsultaProdutividade {
    return parsearEntrada(consultaProdutividadeSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }
}
