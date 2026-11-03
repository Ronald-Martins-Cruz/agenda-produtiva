// A tela Metas (fase 59): os tipos e o cadastro de `/metas` e a lista com o
// progresso. O painel "Metas da semana" (fase 60): o tipo e a consulta de
// `GET /metas/semana`.
export {
  ehMedidaMeta,
  ehPeriodoMeta,
  MEDIDAS_META,
  MetaComProgresso,
  PERIODOS_META,
  ProgressoDaMeta,
  VigenciaDaMeta,
} from "./model";
export type {
  DadosNovaMeta,
  MedidaMeta,
  MudancasMeta,
  PeriodoMeta,
  SituacaoMeta,
  VereditoMeta,
} from "./model";
export { CadastroDeMetasService, cadastroDeMetasService } from "./api";
export { useListaDeMetas } from "./ui";
export type { ListaDeMetas } from "./ui";
export { MetaDaSemana } from "./model/MetaDaSemana";
export { ProgressoDaMetaDaSemana } from "./model/ProgressoDaMetaDaSemana";
export {
  MetasDaSemanaService,
  metasDaSemanaService,
} from "./api/MetasDaSemanaService";
