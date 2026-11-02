import { DURACAO_PADRAO_MINUTOS } from "../../config/constantes.js";
import { EntradaInvalidaException } from "../../excecoes/EntradaInvalidaException.js";
import { STATUS_ENTRADA_INVALIDA } from "./ValidadorTarefa.js";

/**
 * A hora e o termino de uma tarefa ou ocorrencia (design 2), em `HH:mm`, e a
 * duracao da de dia inteiro (fase 53), em minutos. A hora e o termino existem
 * juntos, ou nenhum (dia inteiro), e o termino e diferente da hora. Um termino
 * menor que a hora e no dia seguinte (23:00 - 07:00). A duracao so existe sem
 * hora: na tarefa com hora, ela e `horaFim - hora`.
 */
export type Horario = {
  hora: string | null;
  horaFim: string | null;
  duracaoMinutos: number | null;
};

/** O que o corpo pede: `undefined` = nao enviado; `null` = sem hora, termino ou duracao. */
type HorarioPedido = {
  hora?: string | null;
  horaFim?: string | null;
  duracaoMinutos?: number | null;
};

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
function duracaoEmMinutos(hora: string, horaFim: string): number {
  return (emMinutos(horaFim) - emMinutos(hora) + MINUTOS_NO_DIA) % MINUTOS_NO_DIA;
}

/**
 * A duracao de um horario (fase 53): a do inicio ao termino, na com hora; a
 * coluna, na de dia inteiro; nula na de dia inteiro sem duracao.
 */
export function duracaoDoHorario({ hora, horaFim, duracaoMinutos }: Horario): number | null {
  return hora !== null && horaFim !== null ? duracaoEmMinutos(hora, horaFim) : duracaoMinutos;
}

/**
 * O horario que fica depois de um pedido (design 2 e 5.8), sobre `base`, que
 * da o que nao veio:
 *
 * - so `horaFim`: muda o termino;
 * - `hora` sem `horaFim`: mantem a duracao de `duracaoDe` (a ocorrencia
 *   pedida): a do inicio ao termino ou, se ela e de dia inteiro, a dela, ou
 *   `DURACAO_PADRAO_MINUTOS` se ela nao tem. E o mover: o arraste manda so a
 *   hora;
 * - `hora: null`: o termino vai junto, e a duracao de `duracaoDe` fica na
 *   coluna (fase 53), a menos que `duracaoMinutos` venha;
 * - os dois: valem como vieram.
 *
 * A duracao so fica na de dia inteiro: com hora, ela e nula. Responde 422
 * quando o resultado tem termino sem hora, hora sem termino, o termino igual
 * a hora ou a duracao com hora.
 */
export function resolverHorario(
  base: Horario,
  duracaoDe: Horario,
  pedido: HorarioPedido,
): Horario {
  const hora = pedido.hora === undefined ? base.hora : pedido.hora;
  const horaFim = terminoPedido(base, duracaoDe, pedido, hora);
  const duracaoMinutos = duracaoPedida(base, duracaoDe, pedido, hora);

  if (hora === null && horaFim !== null) {
    throw entradaInvalida("horaFim: horaFim so existe com hora");
  }
  if (hora !== null && horaFim === null) {
    throw entradaInvalida("horaFim: horaFim e obrigatorio quando ha hora");
  }
  if (hora !== null && horaFim === hora) {
    throw entradaInvalida("horaFim: horaFim deve ser diferente de hora");
  }
  if (hora !== null && duracaoMinutos !== null) {
    throw entradaInvalida("duracaoMinutos: duracaoMinutos so existe sem hora");
  }

  return { hora, horaFim, duracaoMinutos };
}

/**
 * Termina no dia seguinte, depois da meia-noite: tem uma parte na manha do
 * dia seguinte. A que termina a 00:00 em ponto nao atravessa.
 */
export function atravessaMeiaNoite({ hora, horaFim }: Pick<Horario, "hora" | "horaFim">): boolean {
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

/**
 * A duracao antes de conferir (fase 53): a pedida; a de `duracaoDe` quando a
 * tarefa vai para o dia inteiro (`hora: null`); nula quando ela vai para a
 * grade; e a da base quando a hora nao vem.
 */
function duracaoPedida(
  base: Horario,
  duracaoDe: Horario,
  pedido: HorarioPedido,
  hora: string | null,
): number | null {
  if (pedido.duracaoMinutos !== undefined) {
    return pedido.duracaoMinutos;
  }
  if (pedido.hora === undefined) {
    return base.duracaoMinutos;
  }
  return hora === null ? duracaoDoHorario(duracaoDe) : null;
}

function duracaoOuPadrao(horario: Horario): number {
  return duracaoDoHorario(horario) ?? DURACAO_PADRAO_MINUTOS;
}

function entradaInvalida(mensagem: string): EntradaInvalidaException {
  return new EntradaInvalidaException([mensagem], STATUS_ENTRADA_INVALIDA);
}
