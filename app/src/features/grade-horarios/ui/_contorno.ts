import type { CSSProperties } from "react";

import type { CorDaTarefa } from "@/entities/categoria";

/**
 * As classes da "Não fiz" em contorno (design §6): a borda, o fundo vazio (o
 * da grade, `--background`, que cobre as linhas das horas) e o texto na cor
 * de texto do tema, legível sobre a grade em qualquer cor da categoria.
 */
export const CLASSES_DO_CONTORNO = "border bg-background text-foreground";

/**
 * As cores de uma tarefa da grade (o bloco e a da faixa "dia inteiro"), para
 * `style`: o fundo e o texto da cor dela; na "Não fiz", só a borda, na cor
 * da categoria (o resto vem de `CLASSES_DO_CONTORNO`).
 */
export function corNoEstilo(naoFeita: boolean, cor: CorDaTarefa): CSSProperties {
  return naoFeita
    ? { borderColor: cor.fundo }
    : { backgroundColor: cor.fundo, color: cor.texto };
}
