import type { NumerosDaAnalise } from "@/entities/analise";
import { AmostraCor, type CorCategoria } from "@/entities/categoria";
import { cn } from "@/shared/lib/tailwind";

import type { Unidade } from "../model";
import {
  detalheDoCumprimento,
  textoDoCumprimento,
  textoDoValor,
} from "./_textosDaAnalise";

type PropsLinhaDaTabela = {
  nome: string;
  /** A categoria tem a cor dela; a subcategoria e o Total, não. */
  cor?: CorCategoria;
  numeros: NumerosDaAnalise;
  unidade: Unidade;
  /** Num período ainda em aberto, mostra também a coluna "Até agora". */
  mostrarContam: boolean;
  nivel: "categoria" | "subcategoria" | "total";
  /** A categoria aberta no detalhe dos gráficos (`aria-current`). */
  marcada?: boolean;
  /** Na categoria, abre o detalhe dela. */
  aoClicar?: (() => void) | undefined;
};

const CELULA =
  "px-4 py-2 text-right tabular-nums whitespace-nowrap max-largo:px-1 max-largo:last:pr-0";

/**
 * Uma linha da tabela: o nome (com a cor, na categoria; recuado, na
 * subcategoria), o planejado, o que já terminou (quando o período ainda não
 * acabou), o concluído e o cumprimento, com o detalhe do cumprimento no hover
 * ("50 de 80 pontos"). A da categoria se clica (abre o detalhe dos gráficos) e,
 * aberta, fica marcada. No compacto, o espaçamento encolhe, e um nome que não
 * cabe quebra em mais de uma linha, em vez de alargar a tabela além da tela.
 */
export function LinhaDaTabela({
  nome,
  cor,
  numeros,
  unidade,
  mostrarContam,
  nivel,
  marcada = false,
  aoClicar,
}: PropsLinhaDaTabela) {
  return (
    <tr
      aria-current={marcada ? "true" : undefined}
      onClick={aoClicar}
      className={cn(
        nivel === "subcategoria" ? "text-muted-foreground" : "font-medium",
        nivel === "total" && "border-t border-linha",
        aoClicar !== undefined && "cursor-pointer hover:bg-sobreposicao",
        marcada && "bg-selecao text-selecao-foreground hover:bg-selecao",
      )}
    >
      <th
        scope="row"
        className={cn(
          "py-2 pr-4 text-left font-[inherit] max-largo:pr-1",
          nivel === "subcategoria" && "pl-9 max-largo:pl-4",
        )}
      >
        <span className="flex items-center gap-3 max-largo:gap-2">
          {cor === undefined ? null : <AmostraCor cor={cor} />}
          <span className="truncate max-largo:whitespace-normal">{nome}</span>
        </span>
      </th>
      <td className={CELULA}>{textoDoValor(numeros.planejado, unidade)}</td>
      {mostrarContam ? (
        <td className={CELULA}>{textoDoValor(numeros.contam, unidade)}</td>
      ) : null}
      <td className={CELULA}>{textoDoValor(numeros.concluido, unidade)}</td>
      <td className={CELULA} title={detalheDoCumprimento(numeros, unidade)}>
        {textoDoCumprimento(numeros)}
      </td>
    </tr>
  );
}
