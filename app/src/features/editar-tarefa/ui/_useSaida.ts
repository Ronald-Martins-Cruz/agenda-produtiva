import { useCallback, useRef } from "react";
import { useBlocker, useNavigate, type Blocker } from "react-router-dom";

/**
 * Sair da página. Com `protegida` (há mudança não salva), toda navegação
 * para outro caminho fica presa no `bloqueio` (o "Fechar" e também o voltar
 * do navegador) até o usuário responder: `bloqueio.proceed()` descarta e
 * sai, `bloqueio.reset()` continua editando. `sairSalvo` sai sem perguntar
 * (depois de salvar, ou sem mudança); `sair` passa pela pergunta. As duas
 * trocam a página de edição no histórico pela agenda.
 */
export function useSaida(protegida: boolean): {
  bloqueio: Blocker;
  sair: (destino: string) => void;
  sairSalvo: (destino: string) => void;
} {
  const navegar = useNavigate();
  const liberada = useRef(false);
  const bloqueio = useBlocker(
    ({ currentLocation, nextLocation }) =>
      protegida &&
      !liberada.current &&
      currentLocation.pathname !== nextLocation.pathname,
  );

  const sair = useCallback(
    (destino: string): void => {
      void navegar(destino, { replace: true });
    },
    [navegar],
  );

  const sairSalvo = useCallback(
    (destino: string): void => {
      liberada.current = true;
      void navegar(destino, { replace: true });
    },
    [navegar],
  );

  return { bloqueio, sair, sairSalvo };
}
