import { type DataCivil } from "../data-civil/DataCivil.js";

type DadosTarefa = {
  id: number;
  usuarioId: number;
  titulo: string;
  descricao: string;
  data: DataCivil;
  hora: string | null;
  peso: number;
  concluidaEm: Date | null;
};

/** Tarefa avulsa como existe no banco (a fase 04 acrescenta a repeticao). */
export class Tarefa {
  readonly id: number;
  readonly usuarioId: number;
  readonly titulo: string;
  readonly descricao: string;
  readonly data: DataCivil;
  readonly hora: string | null;
  readonly peso: number;
  readonly concluidaEm: Date | null;

  constructor(dados: DadosTarefa) {
    this.id = dados.id;
    this.usuarioId = dados.usuarioId;
    this.titulo = dados.titulo;
    this.descricao = dados.descricao;
    this.data = dados.data;
    this.hora = dados.hora;
    this.peso = dados.peso;
    this.concluidaEm = dados.concluidaEm;
  }
}
