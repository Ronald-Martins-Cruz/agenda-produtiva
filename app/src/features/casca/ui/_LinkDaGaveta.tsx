import { Link } from "react-router-dom";

import { cn } from "@/shared/lib/tailwind";

import type { Tela } from "../model";
import { ICONE_DA_TELA, NOME_DA_TELA } from "./_textosDaGaveta";

type PropsLinkDaGaveta = {
  tela: Tela;
  destino: string;
  /** A tela aberta: o link fica marcado (`aria-current="page"`). */
  atual: boolean;
  /** Tocar no link (no compacto, fecha a folha da gaveta). */
  aoNavegar?: (() => void) | undefined;
};

/**
 * Um link da gaveta, em pílula, como a navegação lateral dos apps do Google.
 * Ir para a tela em que já se está não empilha no histórico (o `Link` troca
 * por `replace` quando o destino é o caminho atual).
 */
export function LinkDaGaveta({
  tela,
  destino,
  atual,
  aoNavegar,
}: PropsLinkDaGaveta) {
  const Icone = ICONE_DA_TELA[tela];

  return (
    <Link
      to={destino}
      aria-current={atual ? "page" : undefined}
      onClick={aoNavegar}
      className={cn(
        "flex h-10 items-center gap-4 rounded-full px-4 text-sm font-medium outline-none hover:bg-sobreposicao",
        atual && "bg-selecao text-selecao-foreground hover:bg-selecao",
      )}
    >
      <Icone aria-hidden className="size-5" />
      {NOME_DA_TELA[tela]}
    </Link>
  );
}
