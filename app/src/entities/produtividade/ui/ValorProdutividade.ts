import type { DataCivil } from "@/shared/lib/data-civil";

import type { Produtividade, ProdutividadeDoDia } from "../model";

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
  /** Os dias até hoje que contam, por data (o % de cada dia nas grades). */
  dias: ReadonlyMap<DataCivil, ProdutividadeDoDia>;
  /** O "hoje" do navegador, que toda chamada leva à API. */
  hoje: DataCivil;
  /**
   * Muda a cada `recarregar` das ocorrências: quem tem a própria carga
   * (a calculadora) a refaz quando ele muda.
   */
  versao: number;
};
