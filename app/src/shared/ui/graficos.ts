import type { ChartConfig } from "@/shared/shadcn/chart";

/**
 * Os dados dos gráficos de `shared/ui` (`GraficoPizza`, `GraficoBarras` e
 * `LegendaDoGrafico`), sem nada da Agenda: quem os usa já traz os nomes, as
 * cores (valores CSS, como `var(--categoria-verde)`) e os textos prontos. Os
 * componentes não somam nem dividem nada: ângulos e alturas ficam com o
 * Recharts.
 */

/** Uma série das barras, ou um item da legenda: a chave, o nome e a cor. */
export type SerieDoGrafico = {
  chave: string;
  nome: string;
  /** Um valor CSS de cor, que pode seguir o tema (`var(...)`). */
  cor: string;
};

/**
 * Uma fatia da pizza: a área é o `valor`, e o `rotulo` é o nome acessível
 * dela e o texto do tooltip ("Saúde: 40 pontos, 35%"). A fatia de valor
 * zero não aparece.
 */
export type FatiaDoGrafico = SerieDoGrafico & {
  valor: number;
  rotulo: string;
};

/** Um segmento de uma coluna: a série, a altura e o nome acessível (e o tooltip). */
export type SegmentoDoGrafico = {
  serie: string;
  valor: number;
  rotulo: string;
};

/**
 * Uma coluna das barras: o rótulo no eixo ("dom 4") e os segmentos que ela
 * tem, empilhados na ordem das séries. Série sem segmento na coluna, ou com
 * valor zero, não aparece nela.
 */
export type ColunaDoGrafico = {
  chave: string;
  rotulo: string;
  segmentos: readonly SegmentoDoGrafico[];
};

/** Um item da legenda: a cor ao lado do nome e, se houver, o valor. */
export type ItemDaLegenda = SerieDoGrafico & { valor?: string };

/**
 * O vão entre as fatias e entre os segmentos empilhados, na cor da
 * superfície onde o gráfico está (o contorno de cada marca). Medida visual,
 * da skill de gráficos.
 */
export const LARGURA_DO_VAO = 2;

/** Gráfico sem séries no `ChartConfig` do shadcn: as cores vão em cada marca. */
export const SEM_CONFIGURACAO: ChartConfig = {};
