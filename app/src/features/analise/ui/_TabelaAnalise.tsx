import { useAnalise } from "@/entities/analise";
import { periodoCurtoDaAnalise, type PeriodoAnalise } from "@/entities/visao";

import { numerosNa, type Unidade } from "../model";
import { corDaCategoria, nomeDaSubcategoria } from "./_dadosDosGraficos";
import { LinhaDaTabela } from "./_LinhaDaTabela";
import {
  COLUNAS,
  detalheDaColuna,
  NOME_DA_COLUNA,
} from "./_textosDaAnalise";

type PropsTabelaAnalise = {
  periodo: PeriodoAnalise;
  unidade: Unidade;
  /** A categoria aberta no detalhe dos gráficos: a linha dela fica marcada. */
  aberta: number | null;
  /** Clicar na linha de uma categoria abre o detalhe dela. */
  aoAbrirCategoria: (id: number) => void;
};

const AVISO = "text-sm text-muted-foreground";

/**
 * A tabela da Análise: uma linha por categoria, com a cor, e as
 * subcategorias recuadas embaixo (a "geral" primeiro, "Saúde (geral)"),
 * na ordem da API; as colunas Planejado, Concluído e Cumprimento, cada uma
 * com o período ("Planejado · 4–10 out.") e o que calcula no hover; e o
 * Total, que em Pontos é o painel. Os números vêm da API: aqui só se
 * formatam. Sem tarefa no período, só o aviso. Clicar na linha de uma
 * categoria abre o detalhe dela nos gráficos; a tabela continua com os dois
 * níveis e marca a linha da categoria aberta.
 */
export function TabelaAnalise({
  periodo,
  unidade,
  aberta,
  aoAbrirCategoria,
}: PropsTabelaAnalise) {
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
            cor={corDaCategoria(categoria)}
            numeros={numerosNa(unidade, categoria)}
            unidade={unidade}
            nivel="categoria"
            marcada={categoria.id === aberta}
            aoClicar={() => {
              aoAbrirCategoria(categoria.id);
            }}
          />
          {categoria.subcategorias.map((subcategoria) => (
            <LinhaDaTabela
              key={subcategoria.id}
              nome={nomeDaSubcategoria(categoria, subcategoria)}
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
