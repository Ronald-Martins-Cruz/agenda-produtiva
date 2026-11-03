import { useCallback, useState } from "react";

import { TEXTOS } from "./_textos";

type Execucao = {
  /** Um pedido está em curso: o botão que confirma fica desabilitado. */
  executando: boolean;
  /** A recusa do último pedido, como a API a deu (ou a mensagem genérica). */
  erro: string | null;
  /**
   * Manda o pedido à API e, se ele passar, relê a lista. Resolve com `true`
   * quando tudo terminou bem; com `false` quando o pedido foi recusado (a
   * mensagem fica em `erro`, e a janela continua aberta). Nunca rejeita.
   */
  executar: (pedido: () => Promise<unknown>) => Promise<boolean>;
};

/**
 * O ciclo de uma ação das metas, como em Categorias: pedir, reler a lista
 * (`recarregar`, o ponto único) e guardar a recusa. Sem desfazer nem aviso no
 * canto (escopo v3.2 §3.5).
 */
export function useExecutar(recarregar: () => Promise<void>): Execucao {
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

  return { executando, erro, executar };
}
