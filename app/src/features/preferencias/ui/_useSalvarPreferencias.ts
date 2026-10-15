import { useCallback, useState } from "react";

import {
  preferenciaService,
  usePreferencias,
  type MudancasPreferencias,
} from "@/entities/preferencias";

import { TEXTOS } from "./_textos";

type Salvamento = {
  /** O pedido está em curso: Salvar fica desabilitado. */
  salvando: boolean;
  /** A falha do último pedido, para o diálogo mostrar. */
  erro: string | null;
  /**
   * Manda as mudanças à API e, se passarem, recarrega as preferências da
   * sessão. Resolve com `true` quando tudo terminou bem; com `false` quando
   * o pedido falhou (a mensagem fica em `erro`). Nunca rejeita.
   */
  salvar: (mudancas: MudancasPreferencias) => Promise<boolean>;
  limparErro: () => void;
};

/** O ciclo do Salvar: pedir, recarregar as preferências e guardar a falha. */
export function useSalvarPreferencias(): Salvamento {
  const { recarregar } = usePreferencias();
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const salvar = useCallback(
    async (mudancas: MudancasPreferencias): Promise<boolean> => {
      setSalvando(true);
      setErro(null);
      try {
        await preferenciaService.salvar(mudancas);
      } catch {
        setErro(TEXTOS.falhaAoSalvar);
        setSalvando(false);
        return false;
      }
      await recarregar();
      setSalvando(false);
      return true;
    },
    [recarregar],
  );

  const limparErro = useCallback(() => {
    setErro(null);
  }, []);

  return { salvando, erro, salvar, limparErro };
}
