import type { MedidaMeta } from "@/entities/meta";
import { META_HORAS_MAXIMAS, META_VEZES_MAXIMA } from "@/shared/config/constantes";

/**
 * O valor da meta como está nos campos: um número (o percentual ou as
 * vezes) ou, nas horas, as horas e os minutos. Pode estar vazio ou ser
 * qualquer coisa enquanto o usuário digita; quem decide o que grava é a API.
 */
export type ValorDigitado = { numero: string; horas: string; minutos: string };

export const VALOR_VAZIO: ValorDigitado = { numero: "", horas: "", minutos: "" };

/** O maior percentual: a produtividade vai de 1 a 100% (unidade, não comportamento). */
export const PERCENTUAL_MAXIMO = 100;
const MINUTOS_NA_HORA = 60;
const NUMERO_INTEIRO = /^\d+$/;

/** O inteiro de uma caixa, ou `null` (vazia, ou não é um inteiro). */
function inteiro(texto: string): number | null {
  const limpo = texto.trim();
  return NUMERO_INTEIRO.test(limpo) ? Number(limpo) : null;
}

/** O valor que a medida aceita, na unidade gravada: de 1 ao máximo dela. */
function dentroDaFaixa(valor: number, maximo: number): number | null {
  return valor >= 1 && valor <= maximo ? valor : null;
}

/** A caixa das horas ou dos minutos: a vazia vale zero (só a outra preenchida). */
function caixa(texto: string): number | null {
  return texto.trim() === "" ? 0 : inteiro(texto);
}

/** As horas e os minutos digitados, em minutos, ou `null` (vazias, ou os minutos passam de 59). */
function minutosDigitados({ horas, minutos }: ValorDigitado): number | null {
  const h = caixa(horas);
  const m = caixa(minutos);
  if (valorVazio("horas", { numero: "", horas, minutos }) || h === null || m === null) {
    return null;
  }
  return m < MINUTOS_NA_HORA ? h * MINUTOS_NA_HORA + m : null;
}

/**
 * O valor na unidade que a API grava (escopo v3.2 §3.1): o percentual, de 1
 * a 100; as vezes, de 1 a `META_VEZES_MAXIMA`; as horas em minutos, de 1 min
 * a `META_HORAS_MAXIMAS` h (só uma das caixas preenchida vale com a outra em
 * zero, e os minutos vão de 0 a 59). `null` se não vale.
 */
export function valorDaMeta(medida: MedidaMeta, digitado: ValorDigitado): number | null {
  if (medida === "horas") {
    const minutos = minutosDigitados(digitado);
    return minutos === null
      ? null
      : dentroDaFaixa(minutos, META_HORAS_MAXIMAS * MINUTOS_NA_HORA);
  }
  const numero = inteiro(digitado.numero);
  if (numero === null) {
    return null;
  }
  return dentroDaFaixa(numero, medida === "vezes" ? META_VEZES_MAXIMA : PERCENTUAL_MAXIMO);
}

/** Nada foi digitado ainda (o campo vazio não avisa, só não deixa salvar). */
export function valorVazio(medida: MedidaMeta, digitado: ValorDigitado): boolean {
  return medida === "horas"
    ? digitado.horas.trim() === "" && digitado.minutos.trim() === ""
    : digitado.numero.trim() === "";
}

/** O valor gravado nos campos: 80 dá "80"; nas horas, 510 dá "8" e "30". */
export function valorDigitado(medida: MedidaMeta, valor: number): ValorDigitado {
  if (medida === "horas") {
    return {
      numero: "",
      horas: String(Math.floor(valor / MINUTOS_NA_HORA)),
      minutos: String(valor % MINUTOS_NA_HORA),
    };
  }
  return { ...VALOR_VAZIO, numero: String(valor) };
}
