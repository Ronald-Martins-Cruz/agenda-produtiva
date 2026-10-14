import type { ReactNode } from "react";

import { AmostraCor, type CorCategoria } from "@/entities/categoria";
import { cn } from "@/shared/lib/tailwind";

type PropsLinha = {
  nome: string;
  /** A cor da amostra (só a categoria tem); sem cor, a linha não tem amostra. */
  cor: CorCategoria | null;
  /** Arquivada: o texto fica esmaecido. */
  arquivada: boolean;
  /** A recusa da API a uma ação feita direto na linha (arquivar, desarquivar). */
  erro: string | null;
  /** O menu de ações, no fim da linha. */
  acoes: ReactNode;
};

/**
 * A linha de uma categoria ou subcategoria, em pílula, como as listas da
 * navegação lateral do Google: a amostra da cor, o nome e o menu de ações. O
 * nome da subcategoria fica alinhado ao da categoria (pelo recuo da lista
 * dela).
 */
export function Linha({ nome, cor, arquivada, erro, acoes }: PropsLinha) {
  return (
    <>
      <div
        className={cn(
          "flex h-10 items-center gap-3 rounded-full pr-1 pl-4 hover:bg-sobreposicao",
          arquivada && "text-muted-foreground",
        )}
      >
        {cor === null ? null : <AmostraCor cor={cor} />}
        <span
          title={nome}
          className={cn("min-w-0 flex-1 truncate text-sm", cor !== null && "font-medium")}
        >
          {nome}
        </span>
        {acoes}
      </div>
      {erro === null ? null : (
        <p role="alert" className="pb-1 pl-4 text-sm text-destructive">
          {erro}
        </p>
      )}
    </>
  );
}
