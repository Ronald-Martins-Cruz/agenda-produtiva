import { createBrowserRouter } from "react-router-dom";

import { Inicio } from "@/routes/inicio/Inicio";
import { PaginaArraste } from "@/routes/__spike/arraste/PaginaArraste";
import { PaginaRelogio } from "@/routes/__spike/relogio/PaginaRelogio";
import { PaginaVisual } from "@/routes/__spike/visual/PaginaVisual";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Inicio,
  },
  { path: "/__spike/arraste", Component: PaginaArraste },
  { path: "/__spike/relogio", Component: PaginaRelogio },
  { path: "/__spike/visual", Component: PaginaVisual },
]);
