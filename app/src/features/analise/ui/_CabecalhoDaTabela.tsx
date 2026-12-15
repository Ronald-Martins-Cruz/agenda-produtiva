import { periodoCurtoDaAnalise, type PeriodoAnalise } from "@/entities/visao";
import { useLayoutCompacto } from "@/shared/hooks";

import type { Unidade } from "../model";
import {
  detalheDaColuna,
  NOME_DA_COLUNA,
  type Coluna,
} from "./_textosDaAnalise";

type PropsCabecalhoDaTabela = {
  periodo: PeriodoAnalise;
  unidade: Unidade;
  colunas: readonly Coluna[];
  /** Quantas tarefas de dia inteiro ficaram fora das horas, no período. */
  diaInteiro: number;
};

/**
 * Os rótulos das colunas da tabela: "Categoria" e, para cada número, o nome
 * com o período ("Planejado · 4–10 out."), e o que a coluna calcula no
 * hover. No compacto, só o nome ("Planejado"): o período já está no título
 * do cabeçalho da tela, e o detalhe continua no hover. As células encolhem o
 * espaçamento, para a tabela caber na largura da tela.
 */
export function CabecalhoDaTabela({
  periodo,
  unidade,
  colunas,
  diaInteiro,
}: PropsCabecalhoDaTabela) {
  const compacto = useLayoutCompacto();
  const sufixo = compacto ? null : ` · ${periodoCurtoDaAnalise(periodo)}`;

  return (
    <thead>
      <tr className="border-b border-linha text-xs text-muted-foreground max-largo:text-[11px]">
        <th scope="col" className="py-2 pr-4 text-left font-medium max-largo:pr-1">
          Categoria
        </th>
        {colunas.map((coluna) => (
          <th
            key={coluna}
            scope="col"
            title={detalheDaColuna(coluna, periodo.tipo, unidade, diaInteiro)}
            className="px-4 py-2 text-right font-medium whitespace-nowrap max-largo:px-1 max-largo:last:pr-0"
          >
            <span className="text-foreground">{NOME_DA_COLUNA[coluna]}</span>
            {sufixo}
          </th>
        ))}
      </tr>
    </thead>
  );
}
