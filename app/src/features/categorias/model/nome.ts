import { NOME_CATEGORIA_MAXIMO } from "@/shared/config/constantes";

/** Por que um nome não pode ser salvo, ou `null` se pode. */
export type ProblemaDoNome = "vazio" | "longo" | null;

/**
 * O nome que a API aceitaria, sem os espaços das pontas: nem vazio, nem com
 * mais de `NOME_CATEGORIA_MAXIMO` caracteres. É a mesma conta da API, que é
 * a autoridade: aqui ela só evita mandar o que seria recusado.
 */
export function problemaDoNome(nome: string): ProblemaDoNome {
  const limpo = nome.trim();
  if (limpo === "") {
    return "vazio";
  }
  return limpo.length > NOME_CATEGORIA_MAXIMO ? "longo" : null;
}
