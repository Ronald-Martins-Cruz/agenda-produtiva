import { DURACAO_MAXIMA_MINUTOS } from "@/shared/config/constantes";
import {
  duracaoValida,
  duracaoVazia,
  textoDaDuracao,
  type DuracaoDigitada,
} from "@/shared/lib/duracao";
import { Input } from "@/shared/shadcn/input";

const MINUTOS_NA_HORA = 60;
/** O que as caixas aceitam: as horas até as da maior duração (23), os minutos até 59. */
const HORAS_MAXIMAS = Math.floor(DURACAO_MAXIMA_MINUTOS / MINUTOS_NA_HORA);
const MINUTOS_MAXIMOS = MINUTOS_NA_HORA - 1;
/** O aviso embaixo do campo quando o que foi digitado não é uma duração. */
const AVISO_DA_DURACAO = `Entre 1 min e ${textoDaDuracao(DURACAO_MAXIMA_MINUTOS)}.`;

type PropsCampoDuracao = {
  /**
   * O nome do campo: o do grupo (o que o E2E procura, com as caixas e o
   * aviso dentro) e o texto antes das caixas ("Duração"; na fase 58, o do
   * tempo realizado).
   */
  rotulo: string;
  /** O que as duas caixas mostram; quem usa guarda e valida (`duracaoValida`). */
  valor: DuracaoDigitada;
  aoMudar: (valor: DuracaoDigitada) => void;
  /**
   * O campo vazio é um valor (a de dia inteiro sem duração). Sem isso, o
   * vazio fica marcado como inválido, e quem usa não salva.
   */
  vazioValido: boolean;
};

/**
 * O campo de duração (fase 56): duas caixas numéricas, horas e minutos, de
 * 1 min a `DURACAO_MAXIMA_MINUTOS` (23 h 59). Não guarda estado: quem usa
 * controla o valor e decide se pode salvar (`duracaoValida(valor,
 * vazioValido)`, de `@/shared/lib/duracao`). Fora do intervalo, as caixas
 * ficam marcadas e o aviso diz o intervalo; o vazio só é marcado quando não
 * vale (`vazioValido`), sem aviso, como o término incompleto.
 */
export function CampoDuracao({ rotulo, valor, aoMudar, vazioValido }: PropsCampoDuracao) {
  const valida = duracaoValida(valor, vazioValido);
  const comAviso = !valida && !duracaoVazia(valor);
  return (
    <div role="group" aria-label={rotulo} className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm">{rotulo}</span>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            inputMode="numeric"
            aria-label="Horas"
            aria-invalid={!valida}
            min={0}
            max={HORAS_MAXIMAS}
            step={1}
            value={valor.horas}
            onChange={(evento) => {
              aoMudar({ ...valor, horas: evento.target.value });
            }}
            className="w-18"
          />
          <span aria-hidden className="text-sm text-muted-foreground">
            h
          </span>
          <Input
            type="number"
            inputMode="numeric"
            aria-label="Minutos"
            aria-invalid={!valida}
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
      </div>
      {comAviso ? <p className="text-sm text-destructive">{AVISO_DA_DURACAO}</p> : null}
    </div>
  );
}
