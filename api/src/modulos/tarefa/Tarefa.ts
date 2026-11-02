import { type DataCivil } from "../data-civil/DataCivil.js";
import { type Repeticao } from "../repeticao/ValidadorRepeticao.js";

type DadosTarefa = {
  id: number;
  usuarioId: number;
  titulo: string;
  descricao: string;
  data: DataCivil;
  hora: string | null;
  /** Design 2: existe se e so se `hora` existe; menor que ela = no dia seguinte. */
  horaFim: string | null;
  /**
   * Fase 53: a duracao da de dia inteiro, em minutos (1 a 1439); nula na com
   * hora, cuja duracao vem de `hora` e `horaFim`, e na de dia inteiro sem ela.
   */
  duracaoMinutos: number | null;
  peso: number;
  /** A categoria ou subcategoria (fase 22), obrigatoria (fase 27). */
  categoriaId: number;
  concluidaEm: Date | null;
  /** O "Nao fiz" (fase 33): so na avulsa, e nunca junto com `concluidaEm`. */
  naoFeitaEm: Date | null;
  /**
   * O tempo realizado (fase 55), em minutos (1 a 1439): so na avulsa concluida
   * com duracao; nulo = o planejado.
   */
  minutosRealizados: number | null;
  repeticao: Repeticao | null;
  /** O item do backlog de que a avulsa veio (v3.1, fase 47); nula = nenhum. */
  origemBacklog: OrigemBacklog | null;
};

/** O item do backlog ligado a tarefa: o id e a entrada dele (`criado_em`). */
export type OrigemBacklog = {
  id: number;
  criadoEm: Date;
};

/**
 * Tarefa como existe no banco: avulsa (`repeticao` nula) ou serie. Na serie,
 * `data` e a primeira ocorrencia, ja normalizada, e `concluidaEm` e `naoFeitaEm`
 * ficam nulas (a conclusao e o "Nao fiz" de cada ocorrencia moram em
 * `ExcecaoOcorrencia`).
 */
export class Tarefa {
  readonly id: number;
  readonly usuarioId: number;
  readonly titulo: string;
  readonly descricao: string;
  readonly data: DataCivil;
  readonly hora: string | null;
  readonly horaFim: string | null;
  readonly duracaoMinutos: number | null;
  readonly peso: number;
  readonly categoriaId: number;
  readonly concluidaEm: Date | null;
  readonly naoFeitaEm: Date | null;
  readonly minutosRealizados: number | null;
  readonly repeticao: Repeticao | null;
  readonly origemBacklog: OrigemBacklog | null;

  constructor(dados: DadosTarefa) {
    this.id = dados.id;
    this.usuarioId = dados.usuarioId;
    this.titulo = dados.titulo;
    this.descricao = dados.descricao;
    this.data = dados.data;
    this.hora = dados.hora;
    this.horaFim = dados.horaFim;
    this.duracaoMinutos = dados.duracaoMinutos;
    this.peso = dados.peso;
    this.categoriaId = dados.categoriaId;
    this.concluidaEm = dados.concluidaEm;
    this.naoFeitaEm = dados.naoFeitaEm;
    this.minutosRealizados = dados.minutosRealizados;
    this.repeticao = dados.repeticao;
    this.origemBacklog = dados.origemBacklog;
  }
}
