import { dataCivil, type DataCivil } from "@/shared/lib/data-civil";

import { SubcategoriaDoItem } from "./SubcategoriaDoItem";
import { TarefaAgendadaDoItem } from "./TarefaAgendadaDoItem";

/** Onde o item está: no quadro, concluído ou descartado (escopo v3.1 §1). */
export type SituacaoItemBacklog = "quadro" | "concluido" | "descartado";

const SITUACOES: readonly SituacaoItemBacklog[] = [
  "quadro",
  "concluido",
  "descartado",
];

function ehSituacao(valor: unknown): valor is SituacaoItemBacklog {
  return (SITUACOES as readonly unknown[]).includes(valor);
}

/**
 * A agenda do item contra o `hoje` da consulta (fase 47; a API decide): sem
 * tarefa ligada pendente, com ela de hoje em diante, ou com ela antes de hoje.
 */
export type SituacaoAgendamento = "sem_agenda" | "agendado" | "atrasado";

const SITUACOES_DE_AGENDAMENTO: readonly SituacaoAgendamento[] = [
  "sem_agenda",
  "agendado",
  "atrasado",
];

function situacaoAgendamentoOuNula(valor: unknown): SituacaoAgendamento | null {
  return (SITUACOES_DE_AGENDAMENTO as readonly unknown[]).includes(valor)
    ? (valor as SituacaoAgendamento)
    : null;
}

/** A data da última tentativa "Não fiz" (`{ data }`), ou `null`. */
function dataDaUltimaNaoFeita(valor: unknown): DataCivil | null {
  return typeof valor === "object" && valor !== null && "data" in valor
    ? dataCivil(String(valor.data))
    : null;
}

function instanteOuNulo(valor: unknown): string | null {
  return typeof valor === "string" ? valor : null;
}

/**
 * Um item do backlog, como a API o devolve (handoff 46): o título, a
 * descrição, o peso, a categoria (`categoriaId`, a raiz da lista ou uma
 * subcategoria dela, com a `subcategoria` para a etiqueta), a posição na
 * lista (`ordem`), a situação e os instantes (ISO). `criadoEm` é a entrada,
 * carimbada pela API, e não se edita.
 *
 * A marca da agenda (fase 47): `tarefaAgendada` é a tarefa ligada pendente
 * (inclusive atrasada), `ultimaNaoFeita` o dia da tentativa "Não fiz" mais
 * recente e `situacaoAgendamento` a situação contra o `hoje` da consulta
 * (`null` quando a consulta não o trouxe).
 */
export class ItemBacklog {
  constructor(
    public readonly id: number,
    public readonly titulo: string,
    public readonly descricao: string,
    public readonly peso: number,
    public readonly categoriaId: number,
    public readonly subcategoria: SubcategoriaDoItem | null,
    public readonly ordem: number,
    public readonly situacao: SituacaoItemBacklog,
    public readonly descartadoEm: string | null,
    public readonly concluidoEm: string | null,
    public readonly criadoEm: string,
    public readonly atualizadoEm: string,
    public readonly tarefaAgendada: TarefaAgendadaDoItem | null,
    public readonly ultimaNaoFeita: DataCivil | null,
    public readonly situacaoAgendamento: SituacaoAgendamento | null,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({
    id,
    titulo,
    descricao,
    peso,
    categoriaId,
    subcategoria,
    ordem,
    situacao,
    descartadoEm,
    concluidoEm,
    criadoEm,
    atualizadoEm,
    tarefaAgendada,
    ultimaNaoFeita,
    situacaoAgendamento,
  }: any): ItemBacklog {
    return new ItemBacklog(
      Number(id),
      String(titulo),
      typeof descricao === "string" ? descricao : "",
      Number(peso),
      Number(categoriaId),
      subcategoria === null || subcategoria === undefined
        ? null
        : SubcategoriaDoItem.deObjeto(subcategoria),
      Number(ordem),
      ehSituacao(situacao) ? situacao : "quadro",
      instanteOuNulo(descartadoEm),
      instanteOuNulo(concluidoEm),
      String(criadoEm),
      String(atualizadoEm),
      tarefaAgendada === null || tarefaAgendada === undefined
        ? null
        : TarefaAgendadaDoItem.deObjeto(tarefaAgendada),
      dataDaUltimaNaoFeita(ultimaNaoFeita),
      situacaoAgendamentoOuNula(situacaoAgendamento),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
