import { useState } from "react";

import type { DadosAgendamento } from "@/entities/backlog";
import { useAgora } from "@/shared/hooks";
import { Button } from "@/shared/shadcn/button";
import { DialogTitle } from "@/shared/shadcn/dialog";

import {
  dadosDoAgendamento,
  formularioAgendarInicial,
  proximaHoraCheia,
  type FormularioAgendar as Formulario,
} from "../model";
import { CamposDoAgendamento } from "./_CamposDoAgendamento";
import { TEXTOS } from "./_textos";

type PropsFormularioAgendar = {
  /** "Agendar" ou "Não fiz e agendar de novo": o título e o nome da janela. */
  titulo: string;
  ocupado: boolean;
  erro: string | null;
  aoSalvar: (dados: DadosAgendamento) => void;
  aoCancelar: () => void;
};

/**
 * O formulário do Agendar, no lugar dos detalhes: a data (hoje, ao abrir) e,
 * sem "Dia inteiro", o início e o término, com as validações do popover
 * rápido. "Salvar" fica desabilitado enquanto não dá para salvar; "Cancelar"
 * volta aos detalhes. Se a API recusa, o formulário fica, com o aviso.
 */
export function FormularioAgendar({
  titulo,
  ocupado,
  erro,
  aoSalvar,
  aoCancelar,
}: PropsFormularioAgendar) {
  const agora = useAgora();
  const [formulario, setFormulario] = useState(() =>
    formularioAgendarInicial(agora.data, proximaHoraCheia(agora.minutos)),
  );
  const dados = dadosDoAgendamento(formulario);

  return (
    <form
      className="flex flex-col gap-5 p-6"
      onSubmit={(evento) => {
        evento.preventDefault();
        if (dados !== null && !ocupado) {
          aoSalvar(dados);
        }
      }}
    >
      <DialogTitle className="text-[22px] leading-7 font-normal">{titulo}</DialogTitle>
      <CamposDoAgendamento
        formulario={formulario}
        alterar={(campos: Partial<Formulario>) => {
          setFormulario((atual) => ({ ...atual, ...campos }));
        }}
      />
      {erro === null ? null : (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" className="rounded-full" onClick={aoCancelar}>
          {TEXTOS.cancelar}
        </Button>
        <Button type="submit" disabled={dados === null || ocupado} className="rounded-full px-6">
          {TEXTOS.salvar}
        </Button>
      </div>
    </form>
  );
}
