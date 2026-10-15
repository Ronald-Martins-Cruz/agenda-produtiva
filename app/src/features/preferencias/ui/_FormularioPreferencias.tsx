import { useId, useState } from "react";

import { usePreferencias } from "@/entities/preferencias";
import { ehVisao, VISOES, type Visao } from "@/entities/visao";
import { Button } from "@/shared/shadcn/button";
import { FieldError, FieldLegend, FieldSet } from "@/shared/shadcn/field";
import { Label } from "@/shared/shadcn/label";
import { RadioGroup, RadioGroupItem } from "@/shared/shadcn/radio-group";

import { NOME_DA_VISAO, TEXTOS } from "./_textos";
import { useSalvarPreferencias } from "./_useSalvarPreferencias";

type PropsFormularioPreferencias = {
  /** Cancelar, e depois de salvar. */
  aoFechar: () => void;
};

/**
 * Os campos e os botões do diálogo. Monta a cada abertura (o conteúdo do
 * diálogo some quando ele fecha), então volta a vir marcado o que está
 * gravado. Salvar grava, recarrega as preferências e fecha; se falha, o
 * diálogo continua aberto, com o erro.
 */
export function FormularioPreferencias({ aoFechar }: PropsFormularioPreferencias) {
  const prefixo = useId();
  const { preferencias } = usePreferencias();
  const [visaoInicial, setVisaoInicial] = useState<Visao>(
    preferencias.visaoInicial,
  );
  const { salvando, erro, salvar, limparErro } = useSalvarPreferencias();

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(evento) => {
        evento.preventDefault();
        if (salvando) {
          return;
        }
        void salvar({ visaoInicial }).then((salvou) => {
          if (salvou) {
            aoFechar();
          }
        });
      }}
    >
      <FieldSet>
        <FieldLegend variant="label">{TEXTOS.abrirEm}</FieldLegend>
        <RadioGroup
          aria-label={TEXTOS.abrirEm}
          value={visaoInicial}
          onValueChange={(valor) => {
            if (ehVisao(valor)) {
              setVisaoInicial(valor);
              limparErro();
            }
          }}
          className="gap-4"
        >
          {VISOES.map((visao) => (
            <div key={visao} className="flex items-center gap-4">
              <RadioGroupItem value={visao} id={`${prefixo}-${visao}`} />
              <Label
                htmlFor={`${prefixo}-${visao}`}
                className="text-sm font-normal"
              >
                {NOME_DA_VISAO[visao]}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </FieldSet>
      {erro === null ? null : <FieldError>{erro}</FieldError>}
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          className="text-primary"
          onClick={aoFechar}
        >
          {TEXTOS.cancelar}
        </Button>
        <Button
          type="submit"
          disabled={salvando}
          className="h-9 rounded-full px-6"
        >
          {TEXTOS.salvar}
        </Button>
      </div>
    </form>
  );
}
