import { useEffect, useState } from "react";

import { useAgora } from "@/shared/hooks";
import { horaDosMinutos } from "@/shared/lib/hora";

import { analiseService } from "../api";
import type { FatiasDaAnalise } from "../model";
import { useAnalise } from "./useAnalise";

/** O que `useFatiasDaAnalise` devolve. */
export type ValorFatias = {
  /**
   * As fatias do período do `ProvedorAnalise`, como a API as devolveu.
   * `null` enquanto carregam e quando a carga falhou: nunca as de outro
   * período ou de outra categoria.
   */
  fatias: FatiasDaAnalise | null;
  falhou: boolean;
};

/** O resultado de uma carga, com a chave dos parâmetros que a pediram. */
type Carga = { chave: string; valor: FatiasDaAnalise | null };

/**
 * Carrega `GET /analise/fatias` do mesmo período e do mesmo agora do
 * `ProvedorAnalise` (e de novo quando a `versao` dele muda, o dia vira ou o
 * minuto anda), por categoria (`categoria` nula) ou pelas subcategorias de
 * uma. Como o provedor: uma carga nova cancela a anterior, nada do que chega
 * fora de hora entra no estado, e numa recarga as fatias antigas ficam até as
 * novas chegarem.
 */
export function useFatiasDaAnalise(categoria: number | null): ValorFatias {
  const { de, ate, hoje, versao } = useAnalise();
  const hora = horaDosMinutos(useAgora().minutos);
  const [carga, setCarga] = useState<Carga | null>(null);
  const chave = `${de}/${ate}/${String(categoria)}`;

  useEffect(() => {
    const controle = new AbortController();
    void analiseService.fatias(de, ate, hoje, hora, categoria, controle.signal).then(
      (valor) => {
        if (!controle.signal.aborted) {
          setCarga({ chave, valor });
        }
      },
      () => {
        if (!controle.signal.aborted) {
          setCarga({ chave, valor: null });
        }
      },
    );
    return () => {
      controle.abort();
    };
  }, [de, ate, hoje, hora, categoria, versao, chave]);

  const atual = carga?.chave === chave ? carga : null;
  return {
    fatias: atual?.valor ?? null,
    falhou: atual !== null && atual.valor === null,
  };
}
