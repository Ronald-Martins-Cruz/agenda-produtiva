import {
  caminhoDaVisao,
  dataDosSegmentos,
  ehVisao,
  type Visao,
} from "@/entities/visao";
import type { DestinosDaGaveta, Tela } from "@/features/casca";
import {
  analiseDaAgenda,
  caminhoDaAnalise,
  semanaDaAnalise,
} from "@/routes/analise/periodoDaAnalise";
import type { DataCivil } from "@/shared/lib/data-civil";

/** Uma agenda aberta: a visão e a data da URL. */
export type AgendaAberta = { visao: Visao; data: DataCivil };

const CAMINHO_CATEGORIAS = "/categorias";
const CAMINHO_RAIZ = "/";

function segmentosDe(pathname: string): string[] {
  return pathname.split("/").filter((parte) => parte !== "");
}

/** A tela de um caminho sob a casca: `/analise/...`, `/categorias` ou a agenda. */
export function telaDoCaminho(pathname: string): Tela {
  const [primeiro] = segmentosDe(pathname);
  if (primeiro === "analise") {
    return "analise";
  }
  return primeiro === "categorias" ? "categorias" : "agenda";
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
 * - Análise: a própria, se é ela a aberta; senão o período da agenda (Dia e
 *   Semana → a semana daquele dia; Mês → o mês), ou a semana de hoje;
 * - Categorias: `/categorias`.
 */
export function destinosDaGaveta({
  tela,
  pathname,
  agenda,
  hoje,
}: Situacao): DestinosDaGaveta {
  const periodo =
    agenda === null
      ? semanaDaAnalise(hoje)
      : analiseDaAgenda(agenda.visao, agenda.data);
  return {
    agenda:
      agenda === null ? CAMINHO_RAIZ : caminhoDaVisao(agenda.visao, agenda.data),
    analise: tela === "analise" ? pathname : caminhoDaAnalise(periodo),
    categorias: CAMINHO_CATEGORIAS,
  };
}
