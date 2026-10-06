import { Navigate, Outlet, useLocation } from "react-router-dom";

import { CAMINHO_LOGIN, caminhoDoLogin } from "../model";
import { useSessao } from "./useSessao";

/**
 * Rota de layout das telas que exigem sessão. Sem sessão, vai ao login
 * guardando a rota atual; depois do "Sair", vai ao login sem guardar.
 */
export function ExigeSessao() {
  const { estado } = useSessao();
  const local = useLocation();

  switch (estado.tipo) {
    case "carregando":
      return null;
    case "anonimo":
      return (
        <Navigate
          to={
            estado.saiu
              ? CAMINHO_LOGIN
              : caminhoDoLogin(`${local.pathname}${local.search}`)
          }
          replace
        />
      );
    case "autenticado":
      return <Outlet />;
  }
}
