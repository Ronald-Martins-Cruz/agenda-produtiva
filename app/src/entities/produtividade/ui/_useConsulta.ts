import { useEffect, useEffectEvent, useState } from "react";

/** O que se pede à API e a chave dos parâmetros que o pedem. */
export type Consulta<T> = {
  /** Os parâmetros: quando a chave muda, o valor anterior some na hora. */
  chave: string;
  consultar: (sinal: AbortSignal) => Promise<T>;
};

/** O resultado de uma consulta, com a chave que o pediu. */
type Resultado<T> = { chave: string; valor: T | null };

/**
 * Uma consulta do provedor da produtividade. Pede quando a chave muda, e de
 * novo quando o `gatilho` muda (uma alteração, a virada do dia). Sem
 * consulta (`null`), não pede nada. Uma consulta nova cancela a anterior, e
 * nada do que chega fora de hora entra no estado. Depois de trocar a chave,
 * nada da anterior aparece, nem ao voltar a ela: quando a chave muda ou vira
 * `null` (o Mês, que não pede a carga), o resultado guardado é descartado.
 * Ao pedir de novo pela mesma chave, o valor antigo fica até o novo chegar.
 * A falha não vira promessa rejeitada.
 *
 * Devolve `undefined` enquanto nada da chave atual chegou, `null` quando a
 * última consulta dela falhou, e o valor quando chegou.
 */
export function useConsulta<T>(
  consulta: Consulta<T> | null,
  gatilho: string,
): T | null | undefined {
  const [resultado, setResultado] = useState<Resultado<T> | null>(null);
  const chave = consulta === null ? null : consulta.chave;
  // No render, e não num efeito: o primeiro quadro da chave nova já sai sem
  // o resultado de outra.
  if (resultado !== null && resultado.chave !== chave) {
    setResultado(null);
  }
  const consultar = useEffectEvent(
    (sinal: AbortSignal) => consulta?.consultar(sinal) ?? null,
  );

  useEffect(() => {
    const controle = new AbortController();
    const pedido = consultar(controle.signal);
    if (chave === null || pedido === null) {
      return undefined;
    }
    void pedido.then(
      (valor) => {
        if (!controle.signal.aborted) {
          setResultado({ chave, valor });
        }
      },
      () => {
        if (!controle.signal.aborted) {
          setResultado({ chave, valor: null });
        }
      },
    );
    return () => {
      controle.abort();
    };
  }, [chave, gatilho]);

  return resultado !== null && resultado.chave === chave
    ? resultado.valor
    : undefined;
}
