import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { preferenciaService } from "../api";
import { Preferencias } from "../model";
import { ContextoPreferencias } from "./_contextoPreferencias";
import type { ValorPreferencias } from "./ValorPreferencias";

type PropsProvedorPreferencias = {
  /**
   * O usuário da sessão (`null` sem sessão). As preferências são carregadas
   * quando ele chega, e as de outra sessão nunca aparecem.
   */
  usuarioId: number | null;
  children: ReactNode;
};

/** O resultado de uma carga, com o usuário que a pediu. */
type Carga = {
  usuarioId: number;
  preferencias: Preferencias;
  falhou: boolean;
};

const PADROES = Preferencias.padroes();

/**
 * Carrega `GET /preferencias` uma vez por sessão, acima do roteador, e de
 * novo a cada `recarregar` (depois de salvar), como as categorias. Sair as
 * descarta: quem entra de novo, mesmo o mesmo usuário, espera a carga da
 * sessão nova. Uma carga nova cancela a anterior, e a resposta que chega de
 * outra sessão não entra. Num `recarregar`, as de antes ficam até as novas
 * chegarem; se a carga falha, elas também ficam (ou os padrões), com `falhou`.
 */
export function ProvedorPreferencias({
  usuarioId,
  children,
}: PropsProvedorPreferencias) {
  const [carga, setCarga] = useState<Carga | null>(null);
  const [usuarioDaCarga, setUsuarioDaCarga] = useState(usuarioId);
  const pedido = useRef<AbortController | null>(null);
  const usuarioAtual = useRef(usuarioId);

  // A sessão mudou (entrou, saiu ou trocou de usuário): o que veio da outra
  // é descartado já neste render, antes de qualquer tela ler.
  if (usuarioDaCarga !== usuarioId) {
    setUsuarioDaCarga(usuarioId);
    setCarga(null);
  }

  // Antes dos efeitos comuns: a carga disparada pela troca de sessão já lê o
  // usuário novo.
  useLayoutEffect(() => {
    usuarioAtual.current = usuarioId;
  }, [usuarioId]);

  const recarregar = useCallback((): Promise<void> => {
    pedido.current?.abort();
    const alvo = usuarioAtual.current;
    if (alvo === null) {
      return Promise.resolve();
    }
    const controle = new AbortController();
    pedido.current = controle;
    const aindaVale = (): boolean =>
      !controle.signal.aborted && usuarioAtual.current === alvo;

    return preferenciaService.buscar(controle.signal).then(
      (preferencias) => {
        if (aindaVale()) {
          setCarga({ usuarioId: alvo, preferencias, falhou: false });
        }
      },
      () => {
        if (aindaVale()) {
          setCarga((anterior) => ({
            usuarioId: alvo,
            preferencias:
              anterior?.usuarioId === alvo ? anterior.preferencias : PADROES,
            falhou: true,
          }));
        }
      },
    );
  }, []);

  useEffect(() => {
    void recarregar();
    const pedidos = pedido;
    return () => {
      pedidos.current?.abort();
    };
  }, [recarregar, usuarioId]);

  const atual = carga !== null && carga.usuarioId === usuarioId ? carga : null;

  const valor = useMemo<ValorPreferencias>(
    () => ({
      preferencias: atual?.preferencias ?? PADROES,
      carregando: atual === null,
      falhou: atual?.falhou ?? false,
      recarregar,
    }),
    [atual, recarregar],
  );

  return (
    <ContextoPreferencias.Provider value={valor}>
      {children}
    </ContextoPreferencias.Provider>
  );
}
