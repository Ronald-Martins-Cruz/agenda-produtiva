import type { DataCivil } from "@/shared/lib/data-civil";

import type { Analise } from "../model";

/** O que `useAnalise` devolve. */
export type ValorAnalise = {
  /**
   * A Análise do período, como a API a devolveu. `null` enquanto carrega e
   * quando a carga falhou: nunca a de outro período.
   */
  analise: Analise | null;
  /** Ainda não chegou nada do período. */
  carregando: boolean;
  /** A última carga do período falhou. */
  falhou: boolean;
  /** O período e o "hoje" que a carga levou à API (as fatias usam os mesmos). */
  de: DataCivil;
  ate: DataCivil;
  hoje: DataCivil;
  /** A `versao` do provedor: as fatias recarregam junto com a Análise. */
  versao: number;
};
