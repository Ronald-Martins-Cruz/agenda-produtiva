import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { categoriaService } from "../api";
import { resumirCategorias, type Categoria, type ResumoCategoria } from "../model";
import { ContextoCategorias } from "./_contextoCategorias";
import type { ValorCategorias } from "./ValorCategorias";

type PropsProvedorCategorias = {
  /**
   * O usuário da sessão (`null` sem sessão). A árvore é carregada quando ele
   * chega, e a de outro usuário nunca aparece.
   */
  usuarioId: number | null;
  children: ReactNode;
};

/** O resultado de uma carga, com o usuário que a pediu. */
type Carga = {
  usuarioId: number;
  arvore: readonly Categoria[];
  falhou: boolean;
};

const NENHUMA: readonly Categoria[] = [];

/**
 * Carrega `GET /categorias` uma vez por sessão, acima do roteador, e de novo
 * a cada `recarregar` (depois de toda ação na tela Categorias). Uma carga
 * nova cancela a anterior, e a resposta que chega de outra sessão não entra.
 * Num `recarregar`, a árvore antiga fica até a nova chegar; se a carga
 * falha, ela também fica, com `falhou`.
 */
export function ProvedorCategorias({
  usuarioId,
  children,
}: PropsProvedorCategorias) {
  const [carga, setCarga] = useState<Carga | null>(null);
  const pedido = useRef<AbortController | null>(null);
  const usuarioAtual = useRef(usuarioId);

  // Antes dos efeitos comuns: a carga disparada pela troca de sessão já lê o
  // usuário novo. (Escrever no ref durante o render é reprovado pelo lint.)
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

    return categoriaService.listar(controle.signal).then(
      (arvore) => {
        if (aindaVale()) {
          setCarga({ usuarioId: alvo, arvore, falhou: false });
        }
      },
      () => {
        if (aindaVale()) {
          setCarga((anterior) => ({
            usuarioId: alvo,
            arvore: anterior?.usuarioId === alvo ? anterior.arvore : NENHUMA,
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
  const arvore = atual?.arvore ?? NENHUMA;
  const resumos = useMemo(() => resumirCategorias(arvore), [arvore]);

  const valor = useMemo<ValorCategorias>(() => {
    const porId = new Map(resumos.map((resumo) => [resumo.id, resumo] as const));
    return {
      arvore,
      ativas: resumos.filter((resumo) => !resumo.arquivada),
      buscar: (id: number): ResumoCategoria | null => porId.get(id) ?? null,
      carregando: atual === null,
      falhou: atual?.falhou ?? false,
      recarregar,
    };
  }, [arvore, resumos, atual, recarregar]);

  return (
    <ContextoCategorias.Provider value={valor}>
      {children}
    </ContextoCategorias.Provider>
  );
}
