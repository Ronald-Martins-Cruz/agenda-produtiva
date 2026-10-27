export { VISOES, ehVisao } from "./model/Visao";
export type { Visao } from "./model/Visao";
export { contem, deslocar, periodoDaVisao } from "./model/periodo";
export type { Periodo } from "./model/periodo";
export { ehDataExibivel } from "./model/limites";
export { caminhoDaVisao, dataDosSegmentos } from "./model/rota";
export type { SegmentosData } from "./model/rota";
export {
  analiseDaAgenda,
  caminhoDaAnalise,
  deslocarAnalise,
  ehTipoDePeriodo,
  intervaloDaAnalise,
  periodoDosSegmentos,
  semanaDaAnalise,
  TIPOS_DE_PERIODO,
  trocarTipoDaAnalise,
} from "./model/periodoDaAnalise";
export type {
  PeriodoAnalise,
  TipoComReferencia,
  TipoDePeriodo,
} from "./model/periodoDaAnalise";
export { tituloCurtoDoPeriodo, tituloDoPeriodo } from "./ui/tituloDoPeriodo";
export { periodoCurtoDaAnalise, tituloDaAnalise } from "./ui/tituloDaAnalise";
