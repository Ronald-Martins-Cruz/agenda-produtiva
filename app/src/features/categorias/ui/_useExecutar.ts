import { useCallback, useState } from "react";

import { useCategorias } from "@/entities/categoria";

import { TEXTOS } from "./_textos";

type Execucao = {
  /** Um pedido está em curso: os botões ficam desabilitados. */
  executando: boolean;
  /** A recusa do último pedido, como a API a deu (ou a mensagem genérica). */
  erro: string | null;
  /**
   * Manda o pedido à API e, se ele passar, recarrega a árvore. Resolve com
   * `true` quando tudo terminou bem; com `false` quando o pedido foi
   * recusado (a mensagem fica em `erro`). Nunca rejeita.
   */
  executar: (pedido: () => Promise<unknown>) => Promise<boolean>;
  limparErro: () => void;
};

/** O ciclo de uma ação da tela: pedir, recarregar a árvore e guardar a recusa. */
export function useExecutar(): Execucao {
  const { recarregar } = useCategorias();
  const [executando, setExecutando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const executar = useCallback(
    async (pedido: () => Promise<unknown>): Promise<boolean> => {
      setExecutando(true);
      setErro(null);
      try {
        await pedido();
      } catch (falha) {
        setErro(falha instanceof Error ? falha.message : TEXTOS.falhaGenerica);
        setExecutando(false);
        return false;
      }
      await recarregar();
      setExecutando(false);
      return true;
    },
    [recarregar],
  );

  const limparErro = useCallback(() => {
    setErro(null);
  }, []);

  return { executando, erro, executar, limparErro };
}
