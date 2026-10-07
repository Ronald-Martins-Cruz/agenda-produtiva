import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { DataCivil } from "@/shared/lib/data-civil";

import { ocorrenciaService } from "../api";
import type { Ocorrencia } from "../model";
import { ContextoOcorrencias } from "./_contextoOcorrencias";
import type { ValorOcorrencias } from "./ValorOcorrencias";

type PropsProvedorOcorrencias = {
  /** Primeiro dia do período visível. */
  de: DataCivil;
  /** Último dia do período visível (inclusive). */
  ate: DataCivil;
  children: ReactNode;
};

type Carga = {
  periodo: string;
  ocorrencias: readonly Ocorrencia[];
  falhou: boolean;
};

type PeriodoVisivel = { de: DataCivil; ate: DataCivil };

const NENHUMA: readonly Ocorrencia[] = [];

function chaveDoPeriodo(de: DataCivil, ate: DataCivil): string {
  return `${de}/${ate}`;
}

/**
 * Carrega `GET /ocorrencias` do período visível e recarrega quando ele muda
 * (navegar). Uma carga nova cancela a anterior, e a resposta de um período
 * que já não é o visível nunca entra no estado: depois de navegar, nada do
 * período anterior aparece; num `recarregar` do mesmo período, a lista antiga
 * fica até a nova chegar.
 *
 * O `recarregar` é estável (a mesma função a vida toda do provedor) e lê o
 * período visível no momento da chamada, não o de quando foi capturado: pode
 * ser guardado e chamado depois de navegar (o desfazer, um `await` longo).
 */
export function ProvedorOcorrencias({
  de,
  ate,
  children,
}: PropsProvedorOcorrencias) {
  const periodo = chaveDoPeriodo(de, ate);
  const [carga, setCarga] = useState<Carga | null>(null);
  const [versao, setVersao] = useState(0);
  const pedido = useRef<AbortController | null>(null);
  const visivel = useRef<PeriodoVisivel>({ de, ate });

  // Antes dos efeitos comuns: a carga disparada pela navegação já lê o
  // período novo. (Escrever no ref durante o render é reprovado pelo lint.)
  useLayoutEffect(() => {
    visivel.current = { de, ate };
  }, [de, ate]);

  const carregar = useCallback((): Promise<void> => {
    const alvo = visivel.current;
    const chave = chaveDoPeriodo(alvo.de, alvo.ate);
    pedido.current?.abort();
    const controle = new AbortController();
    pedido.current = controle;
    // A resposta só entra se esta ainda é a carga mais nova e o período
    // dela ainda é o visível.
    const aindaVale = (): boolean =>
      !controle.signal.aborted &&
      chaveDoPeriodo(visivel.current.de, visivel.current.ate) === chave;

    return ocorrenciaService
      .listar(alvo.de, alvo.ate, controle.signal)
      .then(
        (ocorrencias) => {
          if (aindaVale()) {
            setCarga({ periodo: chave, ocorrencias, falhou: false });
          }
        },
        () => {
          if (aindaVale()) {
            setCarga((anterior) => ({
              periodo: chave,
              ocorrencias:
                anterior?.periodo === chave ? anterior.ocorrencias : NENHUMA,
              falhou: true,
            }));
          }
        },
      );
  }, []);

  // O ponto único: quem altera uma tarefa chama este. Além de buscar de novo
  // as ocorrências, muda a `versao`, que a produtividade usa para refazer as
  // próprias cargas. A navegação só chama `carregar` (a produtividade já
  // recarrega sozinha quando o período muda).
  const recarregar = useCallback((): Promise<void> => {
    setVersao((anterior) => anterior + 1);
    return carregar();
  }, [carregar]);

  useEffect(() => {
    void carregar();
    const pedidos = pedido;
    return () => {
      pedidos.current?.abort();
    };
  }, [carregar, de, ate]);

  const atual = carga?.periodo === periodo ? carga : null;
  const valor = useMemo<ValorOcorrencias>(
    () => ({
      ocorrencias: atual?.ocorrencias ?? NENHUMA,
      carregando: atual === null,
      falhou: atual?.falhou ?? false,
      recarregar,
      versao,
    }),
    [atual, recarregar, versao],
  );

  return (
    <ContextoOcorrencias.Provider value={valor}>
      {children}
    </ContextoOcorrencias.Provider>
  );
}
