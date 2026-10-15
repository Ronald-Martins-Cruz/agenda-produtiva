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
  peso: number;
  /** A categoria ou subcategoria (fase 22), obrigatoria (fase 27). */
  categoriaId: number;
  concluidaEm: Date | null;
  /** O "Nao fiz" (fase 33): so na avulsa, e nunca junto com `concluidaEm`. */
  naoFeitaEm: Date | null;
  repeticao: Repeticao | null;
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
  readonly peso: number;
  readonly categoriaId: number;
  readonly concluidaEm: Date | null;
  readonly naoFeitaEm: Date | null;
  readonly repeticao: Repeticao | null;

  constructor(dados: DadosTarefa) {
    this.id = dados.id;
    this.usuarioId = dados.usuarioId;
    this.titulo = dados.titulo;
    this.descricao = dados.descricao;
    this.data = dados.data;
    this.hora = dados.hora;
    this.horaFim = dados.horaFim;
    this.peso = dados.peso;
    this.categoriaId = dados.categoriaId;
    this.concluidaEm = dados.concluidaEm;
    this.naoFeitaEm = dados.naoFeitaEm;
    this.repeticao = dados.repeticao;
  }
}
