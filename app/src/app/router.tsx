import { createBrowserRouter, Navigate } from "react-router-dom";

import { CAMINHO_LOGIN, ExigeSessao } from "@/features/sessao";
import { RotaAgenda } from "@/routes/agenda/RotaAgenda";
import { RotaRaiz } from "@/routes/agenda/RotaRaiz";
import { RotaLogin } from "@/routes/login/RotaLogin";

export const router = createBrowserRouter([
  {
    path: CAMINHO_LOGIN,
    Component: RotaLogin,
  },
  {
    Component: ExigeSessao,
    children: [
      { index: true, Component: RotaRaiz },
      { path: ":visao/:ano?/:mes?/:dia?", Component: RotaAgenda },
    ],
  },
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);
