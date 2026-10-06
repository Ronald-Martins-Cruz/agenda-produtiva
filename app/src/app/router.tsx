import { createBrowserRouter } from "react-router-dom";

import { Inicio } from "@/routes/inicio/Inicio";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Inicio,
  },
]);
