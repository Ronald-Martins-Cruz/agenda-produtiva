import { createBrowserRouter, Navigate } from "react-router-dom";

import { VISOES } from "@/entities/visao";
import { CAMINHO_LOGIN, ExigeSessao } from "@/features/sessao";
import { RotaAgenda } from "@/routes/agenda/RotaAgenda";
import { RotaMes } from "@/routes/agenda/RotaMes";
import { RotaRaiz } from "@/routes/agenda/RotaRaiz";
import { RotaAnalise } from "@/routes/analise/RotaAnalise";
import { RotaBacklog } from "@/routes/backlog/RotaBacklog";
import { RotaCasca } from "@/routes/casca/RotaCasca";
import { RotaCategorias } from "@/routes/categorias/RotaCategorias";
import { RotaLogin } from "@/routes/login/RotaLogin";
import { RotaMetas } from "@/routes/metas/RotaMetas";
import { RotaEditarTarefa } from "@/routes/tarefa/RotaEditarTarefa";
import { RotaNovaTarefa } from "@/routes/tarefa/RotaNovaTarefa";

/*
 * Sob a sessão, a casca (`RotaCasca`) é a rota de layout da Agenda, do
 * Backlog, das Metas, da Análise e de Categorias: trocar entre elas não a
 * remonta. As páginas da tarefa
 * (nova e edição) ficam fora dela.
 *
 * A agenda tem uma rota por visão (`/semana/:ano?/:mes?/:dia?`), e não um
 * `:visao` no primeiro segmento: o React Router escolhe a rota mais
 * específica, não a primeira da lista, e `:visao/:ano/:mes/:dia` ganharia de
 * `analise/*` em `/analise/personalizado/2026-10-01/2026-10-06`. Um primeiro
 * segmento que não é tela nenhuma cai no `*`, que leva à raiz.
 *
 * `/mes/...`, da visão Mês que saiu na v3, só redireciona para a semana da
 * mesma data, ou para a raiz (`RotaMes`).
 */
export const router = createBrowserRouter([
  {
    path: CAMINHO_LOGIN,
    Component: RotaLogin,
  },
  {
    Component: ExigeSessao,
    children: [
      { path: "tarefas/nova", Component: RotaNovaTarefa },
      { path: "tarefas/:id/editar", Component: RotaEditarTarefa },
      {
        Component: RotaCasca,
        children: [
          { index: true, Component: RotaRaiz },
          { path: "backlog", Component: RotaBacklog },
          { path: "metas", Component: RotaMetas },
          { path: "categorias", Component: RotaCategorias },
          { path: "analise/*", Component: RotaAnalise },
          ...VISOES.map((visao) => ({
            path: `${visao}/:ano?/:mes?/:dia?`,
            element: <RotaAgenda visao={visao} />,
          })),
          { path: "mes/:ano?/:mes?/:dia?", Component: RotaMes },
        ],
      },
    ],
  },
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);
