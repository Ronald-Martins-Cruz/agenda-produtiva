import type { DadosAgendamento } from "@/entities/backlog";
import { duracaoDoQuando, quandoValido, terminoPadrao } from "@/entities/tarefa";
import { ehDataCivil, type DataCivil } from "@/shared/lib/data-civil";
import { DURACAO_VAZIA, type DuracaoDigitada } from "@/shared/lib/duracao";
import { horaDosMinutos } from "@/shared/lib/hora";

const MINUTOS_NA_HORA = 60;
const MINUTOS_NO_DIA = 24 * MINUTOS_NA_HORA;

/**
 * O formulário do Agendar (e do "Não fiz e agendar de novo"), como está na
 * tela: a data, "Dia inteiro" e o início e o término (o texto dos campos).
 * Com "Dia inteiro", o horário é ignorado, e vale a `duracao` (fase 56), que
 * começa vazia; sem ele, ela é ignorada.
 */
export type FormularioAgendar = {
  data: string;
  diaInteiro: boolean;
  hora: string;
  horaFim: string;
  duracao: DuracaoDigitada;
};

/**
 * O próximo horário cheio depois de `minutos` (o minuto do dia de agora):
 * às 10:00 ou 10:40, 11:00; depois das 23:00, 00:00. É o que o formulário
 * deixa no início para quem desmarcar "Dia inteiro", como a criação.
 */
export function proximaHoraCheia(minutos: number): string {
  const proxima = (Math.floor(minutos / MINUTOS_NA_HORA) + 1) * MINUTOS_NA_HORA;
  return horaDosMinutos(proxima % MINUTOS_NO_DIA);
}

/**
 * O formulário que abre: hoje, sem hora ("Dia inteiro", como o item), com
 * `horaSugerida` e o término dela (`terminoPadrao`) guardados nos campos.
 */
export function formularioAgendarInicial(
  hoje: DataCivil,
  horaSugerida: string,
): FormularioAgendar {
  return {
    data: hoje,
    diaInteiro: true,
    hora: horaSugerida,
    horaFim: terminoPadrao(horaSugerida),
    duracao: DURACAO_VAZIA,
  };
}

/**
 * O corpo do agendar, ou `null` enquanto não dá para salvar: a data
 * inválida, com "Dia inteiro" a duração fora de 1 min a 23 h 59, ou, sem
 * ele, o início e o término incompletos ou iguais (as validações do popover
 * rápido). Quem decide o que vale é a API.
 */
export function dadosDoAgendamento(
  formulario: FormularioAgendar,
): DadosAgendamento | null {
  const { data, diaInteiro, hora, horaFim } = formulario;
  if (!ehDataCivil(data) || !quandoValido(formulario)) {
    return null;
  }
  const duracaoMinutos = duracaoDoQuando(formulario);
  return diaInteiro
    ? { data, hora: null, horaFim: null, duracaoMinutos }
    : { data, hora, horaFim, duracaoMinutos };
}
