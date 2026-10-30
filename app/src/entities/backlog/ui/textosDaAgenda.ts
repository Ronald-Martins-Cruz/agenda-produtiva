import {
  diaDaSemanaAbreviado,
  partesDe,
  type DataCivil,
} from "@/shared/lib/data-civil";

import { diaDaEntrada, type ItemBacklog, type TarefaAgendadaDoItem } from "../model";

function doisDigitos(numero: number): string {
  return String(numero).padStart(2, "0");
}

/** "qui, 08/10": o dia da semana abreviado, sem o ponto, com o dia e o mês. */
export function diaCurto(data: DataCivil): string {
  const { mes, dia } = partesDe(data);
  const semana = diaDaSemanaAbreviado(data).replace(/\.$/, "");
  return `${semana}, ${doisDigitos(dia)}/${doisDigitos(mes)}`;
}

/**
 * "24/09/2026": o dia civil local da entrada do item (o instante `criadoEm`),
 * ou "" se o texto não é um instante.
 */
export function dataDaEntrada(instante: string): string {
  const entrada = diaDaEntrada(instante);
  if (entrada === null) {
    return "";
  }
  const { ano, mes, dia } = partesDe(entrada);
  return `${doisDigitos(dia)}/${doisDigitos(mes)}/${String(ano)}`;
}

/** A marca da agenda no cartão (design §5.13), e de que tipo ela é. */
export type MarcaDaAgenda = {
  tipo: "agendado" | "atrasado" | "naoFiz";
  texto: string;
};

/** "qui, 08/10", ou "qui, 08/10 · 14:00" com hora. */
function textoDoAgendado(tarefa: TarefaAgendadaDoItem): string {
  const dia = diaCurto(tarefa.data);
  return tarefa.hora === null ? dia : `${dia} · ${tarefa.hora}`;
}

/**
 * A marca da agenda de um item, pela situação que a API deu contra o hoje do
 * navegador: agendado ("qui, 08/10 · 14:00"), atrasado ("Atrasado desde seg,
 * 05/10") ou, sem agenda, a última tentativa ("Não fiz em seg, 05/10"). Sem
 * nada disso (ou sem a situação), `null`: o cartão não tem marca. O item fora
 * do quadro (concluído ou descartado) também não tem.
 */
export function marcaDaAgenda(item: ItemBacklog): MarcaDaAgenda | null {
  const { tarefaAgendada, ultimaNaoFeita, situacaoAgendamento } = item;
  if (item.situacao !== "quadro") {
    return null;
  }
  if (situacaoAgendamento === "sem_agenda") {
    return ultimaNaoFeita === null
      ? null
      : { tipo: "naoFiz", texto: `Não fiz em ${diaCurto(ultimaNaoFeita)}` };
  }
  if (situacaoAgendamento === null || tarefaAgendada === null) {
    return null;
  }
  return situacaoAgendamento === "atrasado"
    ? {
        tipo: "atrasado",
        texto: `Atrasado desde ${diaCurto(tarefaAgendada.data)}`,
      }
    : { tipo: "agendado", texto: textoDoAgendado(tarefaAgendada) };
}
