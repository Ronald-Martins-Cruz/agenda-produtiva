import type { DataCivil } from "@/shared/lib/data-civil";

/**
 * O corpo do `POST /backlog/itens`: o título e a categoria (a raiz da lista
 * ou uma subcategoria dela); sem peso, a API usa 5, e sem descrição, "".
 */
export type DadosNovoItem = {
  titulo: string;
  categoriaId: number;
  peso?: number;
  descricao?: string;
};

/**
 * Um item do corpo do `POST /backlog/reordenar` (handoff 46): o
 * `categoriaId` é a lista de destino (a raiz). Se for a raiz da categoria
 * atual do item, ele continua na subcategoria; senão, passa à raiz, sem
 * subcategoria. A `ordem` é a posição na lista, a partir de 0.
 */
export type ItemReordenacao = {
  id: number;
  categoriaId: number;
  ordem: number;
};

/**
 * O corpo do `PATCH /backlog/itens/:id`: só os campos que mudaram. Trocar a
 * categoria para outra raiz põe o item no fim da lista nova (a API cuida).
 */
export type MudancasItem = {
  titulo?: string;
  descricao?: string;
  peso?: number;
  categoriaId?: number;
};

/**
 * O corpo do agendar e do "Não fiz e agendar de novo" (fase 47): a data e o
 * horário da tarefa nova (`hora` e `horaFim` "HH:mm", ou os dois `null` sem
 * hora) e a duração da de dia inteiro (fase 56; `null` sem ela e com hora).
 * O título, a descrição, o peso e a categoria vêm do item.
 */
export type DadosAgendamento = {
  data: DataCivil;
  hora: string | null;
  horaFim: string | null;
  duracaoMinutos: number | null;
};
