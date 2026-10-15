import type { Visao } from "@/entities/visao";

/** O corpo do `PATCH /preferencias`: só o que muda. */
export type MudancasPreferencias = {
  visaoInicial?: Visao;
};
