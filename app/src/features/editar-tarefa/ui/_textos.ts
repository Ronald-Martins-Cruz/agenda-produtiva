import { descreverRepeticao, type FrequenciaRepeticao } from "@/entities/tarefa";
import type { DataCivil } from "@/shared/lib/data-civil";

import { repeticaoDaPersonalizada, type OpcaoMensal } from "../model";

/** O primeiro item do seletor de repetição: a tarefa avulsa. */
export const NAO_SE_REPETE = "Não se repete";
/** O último item do seletor: abre o diálogo "Repetição personalizada". */
export const PERSONALIZAR = "Personalizar…";
export const ERRO_AO_SALVAR = "Não foi possível salvar a tarefa.";
export const ERRO_AO_CARREGAR = "Não foi possível carregar a tarefa.";
/** No lugar da repetição, na tarefa agendada de um item do backlog (fase 49). */
export const SEM_REPETICAO_NO_BACKLOG = "Tarefas do backlog não se repetem.";

/** A unidade do "Repetir a cada", no singular e no plural. */
export const UNIDADES: Record<FrequenciaRepeticao, readonly [string, string]> = {
  diaria: ["dia", "dias"],
  semanal: ["semana", "semanas"],
  mensal: ["mês", "meses"],
  anual: ["ano", "anos"],
};

/** Os dias da semana do Personalizar (0 = domingo), com a inicial à vista. */
export const DIAS_DA_SEMANA: readonly { nome: string; inicial: string }[] = [
  { nome: "domingo", inicial: "D" },
  { nome: "segunda-feira", inicial: "S" },
  { nome: "terça-feira", inicial: "T" },
  { nome: "quarta-feira", inicial: "Q" },
  { nome: "quinta-feira", inicial: "Q" },
  { nome: "sexta-feira", inicial: "S" },
  { nome: "sábado", inicial: "S" },
];

/** "Mensal no dia 6", "Mensal na primeira terça-feira", "Mensal na última terça-feira". */
export function textoDaOpcaoMensal(opcao: OpcaoMensal, data: DataCivil): string {
  const regra = repeticaoDaPersonalizada(
    {
      intervalo: "1",
      frequencia: "mensal",
      diasSemana: [],
      mensal: opcao,
      termino: "nunca",
      dataTermino: data,
      ocorrencias: "",
    },
    data,
  );
  return regra === null ? "" : descreverRepeticao(regra, data);
}
