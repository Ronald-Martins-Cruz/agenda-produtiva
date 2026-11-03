import { AmostraCor, tokensDaCor, useCategorias } from "@/entities/categoria";
import type { MetaDaSemana } from "@/entities/meta";
import type { DataCivil } from "@/shared/lib/data-civil";

import { BarraDaMeta } from "./_BarraDaMeta";
import {
  marcaDoVeredito,
  numeroDaMeta,
  parteDaBarra,
  TODAS_AS_TAREFAS,
} from "./_formatacaoDaMeta";

type PropsLinhaDaMeta = {
  meta: MetaDaSemana;
  /** O "hoje" do navegador: o fim da fixa ganha o ano quando não é o dele. */
  hoje: DataCivil;
};

/** A barra de "Todas as tarefas", que não tem categoria: a cor de destaque. */
const COR_DE_TODAS = "var(--primary)";

/**
 * Uma meta do painel: na primeira linha, o alvo, com o quadradinho da cor
 * da categoria ("FAR › Habilidades sociais"; "Todas as tarefas" sem cor), e
 * o veredito à direita; embaixo, a barrinha e o número ("2 de 3 vezes").
 * O nome e a cor vêm das categorias da sessão, pelo `categoriaId`.
 */
export function LinhaDaMeta({ meta, hoje }: PropsLinhaDaMeta) {
  const { buscar } = useCategorias();
  const categoria = meta.categoriaId === null ? null : buscar(meta.categoriaId);
  const alvo = meta.categoriaId === null ? TODAS_AS_TAREFAS : (categoria?.caminho ?? "");
  const marca = marcaDoVeredito(meta.progresso.veredito);

  return (
    <li className="flex flex-col gap-1">
      <div className="flex items-center gap-2 text-sm">
        {categoria === null ? (
          <span aria-hidden className="size-2.5 shrink-0" />
        ) : (
          <AmostraCor cor={categoria.cor} className="size-2.5 rounded-[2px]" />
        )}
        <span title={alvo} className="min-w-0 flex-1 truncate">
          {alvo}
        </span>
        {marca === null ? null : (
          <span title={marca.dica} className={`shrink-0 ${marca.classe}`}>
            {marca.texto}
          </span>
        )}
      </div>
      <BarraDaMeta
        parte={parteDaBarra(meta.progresso)}
        cor={categoria === null ? COR_DE_TODAS : tokensDaCor(categoria.cor).fundo}
      />
      <p className="text-xs text-muted-foreground">{numeroDaMeta(meta, hoje)}</p>
    </li>
  );
}
