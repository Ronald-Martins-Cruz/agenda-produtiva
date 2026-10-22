import { useState, type SubmitEvent } from "react";

import { Button } from "@/shared/shadcn/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/shadcn/field";
import { Input } from "@/shared/shadcn/input";

import type { ResultadoEntrar } from "./_contextoSessao";
import { useSessao } from "./useSessao";

const MENSAGEM_DE_ERRO: Record<Exclude<ResultadoEntrar, "entrou">, string> = {
  recusado: "E-mail ou senha incorretos.",
  falhou: "Não foi possível entrar. Tente de novo.",
};

/** E-mail, senha e "Entrar"; o erro aparece em texto, abaixo dos campos. */
export function FormularioLogin() {
  const { entrar } = useSessao();
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function aoEnviar(evento: SubmitEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    setEnviando(true);
    setErro(null);
    const resultado = await entrar(
      String(dados.get("email") ?? ""),
      String(dados.get("senha") ?? ""),
    );
    if (resultado !== "entrou") {
      setErro(MENSAGEM_DE_ERRO[resultado]);
      setEnviando(false);
    }
  }

  return (
    <form
      aria-label="Entrar"
      onSubmit={(evento) => {
        void aoEnviar(evento);
      }}
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="login-email">E-mail</FieldLabel>
          <Input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            required
            autoFocus
            className="h-10"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="login-senha">Senha</FieldLabel>
          <Input
            id="login-senha"
            name="senha"
            type="password"
            autoComplete="current-password"
            required
            className="h-10"
          />
        </Field>
        {erro !== null && <FieldError>{erro}</FieldError>}
        <Button type="submit" disabled={enviando} className="h-10 rounded-full">
          Entrar
        </Button>
      </FieldGroup>
    </form>
  );
}
