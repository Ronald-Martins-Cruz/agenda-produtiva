import { PALETA_CATEGORIAS } from "@/shared/config/constantes";

/** Uma cor da paleta, como a API a guarda ("verde"). */
export type CorCategoria = (typeof PALETA_CATEGORIAS)[number];

/** `valor` é o nome de uma cor da paleta. */
export function ehCorDaPaleta(valor: unknown): valor is CorCategoria {
  return (PALETA_CATEGORIAS as readonly unknown[]).includes(valor);
}
