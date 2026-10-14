import { useId } from "react";

import { Field, FieldError, FieldLabel } from "@/shared/shadcn/field";
import { Input } from "@/shared/shadcn/input";

import { problemaDoNome } from "../model";
import { TEXTOS } from "./_textos";

type PropsCampoNome = {
  valor: string;
  aoMudar: (valor: string) => void;
  /** A recusa da API (nome repetido, pai arquivado), mostrada junto do campo. */
  erroDaApi: string | null;
};

/**
 * O campo "Nome" dos diálogos. O nome longo demais avisa aqui mesmo (e o
 * diálogo não salva); a recusa da API aparece no mesmo lugar.
 */
export function CampoNome({ valor, aoMudar, erroDaApi }: PropsCampoNome) {
  const id = useId();
  const mensagem = problemaDoNome(valor) === "longo" ? TEXTOS.nomeLongo : erroDaApi;

  return (
    <Field data-invalid={mensagem !== null}>
      <FieldLabel htmlFor={id}>{TEXTOS.nome}</FieldLabel>
      <Input
        id={id}
        autoComplete="off"
        value={valor}
        aria-invalid={mensagem !== null}
        onChange={(evento) => {
          aoMudar(evento.target.value);
        }}
      />
      {mensagem === null ? null : <FieldError>{mensagem}</FieldError>}
    </Field>
  );
}
