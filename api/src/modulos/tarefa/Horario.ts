import { DURACAO_PADRAO_MINUTOS } from "../../config/constantes.js";
import { EntradaInvalidaException } from "../../excecoes/EntradaInvalidaException.js";
import { STATUS_ENTRADA_INVALIDA } from "./ValidadorTarefa.js";

/**
 * A hora e o termino de uma tarefa ou ocorrencia (design 2), em `HH:mm`. Os
 * dois existem juntos, ou nenhum (dia inteiro), e o termino e diferente da
 * hora. Um termino menor que a hora e no dia seguinte (23:00 - 07:00).
 */
export type Horario = { hora: string | null; horaFim: string | null };

/** O que o corpo pede: `undefined` = nao enviado; `null` = sem hora (ou sem termino). */
type HorarioPedido = { hora?: string | null; horaFim?: string | null };

const MINUTOS_NA_HORA = 60;
const MINUTOS_NO_DIA = 24 * MINUTOS_NA_HORA;
const MEIA_NOITE = "00:00";

function emMinutos(hora: string): number {
  const [horas = 0, minutos = 0] = hora.split(":").map(Number);
  return horas * MINUTOS_NA_HORA + minutos;
}

function deMinutos(total: number): string {
  const minutos = ((total % MINUTOS_NO_DIA) + MINUTOS_NO_DIA) % MINUTOS_NO_DIA;
  const horas = Math.floor(minutos / MINUTOS_NA_HORA);
  return `${String(horas).padStart(2, "0")}:${String(minutos % MINUTOS_NA_HORA).padStart(2, "0")}`;
}

/** A duracao de `hora` a `horaFim`, dando a volta na meia-noite: de 1 a 1439 min. */
export function duracaoEmMinutos(hora: string, horaFim: string): number {
  return (emMinutos(horaFim) - emMinutos(hora) + MINUTOS_NO_DIA) % MINUTOS_NO_DIA;
}

/**
 * O horario que fica depois de um pedido (design 2 e 5.8), sobre `base`, que
 * da o que nao veio:
 *
 * - so `horaFim`: muda o termino;
 * - `hora` sem `horaFim`: mantem a duracao de `duracaoDe` (a ocorrencia pedida)
 *   ou, se ela e de dia inteiro, usa `DURACAO_PADRAO_MINUTOS`. E o mover: o
 *   arraste manda so a hora;
 * - `hora: null`: o termino vai junto;
 * - os dois: valem como vieram.
 *
 * Responde 422 quando o resultado tem termino sem hora, hora sem termino ou
 * o termino igual a hora.
 */
export function resolverHorario(
  base: Horario,
  duracaoDe: Horario,
  pedido: HorarioPedido,
): Horario {
  const hora = pedido.hora === undefined ? base.hora : pedido.hora;
  const horaFim = terminoPedido(base, duracaoDe, pedido, hora);

  if (hora === null && horaFim !== null) {
    throw entradaInvalida("horaFim: horaFim so existe com hora");
  }
  if (hora !== null && horaFim === null) {
    throw entradaInvalida("horaFim: horaFim e obrigatorio quando ha hora");
  }
  if (hora !== null && horaFim === hora) {
    throw entradaInvalida("horaFim: horaFim deve ser diferente de hora");
  }

  return { hora, horaFim };
}

/**
 * Termina no dia seguinte, depois da meia-noite: tem uma parte na manha do
 * dia seguinte. A que termina a 00:00 em ponto nao atravessa.
 */
export function atravessaMeiaNoite({ hora, horaFim }: Horario): boolean {
  return hora !== null && horaFim !== null && horaFim !== MEIA_NOITE && horaFim < hora;
}

/** O termino antes de conferir: o pedido, o da base ou o que mantem a duracao. */
function terminoPedido(
  base: Horario,
  duracaoDe: Horario,
  pedido: HorarioPedido,
  hora: string | null,
): string | null {
  if (pedido.horaFim !== undefined) {
    return pedido.horaFim;
  }
  if (pedido.hora === undefined) {
    return base.horaFim;
  }
  if (hora === null) {
    return null;
  }
  return deMinutos(emMinutos(hora) + duracaoOuPadrao(duracaoDe));
}

function duracaoOuPadrao({ hora, horaFim }: Horario): number {
  return hora !== null && horaFim !== null
    ? duracaoEmMinutos(hora, horaFim)
    : DURACAO_PADRAO_MINUTOS;
}

function entradaInvalida(mensagem: string): EntradaInvalidaException {
  return new EntradaInvalidaException([mensagem], STATUS_ENTRADA_INVALIDA);
}
