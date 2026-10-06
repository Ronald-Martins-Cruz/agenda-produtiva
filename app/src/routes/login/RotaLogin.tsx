import { CalendarCheck2Icon } from "lucide-react";
import { Navigate, useSearchParams } from "react-router-dom";

import {
  destinoDepoisDeEntrar,
  FormularioLogin,
  useSessao,
} from "@/features/sessao";

/**
 * `/login`. Com sessão aberta (inclusive logo depois de entrar), segue para a
 * rota guardada em `?volta=` ou para a raiz.
 */
export function RotaLogin() {
  const { estado } = useSessao();
  const [parametros] = useSearchParams();

  if (estado.tipo === "carregando") {
    return null;
  }
  if (estado.tipo === "autenticado") {
    return <Navigate to={destinoDepoisDeEntrar(parametros)} replace />;
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-superficie px-4">
      <section className="flex w-full max-w-sm flex-col gap-8 rounded-painel bg-background p-8 shadow-popover">
        <header className="flex flex-col items-center gap-3 text-center">
          <CalendarCheck2Icon aria-hidden className="size-10 text-primary" />
          <h1 className="text-2xl font-normal">Agenda</h1>
          <p className="text-sm text-muted-foreground">
            Entre com seu e-mail e sua senha.
          </p>
        </header>
        <FormularioLogin />
      </section>
    </main>
  );
}
