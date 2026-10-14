import { z } from "zod";
import { parsearEntrada } from "../../validacao/entrada.js";
import { type DataCivil, ehDataCivil } from "../data-civil/DataCivil.js";
import {
  ocorrenciasSchema,
  STATUS_ENTRADA_INVALIDA,
} from "../tarefa/ValidadorTarefa.js";

const hoje: z.ZodType<DataCivil> = z
  .string({ error: "hoje deve ser uma data no formato AAAA-MM-DD" })
  .refine(ehDataCivil, {
    error: "hoje deve ser uma data valida no formato AAAA-MM-DD",
  });

// O periodo e o do GET /ocorrencias, com as mesmas regras e mensagens (de <= ate,
// no maximo PERIODO_MAXIMO_DIAS). `hoje` vem do navegador e pode cair fora dele.
// A Analise (fase 29) consulta com o mesmo schema.
export const consultaProdutividadeSchema = z.intersection(ocorrenciasSchema, z.object({ hoje }));

type ConsultaProdutividade = z.infer<typeof consultaProdutividadeSchema>;

export class ValidadorProdutividade {
  consulta(brutos: unknown): ConsultaProdutividade {
    return parsearEntrada(consultaProdutividadeSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }
}
