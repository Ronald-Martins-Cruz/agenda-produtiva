import { useAnalise } from "@/entities/analise";
import { ehCorDaPaleta, type CorCategoria } from "@/entities/categoria";
import { periodoCurtoDaAnalise, type PeriodoAnalise } from "@/entities/visao";

import { numerosNa, type Unidade } from "../model";
import { LinhaDaTabela } from "./_LinhaDaTabela";
import {
  COLUNAS,
  detalheDaColuna,
  NOME_DA_COLUNA,
} from "./_textosDaAnalise";

type PropsTabelaAnalise = {
  periodo: PeriodoAnalise;
  unidade: Unidade;
};

/** A API sempre manda uma cor da paleta; esta só cobre o tipo. */
const COR_SEM_PALETA: CorCategoria = "cinza";

const AVISO = "text-sm text-muted-foreground";

/**
 * A tabela da Análise: uma linha por categoria, com a cor, e as
 * subcategorias recuadas embaixo (a "geral" primeiro, "Saúde (geral)"),
 * na ordem da API; as colunas Planejado, Concluído e Cumprimento, cada uma
 * com o período ("Planejado · 4–10 out.") e o que calcula no hover; e o
 * Total, que em Pontos é o painel. Os números vêm da API: aqui só se
 * formatam. Sem tarefa no período, só o aviso.
 */
export function TabelaAnalise({ periodo, unidade }: PropsTabelaAnalise) {
  const { analise, falhou } = useAnalise();
  if (falhou) {
    return <p className={AVISO}>Não foi possível carregar a Análise.</p>;
  }
  if (analise === null) {
    return null;
  }
  if (analise.vazia) {
    return <p className={AVISO}>Nenhuma tarefa neste período.</p>;
  }
  const curto = periodoCurtoDaAnalise(periodo);

  return (
    <table
      aria-label="Análise por categoria"
      className="w-full max-w-4xl border-collapse text-sm"
    >
      <thead>
        <tr className="border-b border-linha text-xs text-muted-foreground">
          <th scope="col" className="py-2 pr-4 text-left font-medium">
            Categoria
          </th>
          {COLUNAS.map((coluna) => (
            <th
              key={coluna}
              scope="col"
              title={detalheDaColuna(
                coluna,
                periodo.tipo,
                unidade,
                analise.total.diaInteiro,
              )}
              className="px-4 py-2 text-right font-medium whitespace-nowrap"
            >
              <span className="text-foreground">{NOME_DA_COLUNA[coluna]}</span>
              {` · ${curto}`}
            </th>
          ))}
        </tr>
      </thead>
      {analise.categorias.map((categoria) => (
        <tbody key={categoria.id} className="border-b border-linha">
          <LinhaDaTabela
            nome={categoria.nome}
            cor={ehCorDaPaleta(categoria.cor) ? categoria.cor : COR_SEM_PALETA}
            numeros={numerosNa(unidade, categoria)}
            unidade={unidade}
            nivel="categoria"
          />
          {categoria.subcategorias.map((subcategoria) => (
            <LinhaDaTabela
              key={subcategoria.id}
              nome={
                subcategoria.geral
                  ? `${categoria.nome} (geral)`
                  : subcategoria.nome
              }
              numeros={numerosNa(unidade, subcategoria)}
              unidade={unidade}
              nivel="subcategoria"
            />
          ))}
        </tbody>
      ))}
      <tfoot>
        <LinhaDaTabela
          nome="Total"
          numeros={numerosNa(unidade, analise.total)}
          unidade={unidade}
          nivel="total"
        />
      </tfoot>
    </table>
  );
}
