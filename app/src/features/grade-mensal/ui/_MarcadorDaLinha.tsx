import { CircleCheck } from "lucide-react";

import { MarcaNaoFiz, type Ocorrencia } from "@/entities/ocorrencia";
import { cn } from "@/shared/lib/tailwind";

type PropsMarcadorDaLinha = {
  ocorrencia: Ocorrencia;
  /** A cor da categoria (o fundo dela), como valor CSS. */
  cor: string;
};

/**
 * O que vem antes do título numa linha do Mês, como no Google. Na sem hora,
 * o ícone (o ✕ na "Não fiz"). Na com hora, o ponto da cor (vazado na "Não
 * fiz": só a borda, na cor), a hora e, na "Não fiz", o ✕.
 */
export function MarcadorDaLinha({ ocorrencia, cor }: PropsMarcadorDaLinha) {
  const { hora, naoFeita } = ocorrencia;
  if (hora === null) {
    return naoFeita ? (
      <MarcaNaoFiz />
    ) : (
      <CircleCheck aria-hidden className="size-3.5 shrink-0" />
    );
  }
  return (
    <>
      <span
        aria-hidden
        data-testid="ponto-da-cor"
        className={cn(
          "mx-0.75 size-2 shrink-0 rounded-full",
          naoFeita && "border-2",
        )}
        style={naoFeita ? { borderColor: cor } : { backgroundColor: cor }}
      />
      <span className="shrink-0">{hora}</span>{" "}
      {naoFeita ? <MarcaNaoFiz /> : null}
    </>
  );
}
