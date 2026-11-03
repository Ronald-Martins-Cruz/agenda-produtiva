import {
  CalendarDaysIcon,
  ChartPieIcon,
  KanbanIcon,
  TagsIcon,
  TargetIcon,
  type LucideIcon,
} from "lucide-react";

import type { Tela } from "../model";

/** O `id` da gaveta de navegação, alvo do `aria-controls` do ≡. */
export const ID_GAVETA = "gaveta-navegacao";

/** O nome acessível da gaveta (landmark `navigation`). */
export const NOME_DA_GAVETA = "Gaveta de navegação";

/** O nome de cada tela no link da gaveta. */
export const NOME_DA_TELA: Record<Tela, string> = {
  agenda: "Agenda",
  backlog: "Backlog",
  metas: "Metas",
  analise: "Análise",
  categorias: "Categorias",
};

/** O ícone de cada tela no link da gaveta. */
export const ICONE_DA_TELA: Record<Tela, LucideIcon> = {
  agenda: CalendarDaysIcon,
  backlog: KanbanIcon,
  metas: TargetIcon,
  analise: ChartPieIcon,
  categorias: TagsIcon,
};
