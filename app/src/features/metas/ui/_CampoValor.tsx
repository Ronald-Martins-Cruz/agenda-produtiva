import { useId } from "react";

import type { MedidaMeta } from "@/entities/meta";
import { META_HORAS_MAXIMAS, META_VEZES_MAXIMA } from "@/shared/config/constantes";
import { Input } from "@/shared/shadcn/input";
import { Label } from "@/shared/shadcn/label";

import { PERCENTUAL_MAXIMO, valorDaMeta, valorVazio, type ValorDigitado } from "../model";
import { AVISO_DO_VALOR, TEXTOS, UNIDADE_DO_VALOR } from "./_textos";

/** Os minutos de uma caixa vão de 0 a 59; o resto é hora. */
const MINUTOS_MAXIMOS = 59;

type PropsCampoValor = {
  medida: MedidaMeta;
  valor: ValorDigitado;
  aoMudar: (valor: ValorDigitado) => void;
};

/**
 * O valor da meta, na unidade da medida (escopo v3.2 §3.1): o percentual
 * (1 a 100), as vezes (1 a `META_VEZES_MAXIMA`) ou as horas e os minutos (de
 * 1 min a `META_HORAS_MAXIMAS` h), como o campo de duração. Fora da faixa, a
 * caixa fica marcada e o aviso diz a faixa; vazio, só não deixa salvar.
 */
export function CampoValor({ medida, valor, aoMudar }: PropsCampoValor) {
  const id = useId();
  const valido = valorDaMeta(medida, valor) !== null;
  const comAviso = !valido && !valorVazio(medida, valor);

  return (
    <div className="flex flex-col gap-1">
      {medida === "horas" ? (
        <div role="group" aria-label={TEXTOS.valor} className="flex flex-wrap items-center gap-2">
          <span className="w-20 text-sm">{TEXTOS.valor}</span>
          <Input
            type="number"
            inputMode="numeric"
            aria-label="Horas"
            aria-invalid={comAviso}
            min={0}
            max={META_HORAS_MAXIMAS}
            step={1}
            value={valor.horas}
            onChange={(evento) => {
              aoMudar({ ...valor, horas: evento.target.value });
            }}
            className="w-20"
          />
          <span aria-hidden className="text-sm text-muted-foreground">
            h
          </span>
          <Input
            type="number"
            inputMode="numeric"
            aria-label="Minutos"
            aria-invalid={comAviso}
            min={0}
            max={MINUTOS_MAXIMOS}
            step={1}
            value={valor.minutos}
            onChange={(evento) => {
              aoMudar({ ...valor, minutos: evento.target.value });
            }}
            className="w-18"
          />
          <span aria-hidden className="text-sm text-muted-foreground">
            min
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Label htmlFor={id} className="w-20 font-normal">
            {TEXTOS.valor}
          </Label>
          <Input
            id={id}
            type="number"
            inputMode="numeric"
            aria-invalid={comAviso}
            min={1}
            max={medida === "vezes" ? META_VEZES_MAXIMA : PERCENTUAL_MAXIMO}
            step={1}
            value={valor.numero}
            onChange={(evento) => {
              aoMudar({ ...valor, numero: evento.target.value });
            }}
            className="w-24"
          />
          <span aria-hidden className="text-sm text-muted-foreground">
            {UNIDADE_DO_VALOR[medida]}
          </span>
        </div>
      )}
      {comAviso ? <p className="text-sm text-destructive">{AVISO_DO_VALOR[medida]}</p> : null}
    </div>
  );
}
