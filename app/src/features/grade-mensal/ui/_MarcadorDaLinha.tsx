import {
  AlternadorDaSituacao,
  MarcaNaoFiz,
  type Ocorrencia,
} from "@/entities/ocorrencia";
import { cn } from "@/shared/lib/tailwind";

import type { AoAlternarSituacao } from "./_interacoes";

type PropsMarcadorDaLinha = {
  ocorrencia: Ocorrencia;
  /** A cor da categoria (o fundo dela), como valor CSS. */
  cor: string;
  /** O clique no ícone da sem hora (alterna a situação dela). */
  aoAlternar?: AoAlternarSituacao | undefined;
};

/**
 * O que vem antes do título numa linha do Mês, como no Google. Na sem hora,
 * o ícone da situação (`AlternadorDaSituacao`: o círculo vazio, o ✓ ou o ✕),
 * que a alterna no clique. Na com hora, o ponto da cor (vazado na "Não fiz":
 * só a borda, na cor), a hora e, na "Não fiz", o ✕.
 */
export function MarcadorDaLinha({
  ocorrencia,
  cor,
  aoAlternar,
}: PropsMarcadorDaLinha) {
  const { hora, naoFeita } = ocorrencia;
  if (hora === null) {
    return <AlternadorDaSituacao ocorrencia={ocorrencia} aoAlternar={aoAlternar} />;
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
