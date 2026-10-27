import { CalendarCheck2Icon } from "lucide-react";
import { Navigate, useSearchParams } from "react-router-dom";

import {
  destinoDepoisDeEntrar,
  FormularioLogin,
  useSessao,
} from "@/features/sessao";
import { AVISO_SEM_PORTA_DA_API, requisicaoService } from "@/shared/api";

/**
 * `/login`. Com sessão aberta (inclusive logo depois de entrar), segue para a
 * rota guardada em `?volta=` ou para a raiz. Sem `VITE_API_PORTA`, o app não
 * acha a API, e o login diz o que falta e onde.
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
        {!requisicaoService.temEndereco && (
          <p className="text-sm text-destructive">{AVISO_SEM_PORTA_DA_API}</p>
        )}
        <FormularioLogin />
      </section>
    </main>
  );
}
