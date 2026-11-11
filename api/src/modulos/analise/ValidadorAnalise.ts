import { z } from "zod";
import { parsearEntrada } from "../../validacao/entrada.js";
import {
  agoraSchema,
  consultaProdutividadeSchema,
} from "../produtividade/ValidadorProdutividade.js";
import {
  ocorrenciasSchema,
  STATUS_ENTRADA_INVALIDA,
} from "../tarefa/ValidadorTarefa.js";

// A Analise usa o periodo da produtividade, com as mesmas regras e mensagens
// (de <= ate, no maximo PERIODO_MAXIMO_DIAS, e o agora do navegador: `hoje` e
// `hora`). As fatias tambem levam o agora: o concluido delas e so o que ja
// terminou, como o da tabela.
const categoria = z.coerce
  .number({ error: "categoria deve ser um numero" })
  .int({ error: "categoria deve ser um numero inteiro" })
  .positive({ error: "categoria deve ser maior que zero" })
  .max(Number.MAX_SAFE_INTEGER, { error: "categoria deve ser um numero valido" })
  .optional();

const fatiasSchema = z.intersection(ocorrenciasSchema, agoraSchema.extend({ categoria }));

type ConsultaAnalise = z.infer<typeof consultaProdutividadeSchema>;
type ConsultaFatias = z.infer<typeof fatiasSchema>;
type ConsultaDias = z.infer<typeof ocorrenciasSchema>;

export class ValidadorAnalise {
  consulta(brutos: unknown): ConsultaAnalise {
    return parsearEntrada(consultaProdutividadeSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  fatias(brutos: unknown): ConsultaFatias {
    return parsearEntrada(fatiasSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }

  /** A carga dos dias: so o periodo, sem `hoje` (o planejado nao depende dele). */
  dias(brutos: unknown): ConsultaDias {
    return parsearEntrada(ocorrenciasSchema, brutos, STATUS_ENTRADA_INVALIDA);
  }
}
