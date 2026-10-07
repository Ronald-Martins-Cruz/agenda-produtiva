import { createBrowserRouter, Navigate } from "react-router-dom";

import { CAMINHO_LOGIN, ExigeSessao } from "@/features/sessao";
import { RotaAgenda } from "@/routes/agenda/RotaAgenda";
import { RotaRaiz } from "@/routes/agenda/RotaRaiz";
import { RotaLogin } from "@/routes/login/RotaLogin";
import { RotaEditarTarefa } from "@/routes/tarefa/RotaEditarTarefa";
import { RotaNovaTarefa } from "@/routes/tarefa/RotaNovaTarefa";

export const router = createBrowserRouter([
  {
    path: CAMINHO_LOGIN,
    Component: RotaLogin,
  },
  {
    Component: ExigeSessao,
    children: [
      { index: true, Component: RotaRaiz },
      { path: "tarefas/nova", Component: RotaNovaTarefa },
      { path: "tarefas/:id/editar", Component: RotaEditarTarefa },
      { path: ":visao/:ano?/:mes?/:dia?", Component: RotaAgenda },
    ],
  },
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);
