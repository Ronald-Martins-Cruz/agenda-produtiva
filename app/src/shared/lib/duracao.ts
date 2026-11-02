import { DURACAO_MAXIMA_MINUTOS } from "@/shared/config/constantes";

/**
 * Uma duração em minutos como texto, o formato da Análise (design §5.11) e
 * da carga planejada do cabeçalho dos dias (§4.3): um lugar só para os dois.
 * E a duração como o campo de duração a mostra e a lê (fase 56): as horas e
 * os minutos digitados, de 1 min a `DURACAO_MAXIMA_MINUTOS`.
 */
const MINUTOS_NA_HORA = 60;
const DIGITOS_DOS_MINUTOS = 2;
const NUMERO_INTEIRO = /^\d+$/;

/** "12 h 30", "12 h", "45 min" e "0 min"; os minutos em dois dígitos ("1 h 05"). */
export function textoDaDuracao(minutos: number): string {
  const horas = Math.floor(minutos / MINUTOS_NA_HORA);
  const resto = minutos % MINUTOS_NA_HORA;
  if (horas === 0) {
    return `${String(resto)} min`;
  }
  if (resto === 0) {
    return `${String(horas)} h`;
  }
  return `${String(horas)} h ${String(resto).padStart(DIGITOS_DOS_MINUTOS, "0")}`;
}

/**
 * As duas caixas do campo de duração como estão na tela: o texto das horas e
 * o dos minutos (podem estar vazios ou ser qualquer coisa enquanto o usuário
 * digita). Nada aqui grava: quem decide o que vale é a API.
 */
export type DuracaoDigitada = { horas: string; minutos: string };

/** O campo vazio: a duração que não foi informada. */
export const DURACAO_VAZIA: DuracaoDigitada = { horas: "", minutos: "" };

/** A duração nas caixas: 150 dá "2" e "30"; 45, "0" e "45"; sem duração, vazia. */
export function duracaoDigitada(minutos: number | null): DuracaoDigitada {
  if (minutos === null) {
    return DURACAO_VAZIA;
  }
  return {
    horas: String(Math.floor(minutos / MINUTOS_NA_HORA)),
    minutos: String(minutos % MINUTOS_NA_HORA),
  };
}

/** As duas caixas estão vazias. */
export function duracaoVazia({ horas, minutos }: DuracaoDigitada): boolean {
  return horas.trim() === "" && minutos.trim() === "";
}

/** O número de uma caixa (a vazia vale zero), ou `null` se não é um inteiro. */
function numeroDaCaixa(texto: string): number | null {
  const limpo = texto.trim();
  if (limpo === "") {
    return 0;
  }
  return NUMERO_INTEIRO.test(limpo) ? Number(limpo) : null;
}

/**
 * Os minutos digitados (2 h e 30 dá 150; só "2" nas horas, 120), ou `null`
 * se o campo está vazio ou não é uma duração: os minutos de 0 a 59, e o
 * total de 1 min a `DURACAO_MAXIMA_MINUTOS` (23 h 59).
 */
export function minutosDaDuracao(digitada: DuracaoDigitada): number | null {
  if (duracaoVazia(digitada)) {
    return null;
  }
  const horas = numeroDaCaixa(digitada.horas);
  const minutos = numeroDaCaixa(digitada.minutos);
  if (horas === null || minutos === null || minutos >= MINUTOS_NA_HORA) {
    return null;
  }
  const total = horas * MINUTOS_NA_HORA + minutos;
  return total > 0 && total <= DURACAO_MAXIMA_MINUTOS ? total : null;
}

/**
 * O campo pode ser salvo: uma duração de 1 min a 23 h 59, ou vazio quando
 * quem usa o campo aceita a falta dela (`vazioValido`).
 */
export function duracaoValida(digitada: DuracaoDigitada, vazioValido: boolean): boolean {
  return duracaoVazia(digitada) ? vazioValido : minutosDaDuracao(digitada) !== null;
}

/** As duas dizem a mesma duração ("2" e "" é "2" e "0"); se não são durações, o mesmo texto. */
export function mesmaDuracao(a: DuracaoDigitada, b: DuracaoDigitada): boolean {
  const ma = minutosDaDuracao(a);
  const mb = minutosDaDuracao(b);
  if (ma !== null || mb !== null) {
    return ma === mb;
  }
  return a.horas.trim() === b.horas.trim() && a.minutos.trim() === b.minutos.trim();
}
