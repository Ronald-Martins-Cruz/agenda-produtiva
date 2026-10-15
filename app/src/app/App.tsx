import type { ReactNode } from "react";
import { RouterProvider } from "react-router-dom";

import { router } from "@/app/router";
import { ProvedorAlteracoes } from "@/entities/alteracao";
import { ProvedorCategorias } from "@/entities/categoria";
import { ProvedorPreferencias } from "@/entities/preferencias";
import { ProvedorSessao, useSessao } from "@/features/sessao";

/**
 * O que é da sessão, acima das rotas: as alterações (a última e o aviso de
 * desfazer), que sair, ou a sessão cair, descarta, e quem entra de novo não
 * vê o aviso de antes; as categorias, carregadas uma vez por sessão, que
 * toda tela (inclusive as páginas da tarefa) lê sem buscar de novo; e as
 * preferências, do mesmo jeito, que a raiz espera para escolher a visão.
 */
function DadosDaSessao({ children }: { children: ReactNode }) {
  const { estado } = useSessao();
  const usuarioId = estado.tipo === "autenticado" ? estado.usuario.id : null;
  return (
    <ProvedorAlteracoes usuarioId={usuarioId}>
      <ProvedorCategorias usuarioId={usuarioId}>
        <ProvedorPreferencias usuarioId={usuarioId}>
          {children}
        </ProvedorPreferencias>
      </ProvedorCategorias>
    </ProvedorAlteracoes>
  );
}

export function App() {
  return (
    <ProvedorSessao>
      <DadosDaSessao>
        <RouterProvider router={router} />
      </DadosDaSessao>
    </ProvedorSessao>
  );
}
