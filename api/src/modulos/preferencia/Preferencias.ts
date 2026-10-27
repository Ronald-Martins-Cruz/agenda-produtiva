import { VISAO_INICIAL_PADRAO } from "../../config/constantes.js";

/** As visoes da agenda (design 5.2), com os nomes da URL. O Mes saiu na v3. */
export const VISOES = ["dia", "semana"] as const;

type Visao = (typeof VISOES)[number];

export function ehVisao(valor: string): valor is Visao {
  return (VISOES as readonly string[]).includes(valor);
}

type DadosPreferencias = {
  visaoInicial: Visao;
};

/** O que um `PATCH` muda: o campo ausente fica como esta. */
export type MudancasPreferencias = {
  visaoInicial?: Visao | undefined;
};

/**
 * As preferencias inteiras de um usuario (escopo v2.1 3), como a API as
 * responde. Sem linha gravada, valem os `padroes`.
 */
export class Preferencias {
  /** A visao em que a raiz `/` abre a agenda, na data de hoje. */
  readonly visaoInicial: Visao;

  constructor(dados: DadosPreferencias) {
    this.visaoInicial = dados.visaoInicial;
  }

  static padroes(): Preferencias {
    return new Preferencias({ visaoInicial: VISAO_INICIAL_PADRAO });
  }

  /** As preferencias com as mudancas aplicadas por cima. */
  com(mudancas: MudancasPreferencias): Preferencias {
    return new Preferencias({
      visaoInicial: mudancas.visaoInicial ?? this.visaoInicial,
    });
  }
}
