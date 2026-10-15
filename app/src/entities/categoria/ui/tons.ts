import type { CorCategoria } from "../model";
import { tokensDaCor } from "./paleta";

/**
 * Os tons das subcategorias nos gráficos da Análise (decisões da montagem):
 * a cor da categoria, com o mesmo matiz e o mesmo croma, em outra
 * luminosidade (OKLCH). A luminosidade anda `PASSO_DO_TOM` por tom dentro de
 * uma faixa de `LUMINOSIDADE_MINIMA` a `LUMINOSIDADE_MINIMA +
 * FAIXA_DE_LUMINOSIDADE` e dá a volta quando passa do fim. As dez cores da
 * paleta, nos dois temas, ficam dentro da faixa (de 0,48 a 0,89), então os
 * `TONS_POR_CATEGORIA` tons e a cor cheia têm luminosidades diferentes umas
 * das outras em pelo menos um passo, seja qual for a cor e o tema (a faixa
 * vai de um tom escuro a um pastel). Depois do último tom, eles se repetem.
 *
 * São medidas visuais, como a porcentagem da concluída (`paleta.ts`), e não
 * números de comportamento (design §9).
 */
const LUMINOSIDADE_MINIMA = 0.35;
const FAIXA_DE_LUMINOSIDADE = 0.55;
const PASSO_DO_TOM = 0.11;
const TONS_POR_CATEGORIA = 4;
const CASAS = 2;

/**
 * A cor de uma linha do detalhe de uma categoria, como valor CSS que segue o
 * tema (para `fill` de SVG e para `style`). Sem posição (a "geral", ou a
 * própria categoria), a cor cheia (`var(--categoria-<cor>)`); com a posição
 * da subcategoria entre as irmãs na árvore (`ResumoCategoria.posicao`), o tom
 * dela. O tom acompanha a subcategoria, e não o lugar dela num período:
 * trocar o período ou a unidade não repinta quem continua na tela.
 */
export function tomDaCor(cor: CorCategoria, posicao: number | null): string {
  const { fundo } = tokensDaCor(cor);
  if (posicao === null) {
    return fundo;
  }
  const passos = (posicao % TONS_POR_CATEGORIA) + 1;
  const deslocamento = (passos * PASSO_DO_TOM - LUMINOSIDADE_MINIMA).toFixed(
    CASAS,
  );
  const luminosidade = `calc(${String(LUMINOSIDADE_MINIMA)} + mod(l + ${deslocamento}, ${String(FAIXA_DE_LUMINOSIDADE)}))`;
  return `oklch(from ${fundo} ${luminosidade} c h)`;
}
