import { type RegistradorAlteracao } from "../alteracao/RegistradorAlteracao.js";
import { type DataCivil } from "../data-civil/DataCivil.js";
import { type Repeticao } from "../repeticao/ValidadorRepeticao.js";
import {
  type EdicaoOcorrencia,
  type ExcecaoOcorrencia,
} from "./ExcecaoOcorrencia.js";
import { type Tarefa } from "./Tarefa.js";

/**
 * O que se grava numa tarefa. Numa serie, `data` e o inicio ja normalizado, e
 * a `regra` (RRULE) e reescrita a partir de `repeticao` e `data` a cada
 * gravacao: o texto nunca fica com um inicio velho.
 */
export type DadosTarefa = {
  titulo: string;
  descricao: string;
  data: DataCivil;
  hora: string | null;
  /** Existe se e so se `hora` existe (o banco garante). */
  horaFim: string | null;
  peso: number;
  /** A categoria ou subcategoria (fase 22), ja conferida pelo gestor. */
  categoriaId: number | null;
  repeticao: Repeticao | null;
};

/**
 * O que sobrevive de uma ocorrencia quando a serie muda com "seguintes" ou
 * "todas" (design 3.1): a exclusao e a conclusao. A edicao e descartada.
 */
export type EstadoOcorrencia = {
  dataOriginal: DataCivil;
  excluida: boolean;
  concluidaEm: Date | null;
};

/**
 * O que `GET /ocorrencias` precisa ler para montar um intervalo: as avulsas
 * dele, as series que podem toca-lo e as linhas de `ocorrencia` dessas series
 * que importam (data original no intervalo, ou editada com a data nova nele).
 */
export type DadosDoPeriodo = {
  tarefas: Tarefa[];
  excecoes: ExcecaoOcorrencia[];
};

/**
 * Toda operacao recebe o `usuarioId`: tarefa de outro usuario e tratada como
 * inexistente (`null` / `false` / nada gravado), nunca como proibida.
 */
export interface RepositorioTarefa {
  /**
   * Roda `operacao` numa transacao so, com um repositorio ligado a ela: ou
   * tudo e gravado, ou nada (se `operacao` lancar, desfaz e relanca o erro).
   * Chamado de dentro de uma transacao, reaproveita a mesma.
   */
  emTransacao<T>(
    operacao: (repositorio: RepositorioTarefa) => Promise<T>,
  ): Promise<T>;
  /**
   * O diario do desfazer (fase 07) ligado a esta transacao: a operacao grava a
   * alteracao junto com o que ela muda. So existe dentro de `emTransacao`.
   */
  registrador(): RegistradorAlteracao;
  criar(usuarioId: number, dados: DadosTarefa, agora: Date): Promise<Tarefa>;
  buscarPorId(usuarioId: number, id: number): Promise<Tarefa | null>;
  /** Como `buscarPorId`, travando a linha ate o fim da transacao. */
  buscarParaAlterar(usuarioId: number, id: number): Promise<Tarefa | null>;
  atualizar(
    usuarioId: number,
    id: number,
    dados: DadosTarefa,
    agora: Date,
  ): Promise<Tarefa | null>;
  /** Avulsa. Idempotente: concluir de novo preserva o instante original. */
  definirConclusao(
    usuarioId: number,
    id: number,
    concluidaEm: Date | null,
    agora: Date,
  ): Promise<Tarefa | null>;
  excluir(usuarioId: number, id: number): Promise<boolean>;
  buscarExcecao(
    usuarioId: number,
    tarefaId: number,
    dataOriginal: DataCivil,
  ): Promise<ExcecaoOcorrencia | null>;
  /** Todas as linhas de `ocorrencia` da serie, por data original. */
  listarExcecoesDaSerie(
    usuarioId: number,
    tarefaId: number,
  ): Promise<ExcecaoOcorrencia[]>;
  /**
   * Conclui (idempotente, como a avulsa) ou desmarca uma ocorrencia. Desmarcar
   * nao deixa linha vazia: a linha sem nada que difira da serie e apagada.
   */
  definirConclusaoDaOcorrencia(
    usuarioId: number,
    tarefaId: number,
    dataOriginal: DataCivil,
    concluidaEm: Date | null,
  ): Promise<void>;
  /**
   * Marca a ocorrencia como excluida ("esta"). Se ela era editada, deixa de
   * ser: os campos da edicao (a categoria inclusive) saem, e a conclusao fica.
   */
  excluirOcorrencia(
    usuarioId: number,
    tarefaId: number,
    dataOriginal: DataCivil,
  ): Promise<void>;
  /** Apaga as linhas de `ocorrencia` com `data_original >= data`. */
  apagarExcecoesAPartirDe(
    usuarioId: number,
    tarefaId: number,
    data: DataCivil,
  ): Promise<void>;
  /**
   * Grava a ocorrencia como editada ("esta"), com todos os campos dela. A
   * exclusao e a conclusao da linha, se houver, ficam como estao.
   */
  gravarEdicaoDaOcorrencia(
    usuarioId: number,
    tarefaId: number,
    dataOriginal: DataCivil,
    edicao: EdicaoOcorrencia,
  ): Promise<void>;
  /**
   * Troca todas as linhas de `ocorrencia` da serie por `estados` (nenhuma
   * editada): o que fica de uma serie depois de "seguintes" ou "todas".
   */
  substituirExcecoes(
    usuarioId: number,
    tarefaId: number,
    estados: readonly EstadoOcorrencia[],
  ): Promise<void>;
  listarDoPeriodo(
    usuarioId: number,
    de: DataCivil,
    ate: DataCivil,
  ): Promise<DadosDoPeriodo>;
}
