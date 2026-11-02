import { DURACAO_PADRAO_MINUTOS } from "@/shared/config/constantes";
import {
  duracaoDigitada,
  duracaoValida,
  minutosDaDuracao,
  type DuracaoDigitada,
} from "@/shared/lib/duracao";
import { ehHora, horaDosMinutos, minutosDaHora } from "@/shared/lib/hora";

const MINUTOS_NO_DIA = 24 * 60;
/** O término à meia-noite em ponto: fecha o dia do início, sem parte no seguinte. */
const MEIA_NOITE = "00:00";

/**
 * O início e o término como estão nos campos da criação e da edição: "HH:mm",
 * ou o texto incompleto enquanto o usuário digita. Nada aqui grava: quem
 * decide o que vale é a API (fase 21), e isto só dá ao formulário o
 * comportamento do Google.
 */
export type HorarioDigitado = { hora: string; horaFim: string };

/** "HH:mm" `minutos` depois de `hora`, dando a volta na meia-noite. */
function somarMinutos(hora: string, minutos: number): string {
  return horaDosMinutos((minutosDaHora(hora) + minutos) % MINUTOS_NO_DIA);
}

/**
 * O término que vem com um início: `DURACAO_PADRAO_MINUTOS` depois dele
 * (15:30 → 16:30; 23:30 → 00:30), como o Google.
 */
export function terminoPadrao(hora: string): string {
  return somarMinutos(hora, DURACAO_PADRAO_MINUTOS);
}

/**
 * Os minutos do início ao término (0 a 1439; o término menor que o início é
 * no dia seguinte), ou `null` se algum dos dois não é uma hora.
 */
export function duracaoDoHorario(hora: string, horaFim: string): number | null {
  if (!ehHora(hora) || !ehHora(horaFim)) {
    return null;
  }
  return (minutosDaHora(horaFim) - minutosDaHora(hora) + MINUTOS_NO_DIA) % MINUTOS_NO_DIA;
}

/**
 * O horário com o início `hora`: o término anda junto, mantendo a duração
 * (15:30 – 17:15 com o início em 16:00 dá 16:00 – 17:45). Sem duração (um
 * dos campos estava incompleto), o término vem do padrão; com o início
 * incompleto, o término fica como está.
 */
export function comInicio(horario: HorarioDigitado, hora: string): HorarioDigitado {
  if (!ehHora(hora)) {
    return { ...horario, hora };
  }
  const duracao =
    duracaoDoHorario(horario.hora, horario.horaFim) ?? DURACAO_PADRAO_MINUTOS;
  return { hora, horaFim: somarMinutos(hora, duracao) };
}

/**
 * O término é no dia seguinte (23:00 – 07:00): menor que o início, e não a
 * meia-noite em ponto, que fecha o próprio dia (23:00 – 00:00), como a API e
 * a grade a tratam.
 */
export function atravessaMeiaNoite(hora: string, horaFim: string): boolean {
  return (
    ehHora(hora) &&
    ehHora(horaFim) &&
    horaFim !== MEIA_NOITE &&
    minutosDaHora(horaFim) < minutosDaHora(hora)
  );
}

/** O término igual ao início: não dura nada, e a API o recusa. */
export function terminoIgualAoInicio({ hora, horaFim }: HorarioDigitado): boolean {
  return duracaoDoHorario(hora, horaFim) === 0;
}

/** O par pode ser salvo: as duas horas completas e diferentes. */
export function horarioValido(horario: HorarioDigitado): boolean {
  const duracao = duracaoDoHorario(horario.hora, horario.horaFim);
  return duracao !== null && duracao > 0;
}

/**
 * O "quando" dos formulários da criação, da edição e do Agendar: o horário
 * digitado, "Dia inteiro" e a duração digitada da de dia inteiro (fase 56).
 */
export type QuandoDigitado = HorarioDigitado & {
  diaInteiro: boolean;
  duracao: DuracaoDigitada;
};

/**
 * Marcar ou desmarcar "Dia inteiro" leva a duração (escopo v3.2 §1). Marcar,
 * com `levarDuracao` (a edição de uma tarefa que já existe), põe na Duração a
 * do horário (14:00 – 16:30 dá 2 h 30); na tarefa nova, a Duração fica como
 * está (vazia, ao abrir). Desmarcar com uma duração põe o término no início
 * mais ela; sem duração, o horário fica como estava (na de dia inteiro, o
 * início sugerido e 1 h depois).
 */
export function comDiaInteiro(
  quando: QuandoDigitado,
  marcado: boolean,
  levarDuracao: boolean,
): QuandoDigitado {
  const { hora, horaFim, duracao } = quando;
  if (marcado) {
    const doHorario = duracaoDoHorario(hora, horaFim);
    const levada =
      levarDuracao && doHorario !== null && doHorario > 0
        ? duracaoDigitada(doHorario)
        : duracao;
    return { hora, horaFim, diaInteiro: true, duracao: levada };
  }
  const minutos = minutosDaDuracao(duracao);
  const termino =
    minutos !== null && ehHora(hora) ? somarMinutos(hora, minutos) : horaFim;
  return { hora, horaFim: termino, diaInteiro: false, duracao };
}

/**
 * O "quando" pode ser salvo: com "Dia inteiro", a duração vazia ou de 1 min
 * a 23 h 59; sem ele, o início e o término completos e diferentes.
 */
export function quandoValido(quando: QuandoDigitado): boolean {
  return quando.diaInteiro
    ? duracaoValida(quando.duracao, true)
    : horarioValido(quando);
}

/** A duração que vai para a API: a digitada com "Dia inteiro"; sem ele, ou vazia, `null`. */
export function duracaoDoQuando(quando: QuandoDigitado): number | null {
  return quando.diaInteiro ? minutosDaDuracao(quando.duracao) : null;
}
