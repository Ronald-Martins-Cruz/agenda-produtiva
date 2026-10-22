import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  XAxis,
  YAxis,
  type BarShapeProps,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/shared/shadcn/chart";
import { cn } from "@/shared/lib/tailwind";

import { LinhaDaDica } from "./_LinhaDaDica";
import { linhasDasBarras } from "./_linhasDasBarras";
import {
  LARGURA_DO_VAO,
  SEM_CONFIGURACAO,
  type ColunaDoGrafico,
  type SerieDoGrafico,
} from "./graficos";

type PropsGraficoBarras = {
  /** As séries, empilhadas nesta ordem, de baixo para cima. */
  series: readonly SerieDoGrafico[];
  /** As colunas, da esquerda para a direita. */
  colunas: readonly ColunaDoGrafico[];
  /** A cor da superfície onde as barras estão: é a do vão entre os segmentos. */
  superficie: string;
  /** O texto de cada marca do eixo vertical (os valores são inteiros). */
  formatarMarca: (valor: number) => string;
  /** Com ele, cada segmento é um `button` que o chama com a série dele. */
  aoClicar?: ((serie: string) => void) | undefined;
  className?: string | undefined;
};

/** A espessura máxima de uma coluna (medida visual, da skill de gráficos). */
const ESPESSURA_MAXIMA = 24;
const LARGURA_DO_EIXO = 48;
const PILHA = "pilha";

/**
 * Barras empilhadas sobre o `Chart` do shadcn (Recharts), puras: uma coluna
 * por item de `colunas`, com o rótulo embaixo, e os segmentos de cada série
 * empilhados nela, cada um com a cor da série e um nome acessível
 * ("Carreira, dom 4: 20 pontos"), que é também o texto do tooltip ao passar
 * o mouse. O segmento tem o papel `img`, ou `button` quando há `aoClicar`
 * (sem teclado: CLAUDE.md). Segmento de valor zero não aparece. Eixo
 * vertical com marcas inteiras e linhas de grade discretas; sem animação; a
 * legenda fica fora, em texto (`LegendaDoGrafico`). As alturas ficam com o
 * Recharts: aqui nada se soma.
 */
export function GraficoBarras({
  series,
  colunas,
  superficie,
  formatarMarca,
  aoClicar,
  className,
}: PropsGraficoBarras) {
  const { linhas, chaveDaSerie, rotuloDoSegmento } = linhasDasBarras(
    series,
    colunas,
  );
  const papel = aoClicar === undefined ? "img" : "button";

  return (
    <ChartContainer
      config={SEM_CONFIGURACAO}
      className={cn("aspect-auto h-64 w-full", className)}
    >
      <BarChart data={linhas}>
        <CartesianGrid vertical={false} stroke="var(--linha)" />
        <XAxis
          dataKey="rotulo"
          tickLine={false}
          axisLine={{ stroke: "var(--linha)" }}
        />
        <YAxis
          allowDecimals={false}
          tickFormatter={formatarMarca}
          tickLine={false}
          axisLine={false}
          width={LARGURA_DO_EIXO}
        />
        <ChartTooltip
          shared={false}
          cursor={false}
          isAnimationActive={false}
          content={
            <ChartTooltipContent
              hideLabel
              formatter={(_valor, serie, item) => {
                const texto = rotuloDoSegmento(item.payload, String(serie));
                const cor = series.find((uma) => uma.chave === String(serie))?.cor;
                return texto === null || cor === undefined ? null : (
                  <LinhaDaDica cor={cor} texto={texto} />
                );
              }}
            />
          }
        />
        {series.map((serie) => (
          <Bar
            key={serie.chave}
            dataKey={chaveDaSerie(serie.chave)}
            name={serie.chave}
            stackId={PILHA}
            fill={serie.cor}
            stroke={superficie}
            strokeWidth={LARGURA_DO_VAO}
            maxBarSize={ESPESSURA_MAXIMA}
            isAnimationActive={false}
            onClick={() => {
              aoClicar?.(serie.chave);
            }}
            shape={(retangulo: BarShapeProps) => (
              <Rectangle
                {...retangulo}
                aria-label={
                  rotuloDoSegmento(retangulo.payload, serie.chave) ?? undefined
                }
                role={papel}
                cursor={aoClicar === undefined ? undefined : "pointer"}
              />
            )}
          />
        ))}
      </BarChart>
    </ChartContainer>
  );
}
