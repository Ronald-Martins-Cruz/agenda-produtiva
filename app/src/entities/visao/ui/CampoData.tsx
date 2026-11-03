import { useId } from "react";

import type { DataCivil } from "@/shared/lib/data-civil";
import { Input } from "@/shared/shadcn/input";
import { Label } from "@/shared/shadcn/label";

import { formatarDataDigitada, lerDataDigitada } from "../model/dataDigitada";
import { SeletorData } from "./_SeletorData";

type PropsCampoData = {
  rotulo: "De" | "Até";
  /** O texto do campo (dd/mm/aaaa, como o usuário o escreveu). */
  valor: string;
  /** O "hoje" do navegador, que o seletor destaca. */
  hoje: DataCivil;
  aoMudar: (texto: string) => void;
};

/**
 * Rótulo, campo de texto dd/mm/aaaa e o botão que abre o seletor de data: o
 * "De" e o "Até" do Personalizado da Análise e da meta de período fixo (fase
 * 59, que o trouxe da Análise para cá). No compacto, divide a linha com o
 * outro campo: numa tela estreita, o campo de texto encolhe (o `Input` do
 * shadcn tem `min-w-0`).
 */
export function CampoData({ rotulo, valor, hoje, aoMudar }: PropsCampoData) {
  const id = useId();
  const lida = lerDataDigitada(valor);

  return (
    <div className="flex items-center gap-2 max-largo:min-w-0 max-largo:flex-1">
      <Label htmlFor={id} className="shrink-0 text-xs text-muted-foreground">
        {rotulo}
      </Label>
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd/mm/aaaa"
        value={valor}
        onChange={(evento) => {
          aoMudar(evento.target.value);
        }}
        aria-invalid={lida.tipo === "invalida"}
        className="h-8 w-28 text-xs"
      />
      <SeletorData
        rotulo={rotulo}
        selecionada={lida.tipo === "valida" ? lida.data : null}
        hoje={hoje}
        aoEscolher={(data) => {
          aoMudar(formatarDataDigitada(data));
        }}
      />
    </div>
  );
}
