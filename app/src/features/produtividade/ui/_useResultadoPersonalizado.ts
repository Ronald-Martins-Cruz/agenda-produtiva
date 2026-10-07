import { useEffect, useState } from "react";

import {
  produtividadeService,
  useProdutividade,
  type Produtividade,
} from "@/entities/produtividade";

import type { EntradaDoPeriodo } from "../model";

type Carga = { chave: string; valor: Produtividade | null };

/**
 * A produtividade do período personalizado: chama a API só com datas válidas
 * (`entrada.tipo === "valida"`) e refaz a chamada quando a `versao` muda (as
 * alterações). `undefined` enquanto carrega, `null` se a carga falhou, e nada
 * (`undefined`) sem período válido.
 */
export function useResultadoPersonalizado(
  entrada: EntradaDoPeriodo,
): Produtividade | null | undefined {
  const { hoje, versao } = useProdutividade();
  const [carga, setCarga] = useState<Carga | null>(null);
  const de = entrada.tipo === "valida" ? entrada.de : null;
  const ate = entrada.tipo === "valida" ? entrada.ate : null;
  const chave = de === null || ate === null ? null : `${de}/${ate}/${hoje}`;

  useEffect(() => {
    if (de === null || ate === null || chave === null) {
      return;
    }
    const controle = new AbortController();
    void produtividadeService.doPeriodo(de, ate, hoje, controle.signal).then(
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
  }, [de, ate, hoje, versao, chave]);

  return chave !== null && carga?.chave === chave ? carga.valor : undefined;
}
