import type { ReactNode } from "react";
import { RouterProvider } from "react-router-dom";

import { router } from "@/app/router";
import { ProvedorAlteracoes } from "@/entities/alteracao";
import { ProvedorSessao, useSessao } from "@/features/sessao";

/**
 * As alterações (a última e o aviso de desfazer) são da sessão: sair, ou a
 * sessão cair, as descarta, e quem entra de novo não vê o aviso de antes.
 */
function AlteracoesDaSessao({ children }: { children: ReactNode }) {
  const { estado } = useSessao();
  const usuarioId = estado.tipo === "autenticado" ? estado.usuario.id : null;
  return (
    <ProvedorAlteracoes usuarioId={usuarioId}>{children}</ProvedorAlteracoes>
  );
}

export function App() {
  return (
    <ProvedorSessao>
      <AlteracoesDaSessao>
        <RouterProvider router={router} />
      </AlteracoesDaSessao>
    </ProvedorSessao>
  );
}
