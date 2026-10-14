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
  nivel: "categoria" | "subcategoria" | "total";
};

const CELULA = "px-4 py-2 text-right tabular-nums";

/**
 * Uma linha da tabela: o nome (com a cor, na categoria; recuado, na
 * subcategoria), o planejado, o concluído e o cumprimento, com o detalhe do
 * cumprimento no hover ("50 de 80 pontos").
 */
export function LinhaDaTabela({
  nome,
  cor,
  numeros,
  unidade,
  nivel,
}: PropsLinhaDaTabela) {
  return (
    <tr
      className={cn(
        nivel === "subcategoria" ? "text-muted-foreground" : "font-medium",
        nivel === "total" && "border-t border-linha",
      )}
    >
      <th
        scope="row"
        className={cn(
          "py-2 pr-4 text-left font-[inherit]",
          nivel === "subcategoria" && "pl-9",
        )}
      >
        <span className="flex items-center gap-3">
          {cor === undefined ? null : <AmostraCor cor={cor} />}
          <span className="truncate">{nome}</span>
        </span>
      </th>
      <td className={CELULA}>{textoDoValor(numeros.planejado, unidade)}</td>
      <td className={CELULA}>{textoDoValor(numeros.concluido, unidade)}</td>
      <td className={CELULA} title={detalheDoCumprimento(numeros, unidade)}>
        {textoDoCumprimento(numeros)}
      </td>
    </tr>
  );
}
