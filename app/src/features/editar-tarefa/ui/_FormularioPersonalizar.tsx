import { useState } from "react";

import type { Repeticao } from "@/entities/tarefa";
import type { DataCivil } from "@/shared/lib/data-civil";
import { Button } from "@/shared/shadcn/button";
import { DialogClose } from "@/shared/shadcn/dialog";

import {
  mesmosCampos,
  personalizadaInicial,
  repeticaoDaPersonalizada,
  type Personalizada,
} from "../model";
import { DiasDaSemana } from "./_DiasDaSemana";
import { OpcaoMensal } from "./_OpcaoMensal";
import { RepetirACada } from "./_RepetirACada";
import { TerminoPersonalizado } from "./_TerminoPersonalizado";

type PropsFormularioPersonalizar = {
  repeticao: Repeticao | null;
  data: DataCivil;
  /** A regra e se o usuário mexeu em algum campo. */
  aoConcluir: (repeticao: Repeticao, alterou: boolean) => void;
};

/**
 * Os campos do diálogo "Repetição personalizada": a cada *N* dias, semanas,
 * meses ou anos; os dias da semana (na semana); "no dia 6" ou "na primeira
 * terça-feira" (no mês); e o término. "Concluir" fica desabilitado enquanto
 * a regra é inválida (os limites vêm das constantes).
 */
export function FormularioPersonalizar({
  repeticao,
  data,
  aoConcluir,
}: PropsFormularioPersonalizar) {
  const [inicial] = useState<Personalizada>(() =>
    personalizadaInicial(repeticao, data),
  );
  const [campos, setCampos] = useState<Personalizada>(inicial);
  const alterar = (mudanca: Partial<Personalizada>): void => {
    setCampos((atuais) => ({ ...atuais, ...mudanca }));
  };
  const regra = repeticaoDaPersonalizada(campos, data);

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(evento) => {
        // O diálogo é um portal: no React, o envio subiria até o formulário da página.
        evento.preventDefault();
        evento.stopPropagation();
        if (regra !== null) {
          aoConcluir(regra, !mesmosCampos(inicial, campos));
        }
      }}
    >
      <RepetirACada campos={campos} alterar={alterar} />
      {campos.frequencia === "semanal" ? (
        <DiasDaSemana
          dias={campos.diasSemana}
          aoMudar={(diasSemana) => {
            alterar({ diasSemana });
          }}
        />
      ) : null}
      {campos.frequencia === "mensal" ? (
        <OpcaoMensal
          opcao={campos.mensal}
          data={data}
          aoMudar={(mensal) => {
            alterar({ mensal });
          }}
        />
      ) : null}
      <TerminoPersonalizado campos={campos} data={data} alterar={alterar} />
      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="ghost" className="text-primary">
            Cancelar
          </Button>
        </DialogClose>
        <Button type="submit" variant="ghost" className="text-primary" disabled={regra === null}>
          Concluir
        </Button>
      </div>
    </form>
  );
}
