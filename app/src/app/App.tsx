import { RouterProvider } from "react-router-dom";

import { router } from "@/app/router";
import { ProvedorAlteracoes } from "@/entities/alteracao";
import { ProvedorSessao } from "@/features/sessao";

export function App() {
  return (
    <ProvedorSessao>
      <ProvedorAlteracoes>
        <RouterProvider router={router} />
      </ProvedorAlteracoes>
    </ProvedorSessao>
  );
}
