import { useAnalise, useFatiasDaAnalise } from "@/entities/analise";
import { periodoCurtoDaAnalise, type PeriodoAnalise } from "@/entities/visao";
import { GraficoBarras } from "@/shared/ui/GraficoBarras";
import { LegendaDoGrafico } from "@/shared/ui/LegendaDoGrafico";

import type { Unidade } from "../model";
import { barrasDoNivel, type NivelDosGraficos } from "./_dadosDosGraficos";
import { FiguraDoGrafico } from "./_FiguraDoGrafico";
import { detalheDaColuna, NOME_DA_COLUNA } from "./_textosDaAnalise";
import { marcaDoEixo, NOME_DA_FATIA, passaDeUmAno } from "./_textosDosGraficos";

type PropsBarrasDaAnalise = {
  nivel: NivelDosGraficos;
  periodo: PeriodoAnalise;
  unidade: Unidade;
  /** No nível das categorias, abre o detalhe da categoria do segmento clicado. */
  aoAbrirCategoria?: ((id: number) => void) | undefined;
};

const AVISO = "text-sm text-muted-foreground";

/**
 * As barras empilhadas do concluído pelo período (`GET /analise/fatias`): uma
 * coluna por fatia ("dom 4", "4–10 out.", "out."), empilhada pelas linhas do
 * nível, com a legenda embaixo. No detalhe, as fatias são as da categoria
 * aberta, e os nomes e as cores se juntam pelo id com o `GET /analise`.
 */
export function BarrasDaAnalise({
  nivel,
  periodo,
  unidade,
  aoAbrirCategoria,
}: PropsBarrasDaAnalise) {
  const { de, ate } = useAnalise();
  const { fatias, falhou } = useFatiasDaAnalise(nivel.categoria?.id ?? null);
  if (falhou) {
    return <p className={AVISO}>Não foi possível carregar o concluído pelo período.</p>;
  }
  if (fatias === null) {
    return <div className="h-72" />;
  }
  const { series, colunas, vazio } = barrasDoNivel(
    nivel,
    fatias,
    unidade,
    passaDeUmAno(de, ate),
  );

  return (
    <FiguraDoGrafico
      nome={`${NOME_DA_COLUNA.concluido} por ${NOME_DA_FATIA[fatias.tipo]}`}
      periodo={periodoCurtoDaAnalise(periodo)}
      detalhe={detalheDaColuna(
        "concluido",
        periodo.tipo,
        unidade,
        nivel.total.diaInteiro,
      )}
      className="max-w-4xl"
    >
      {vazio === null ? (
        <>
          <GraficoBarras
            series={series}
            colunas={colunas}
            superficie="var(--background)"
            formatarMarca={(valor) => marcaDoEixo(valor, unidade)}
            aoClicar={
              aoAbrirCategoria === undefined
                ? undefined
                : (serie) => {
                    aoAbrirCategoria(Number(serie));
                  }
            }
          />
          <LegendaDoGrafico
            itens={series}
            rotulo={`Legenda: ${NOME_DA_COLUNA.concluido} pelo período`}
            className="flex-row flex-wrap gap-x-4"
          />
        </>
      ) : (
        <p className={AVISO}>{vazio}</p>
      )}
    </FiguraDoGrafico>
  );
}
