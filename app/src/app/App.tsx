import { RouterProvider } from "react-router-dom";

import { router } from "@/app/router";
import { ProvedorSessao } from "@/features/sessao";

export function App() {
  return (
    <ProvedorSessao>
      <RouterProvider router={router} />
    </ProvedorSessao>
  );
}
