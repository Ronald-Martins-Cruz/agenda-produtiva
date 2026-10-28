import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  XAxis,
  YAxis,
  type BarShapeProps,
} from "recharts";

import { useLayoutCompacto } from "@/shared/hooks";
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
 * No compacto, os rótulos das colunas em letra menor e mais juntos, para os
 * doze meses do Ano caberem na largura de um celular. O Recharts mede o texto
 * com esse tamanho e só esconde um rótulo se mesmo assim ele não couber (um
 * período longo, com muitas colunas).
 */
const ROTULOS_DO_COMPACTO = { fontSize: 10, minTickGap: 2 } as const;

/** O eixo de baixo: o rótulo de cada coluna, sem traço, sobre a linha de base. */
function propsDoEixoX(compacto: boolean) {
  return {
    dataKey: "rotulo",
    tickLine: false,
    axisLine: { stroke: "var(--linha)" },
    ...(compacto ? ROTULOS_DO_COMPACTO : {}),
  } as const;
}

/**
 * Barras empilhadas sobre o `Chart` do shadcn (Recharts), puras: uma coluna
 * por item de `colunas`, com o rótulo embaixo, e os segmentos de cada série
 * empilhados nela, cada um com a cor da série e um nome acessível
 * ("Carreira, dom 4: 20 pontos"), que é também o texto do tooltip ao passar
 * o mouse. O segmento tem o papel `img`, ou `button` quando há `aoClicar`
 * (sem teclado: CLAUDE.md). Segmento de valor zero não aparece. Eixo
 * vertical com marcas inteiras e linhas de grade discretas; sem animação; a
 * legenda fica fora, em texto (`LegendaDoGrafico`). As alturas ficam com o
 * Recharts: aqui nada se soma. Ocupa a largura de quem o contém; no
 * compacto, as colunas afinam com ela, e os rótulos ficam menores.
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
  const eixoX = propsDoEixoX(useLayoutCompacto());

  return (
    <ChartContainer
      config={SEM_CONFIGURACAO}
      className={cn("aspect-auto h-64 w-full", className)}
    >
      <BarChart data={linhas}>
        <CartesianGrid vertical={false} stroke="var(--linha)" />
        <XAxis {...eixoX} />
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
