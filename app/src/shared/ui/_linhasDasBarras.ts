import type { ColunaDoGrafico, SerieDoGrafico } from "./graficos";

/**
 * Uma coluna no formato do Recharts: a chave e o rótulo da coluna e, por
 * série, o valor dela numa chave própria (`s0`, `s1`...). A série sem
 * segmento na coluna fica sem a chave.
 */
type LinhaDasBarras = {
  coluna: string;
  rotulo: string;
  [serie: string]: string | number;
};

type Barras = {
  linhas: LinhaDasBarras[];
  /** A chave do valor da série nas linhas (o `dataKey` do `Bar`). */
  chaveDaSerie: (serie: string) => string;
  /** O nome acessível do segmento da série numa linha, ou `null` sem segmento. */
  rotuloDoSegmento: (linha: unknown, serie: string) => string | null;
};

/** A chave da coluna numa linha que o Recharts devolve (o `payload` do tooltip). */
function colunaDa(linha: unknown): string | null {
  return typeof linha === "object" &&
    linha !== null &&
    "coluna" in linha &&
    typeof linha.coluna === "string"
    ? linha.coluna
    : null;
}

/**
 * Reorganiza as colunas para o Recharts, uma chave por série em cada linha,
 * sem somar nada: as alturas e a escala ficam com ele. O segmento de valor
 * zero não entra (não aparece).
 */
export function linhasDasBarras(
  series: readonly SerieDoGrafico[],
  colunas: readonly ColunaDoGrafico[],
): Barras {
  const chaves = new Map(
    series.map((serie, indice) => [serie.chave, `s${String(indice)}`]),
  );
  const rotulos = new Map(
    colunas.map((coluna) => [
      coluna.chave,
      new Map(
        coluna.segmentos
          .filter((segmento) => segmento.valor > 0)
          .map((segmento) => [segmento.serie, segmento.rotulo]),
      ),
    ]),
  );
  const linhas = colunas.map((coluna) => {
    const linha: LinhaDasBarras = { coluna: coluna.chave, rotulo: coluna.rotulo };
    for (const segmento of coluna.segmentos) {
      const chave = chaves.get(segmento.serie);
      if (chave !== undefined && segmento.valor > 0) {
        linha[chave] = segmento.valor;
      }
    }
    return linha;
  });

  return {
    linhas,
    chaveDaSerie: (serie) => chaves.get(serie) ?? serie,
    rotuloDoSegmento: (linha, serie) => {
      const coluna = colunaDa(linha);
      return coluna === null ? null : (rotulos.get(coluna)?.get(serie) ?? null);
    },
  };
}
