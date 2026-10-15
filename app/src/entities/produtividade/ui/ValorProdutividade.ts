import type { DataCivil } from "@/shared/lib/data-civil";

import type { CargaDoDia, Produtividade, ProdutividadeDoDia } from "../model";

/** O que `useProdutividade` devolve. */
export type ValorProdutividade = {
  /**
   * A produtividade do período exibido (a do cabeçalho e a do painel), como
   * a API a devolveu. `null` enquanto carrega e quando a carga falhou: nunca
   * o número de outro período.
   */
  periodo: Produtividade | null;
  /** Ainda não chegou nada do período exibido. */
  carregando: boolean;
  /** A última carga do período exibido falhou. */
  falhou: boolean;
  /**
   * Os dias até hoje que contam, por data (o % de cada dia nas grades).
   * Vazio quando o provedor não pede os dias (a Análise).
   */
  dias: ReadonlyMap<DataCivil, ProdutividadeDoDia>;
  /**
   * A carga planejada de cada dia com alguma tarefa, por data (o cabeçalho
   * das colunas do Dia e da Semana). Vazia quando o provedor não pede a
   * carga (o Mês e a Análise).
   */
  carga: ReadonlyMap<DataCivil, CargaDoDia>;
};
