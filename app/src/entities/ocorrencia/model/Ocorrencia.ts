import { OrigemBacklog } from "@/entities/tarefa";
import { dataCivil, type DataCivil } from "@/shared/lib/data-civil";
import { minutosDaHora } from "@/shared/lib/hora";

import type { Situacao } from "./situacao";

const MINUTOS_NA_HORA = 60;
const MINUTOS_NO_DIA = 24 * MINUTOS_NA_HORA;

/** O número que a API manda, ou `null` quando ela manda nulo (ou nada). */
function numeroOuNulo(valor: unknown): number | null {
  return valor === null || valor === undefined ? null : Number(valor);
}

/**
 * Uma tarefa num dia, como `GET /ocorrencias` a devolve: a avulsa, ou uma
 * ocorrência de série já expandida pela API (o app não expande nada).
 * `dataOriginal` identifica a ocorrência de série (mesmo depois de movida) e
 * é `null` na avulsa; `data` é o dia em que ela está; `hora` é "HH:mm" ou
 * `null` (dia inteiro); `horaFim` é o término "HH:mm", que existe só com a
 * hora, e menor que ela quer dizer no dia seguinte (23:00 – 07:00).
 * `duracaoMinutos` é a duração da de dia inteiro (fase 56), ou `null` (sem
 * duração, e sempre com hora). `categoriaId` é a categoria (ou subcategoria) que dá a cor à tarefa
 * (fase 28): a da edição "Esta tarefa", se houver; senão, a da tarefa. Toda
 * tarefa tem uma (fase 27). `naoFeita` é o "Não fiz" (fase 33): a tarefa
 * fechada sem ser feita, que nunca vem junto com `concluida` (a API garante).
 * `minutosRealizados` é o tempo realizado informado da concluída com duração
 * (fase 58), ou `null`: sem tempo informado, ela foi feita no planejado.
 * `origemBacklog` é o item do backlog de onde a tarefa veio (fase 47), ou
 * `null`.
 *
 * `GET /ocorrencias` traz também, antes das outras, as da véspera de `de` que
 * atravessam a meia-noite (handoff 21): só a grade do Dia e da Semana as usa,
 * para desenhar a manhã delas.
 */
export class Ocorrencia {
  constructor(
    public readonly tarefaId: number,
    public readonly dataOriginal: DataCivil | null,
    public readonly data: DataCivil,
    public readonly hora: string | null,
    public readonly horaFim: string | null,
    public readonly duracaoMinutos: number | null,
    public readonly titulo: string,
    public readonly descricao: string,
    public readonly peso: number,
    public readonly categoriaId: number,
    public readonly concluida: boolean,
    public readonly naoFeita: boolean,
    public readonly minutosRealizados: number | null,
    public readonly repetida: boolean,
    public readonly origemBacklog: OrigemBacklog | null,
  ) {}

  /** Identidade estável na lista: a tarefa e, numa série, a data original. */
  get chave(): string {
    return `${String(this.tarefaId)}|${this.dataOriginal ?? ""}`;
  }

  /** Pendente, concluída ou "Não fiz". */
  get situacao(): Situacao {
    if (this.naoFeita) {
      return "naoFeita";
    }
    return this.concluida ? "concluida" : "pendente";
  }

  /** O minuto do dia em que começa (0 a 1439), ou `null` sem hora. */
  get minutos(): number | null {
    if (this.hora === null) {
      return null;
    }
    const [horas = 0, minutos = 0] = this.hora.split(":").map(Number);
    return horas * MINUTOS_NA_HORA + minutos;
  }

  /**
   * Quantos minutos a tarefa dura: do início ao término (de 1 a 1439; a que
   * atravessa a meia-noite conta até o término do dia seguinte), ou, na de
   * dia inteiro, a duração dela (fase 56); `null` na de dia inteiro sem
   * duração. Só para desenhar: quem grava o término e a duração é a API.
   */
  get duracao(): number | null {
    const inicio = this.minutos;
    if (inicio === null) {
      return this.duracaoMinutos;
    }
    if (this.horaFim === null) {
      return null;
    }
    return (minutosDaHora(this.horaFim) - inicio + MINUTOS_NO_DIA) % MINUTOS_NO_DIA;
  }

  /**
   * Em quanto tempo a concluída com duração foi feita (fase 58): o realizado
   * informado, ou o planejado sem ele. `null` na que não está concluída e na
   * de dia inteiro sem duração, que não têm tempo feito. Quem calcula os
   * pontos e as horas com ele é a API.
   */
  get minutosFeitos(): number | null {
    const planejado = this.duracao;
    if (!this.concluida || planejado === null) {
      return null;
    }
    return this.minutosRealizados ?? planejado;
  }

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({
    tarefaId,
    dataOriginal,
    data,
    hora,
    horaFim,
    duracaoMinutos,
    titulo,
    descricao,
    peso,
    categoriaId,
    concluida,
    naoFeita,
    minutosRealizados,
    repetida,
    origemBacklog,
  }: any): Ocorrencia {
    const original: unknown = dataOriginal ?? null;
    const horario: unknown = hora ?? null;
    const termino: unknown = horaFim ?? null;
    return new Ocorrencia(
      Number(tarefaId),
      original === null ? null : dataCivil(String(original)),
      dataCivil(String(data)),
      horario === null ? null : String(horario),
      termino === null ? null : String(termino),
      numeroOuNulo(duracaoMinutos),
      String(titulo),
      String(descricao ?? ""),
      Number(peso),
      Number(categoriaId),
      Boolean(concluida),
      Boolean(naoFeita),
      numeroOuNulo(minutosRealizados),
      Boolean(repetida),
      OrigemBacklog.ouNulo(origemBacklog),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
