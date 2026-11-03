import type { DataCivil } from "@/shared/lib/data-civil";

import type { MedidaMeta } from "./definicaoDaMeta";

/**
 * O corpo do `POST /metas?hoje` (handoff 54): o alvo (`categoriaId` nulo é
 * todas as tarefas), a medida e o valor na unidade gravada (percentual, vezes
 * ou minutos). A semanal começa na semana de hoje, e a API dá o `de`; a fixa
 * leva o período.
 */
export type DadosNovaMeta =
  | { categoriaId: number | null; medida: MedidaMeta; periodo: "semanal"; valor: number }
  | {
      categoriaId: number | null;
      medida: MedidaMeta;
      periodo: "fixo";
      valor: number;
      de: DataCivil;
      ate: DataCivil;
    };

/**
 * O corpo do `PATCH /metas/:id?hoje`: na semanal, só o valor (vale da
 * semana de hoje em diante); na fixa, o valor e as datas. Alvo e medida não
 * se editam.
 */
export type MudancasMeta = { valor?: number; de?: DataCivil; ate?: DataCivil };
