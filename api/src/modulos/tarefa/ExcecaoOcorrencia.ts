import { type DataCivil } from "../data-civil/DataCivil.js";

/** Os campos de uma ocorrencia editada, que valem no lugar dos da serie. */
export type EdicaoOcorrencia = {
  titulo: string;
  descricao: string;
  data: DataCivil;
  hora: string | null;
  horaFim: string | null;
  /** A duracao da de dia inteiro (fase 53), como na tarefa. */
  duracaoMinutos: number | null;
  peso: number;
  /**
   * A categoria da ocorrencia (fase 22), gravada em toda editada, como o peso
   * (a 007 a exige na editada).
   */
  categoriaId: number;
};

type DadosExcecaoOcorrencia = {
  tarefaId: number;
  dataOriginal: DataCivil;
  excluida: boolean;
  concluidaEm: Date | null;
  /** O "Nao fiz" (fase 33), nunca junto com `concluidaEm`. */
  naoFeitaEm: Date | null;
  /** O tempo realizado (fase 55), so com `concluidaEm`; nulo = o planejado. */
  minutosRealizados: number | null;
  edicao: EdicaoOcorrencia | null;
};

/**
 * Uma linha da tabela `ocorrencia`: o que difere da serie na ocorrencia da
 * `dataOriginal`. As outras ocorrencias sao virtuais (design 8.3).
 */
export class ExcecaoOcorrencia {
  readonly tarefaId: number;
  readonly dataOriginal: DataCivil;
  readonly excluida: boolean;
  readonly concluidaEm: Date | null;
  readonly naoFeitaEm: Date | null;
  readonly minutosRealizados: number | null;
  /** Nula quando a ocorrencia nao foi editada. */
  readonly edicao: EdicaoOcorrencia | null;

  constructor(dados: DadosExcecaoOcorrencia) {
    this.tarefaId = dados.tarefaId;
    this.dataOriginal = dados.dataOriginal;
    this.excluida = dados.excluida;
    this.concluidaEm = dados.concluidaEm;
    this.naoFeitaEm = dados.naoFeitaEm;
    this.minutosRealizados = dados.minutosRealizados;
    this.edicao = dados.edicao;
  }
}
