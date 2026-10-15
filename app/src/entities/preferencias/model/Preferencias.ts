import { ehVisao, type Visao } from "@/entities/visao";
import { VISAO_INICIAL_PADRAO } from "@/shared/config/constantes";

/**
 * As preferências do usuário como `GET /preferencias` as devolve (fase 37):
 * inteiras, com os padrões da API onde ele nunca salvou.
 */
export class Preferencias {
  constructor(
    /** A visão em que a raiz `/` abre a agenda, na data de hoje. */
    public readonly visaoInicial: Visao,
  ) {}

  /** As de quem nunca salvou, e as que valem se a carga falha. */
  static padroes(): Preferencias {
    return new Preferencias(VISAO_INICIAL_PADRAO);
  }

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({ visaoInicial }: any): Preferencias {
    const visao: unknown = visaoInicial;
    return new Preferencias(
      typeof visao === "string" && ehVisao(visao) ? visao : VISAO_INICIAL_PADRAO,
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
