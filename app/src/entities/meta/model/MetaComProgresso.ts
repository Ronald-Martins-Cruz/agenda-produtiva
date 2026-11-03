import { dataCivil, type DataCivil } from "@/shared/lib/data-civil";

import {
  ehMedidaMeta,
  ehPeriodoMeta,
  ehSituacaoMeta,
  type MedidaMeta,
  type PeriodoMeta,
  type SituacaoMeta,
} from "./definicaoDaMeta";
import { ProgressoDaMeta } from "./ProgressoDaMeta";
import { VigenciaDaMeta } from "./VigenciaDaMeta";

/**
 * Uma meta do `GET /metas?hoje` (handoffs 54 e 57): a definição (o alvo, com
 * `categoriaId` nulo para todas as tarefas; a medida; o período; as datas; as
 * vigências do valor), a situação contra o hoje, o período atual e, na
 * semanal, o histórico das semanas anteriores a ele, da mais recente para a
 * mais antiga. O período atual e o histórico dão juntos todas as semanas, sem
 * repetir nenhuma; na fixa, o histórico é vazio.
 */
export class MetaComProgresso {
  constructor(
    public readonly id: number,
    public readonly categoriaId: number | null,
    public readonly medida: MedidaMeta,
    public readonly periodo: PeriodoMeta,
    public readonly de: DataCivil,
    /** Na semanal, nulo em andamento; o sábado da última semana depois de encerrada. */
    public readonly ate: DataCivil | null,
    public readonly valores: readonly VigenciaDaMeta[],
    public readonly situacao: SituacaoMeta,
    public readonly periodoAtual: ProgressoDaMeta,
    public readonly historico: readonly ProgressoDaMeta[],
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({
    id,
    categoriaId,
    medida,
    periodo,
    de,
    ate,
    valores,
    situacao,
    periodoAtual,
    historico,
  }: any): MetaComProgresso {
    return new MetaComProgresso(
      Number(id),
      categoriaId === null || categoriaId === undefined ? null : Number(categoriaId),
      ehMedidaMeta(medida) ? medida : "vezes",
      ehPeriodoMeta(periodo) ? periodo : "semanal",
      dataCivil(String(de)),
      ate === null || ate === undefined ? null : dataCivil(String(ate)),
      Array.isArray(valores) ? valores.map((dado) => VigenciaDaMeta.deObjeto(dado)) : [],
      ehSituacaoMeta(situacao) ? situacao : "em_andamento",
      ProgressoDaMeta.deObjeto(periodoAtual),
      Array.isArray(historico) ? historico.map((dado) => ProgressoDaMeta.deObjeto(dado)) : [],
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
