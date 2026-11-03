import {
  analiseDaAgenda,
  caminhoDaAnalise,
  caminhoDaVisao,
  dataDosSegmentos,
  ehVisao,
  semanaDaAnalise,
  type Visao,
} from "@/entities/visao";
import type { DestinosDaGaveta, Tela } from "@/features/casca";
import type { DataCivil } from "@/shared/lib/data-civil";

/** Uma agenda aberta: a visão e a data da URL. */
export type AgendaAberta = { visao: Visao; data: DataCivil };

const CAMINHO_BACKLOG = "/backlog";
const CAMINHO_METAS = "/metas";
const CAMINHO_CATEGORIAS = "/categorias";
const CAMINHO_RAIZ = "/";

function segmentosDe(pathname: string): string[] {
  return pathname.split("/").filter((parte) => parte !== "");
}

/**
 * A tela de um caminho sob a casca: `/analise/...`, `/backlog`, `/metas`,
 * `/categorias` ou a agenda.
 */
export function telaDoCaminho(pathname: string): Tela {
  const [primeiro] = segmentosDe(pathname);
  if (
    primeiro === "analise" ||
    primeiro === "backlog" ||
    primeiro === "metas" ||
    primeiro === "categorias"
  ) {
    return primeiro;
  }
  return "agenda";
}

/**
 * A agenda de um caminho já canônico (`/semana/2026/10/6`), ou `null` (a
 * raiz, ou um caminho que a rota da agenda ainda vai corrigir).
 */
export function agendaDoCaminho(pathname: string): AgendaAberta | null {
  const [visao, ano, mes, dia] = segmentosDe(pathname);
  if (!ehVisao(visao)) {
    return null;
  }
  const data = dataDosSegmentos({ ano, mes, dia });
  return data !== null && caminhoDaVisao(visao, data) === pathname
    ? { visao, data }
    : null;
}

type Situacao = {
  tela: Tela;
  pathname: string;
  /** A agenda aberta agora, ou a última aberta na aba, ou `null`. */
  agenda: AgendaAberta | null;
  hoje: DataCivil;
};

/**
 * Para onde cada link da gaveta leva:
 * - Agenda: a agenda aberta agora, ou a última aberta na aba, ou a raiz;
 * - Backlog: `/backlog`;
 * - Metas: `/metas`;
 * - Análise: a própria, se é ela a aberta; senão a semana do dia ou da
 *   semana da agenda, ou a semana de hoje;
 * - Categorias: `/categorias`.
 */
export function destinosDaGaveta({
  tela,
  pathname,
  agenda,
  hoje,
}: Situacao): DestinosDaGaveta {
  const periodo =
    agenda === null ? semanaDaAnalise(hoje) : analiseDaAgenda(agenda.data);
  return {
    agenda:
      agenda === null ? CAMINHO_RAIZ : caminhoDaVisao(agenda.visao, agenda.data),
    backlog: CAMINHO_BACKLOG,
    metas: CAMINHO_METAS,
    analise: tela === "analise" ? pathname : caminhoDaAnalise(periodo),
    categorias: CAMINHO_CATEGORIAS,
  };
}
