import { Pie, PieChart } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/shared/shadcn/chart";
import { cn } from "@/shared/lib/tailwind";

import { LinhaDaDica } from "./_LinhaDaDica";
import {
  LARGURA_DO_VAO,
  SEM_CONFIGURACAO,
  type FatiaDoGrafico,
} from "./graficos";

type PropsGraficoPizza = {
  /** As fatias, na ordem do desenho (no sentido do relógio, a partir do topo). */
  fatias: readonly FatiaDoGrafico[];
  /**
   * A cor da superfície onde a pizza está (`var(--background)` no painel,
   * `var(--superficie)` na gaveta): é a do vão entre as fatias.
   */
  superficie: string;
  /** Com ele, cada fatia é um `button` que o chama com a chave dela. */
  aoClicar?: ((chave: string) => void) | undefined;
  /** O tamanho (o padrão é um quadrado na largura de quem a contém). */
  className?: string | undefined;
};

/** Do topo, no sentido do relógio, como as pizzas do Google. */
const ANGULO_INICIAL = 90;
const VOLTA = 360;

/**
 * Uma pizza sobre o `Chart` do shadcn (Recharts), pura: as fatias vêm prontas,
 * com a cor, o valor e o nome acessível ("Saúde: 40 pontos, 35%"), que é
 * também o texto do tooltip ao passar o mouse. Cada fatia tem esse nome e o
 * papel `img`, ou `button` quando há `aoClicar` (sem teclado: CLAUDE.md). A
 * fatia de valor zero não aparece. Sem animação; a legenda fica fora, em
 * texto (`LegendaDoGrafico`).
 */
export function GraficoPizza({
  fatias,
  superficie,
  aoClicar,
  className,
}: PropsGraficoPizza) {
  const visiveis = fatias.filter((fatia) => fatia.valor > 0);
  const porChave = new Map(visiveis.map((fatia) => [fatia.chave, fatia]));
  // O Recharts espalha cada item de `data` no setor que o desenha: a cor, o
  // nome e o papel da fatia vão no próprio item.
  const setores = visiveis.map((fatia) => ({
    ...fatia,
    fill: fatia.cor,
    "aria-label": fatia.rotulo,
    role: aoClicar === undefined ? "img" : "button",
    cursor: aoClicar === undefined ? undefined : "pointer",
  }));

  return (
    <ChartContainer
      config={SEM_CONFIGURACAO}
      className={cn("aspect-square w-full", className)}
    >
      <PieChart>
        <ChartTooltip
          isAnimationActive={false}
          content={
            <ChartTooltipContent
              hideLabel
              formatter={(_valor, chave) => {
                const fatia = porChave.get(String(chave));
                return fatia === undefined ? null : (
                  <LinhaDaDica cor={fatia.cor} texto={fatia.rotulo} />
                );
              }}
            />
          }
        />
        <Pie
          data={setores}
          dataKey="valor"
          nameKey="chave"
          startAngle={ANGULO_INICIAL}
          endAngle={ANGULO_INICIAL - VOLTA}
          stroke={superficie}
          strokeWidth={LARGURA_DO_VAO}
          isAnimationActive={false}
          onClick={(_setor, indice) => {
            const fatia = visiveis[indice];
            if (aoClicar !== undefined && fatia !== undefined) {
              aoClicar(fatia.chave);
            }
          }}
        />
      </PieChart>
    </ChartContainer>
  );
}
