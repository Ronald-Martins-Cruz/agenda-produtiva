import { type RegistradorAlteracao } from "../alteracao/RegistradorAlteracao.js";
import { type RepositorioItemBacklog } from "../backlog/RepositorioItemBacklog.js";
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
  /** Fase 53: so sem hora, de 1 a 1439 (o banco garante). */
  duracaoMinutos: number | null;
  peso: number;
  /** A categoria ou subcategoria (fase 22), ja conferida pelo gestor. */
  categoriaId: number;
  repeticao: Repeticao | null;
};

/**
 * O que sobrevive de uma ocorrencia quando a serie muda com "seguintes" ou
 * "todas" (design 3.1): a exclusao, a conclusao, o "Nao fiz" (fase 33) e o
 * tempo realizado (fase 55). A edicao e descartada.
 */
export type EstadoOcorrencia = {
  dataOriginal: DataCivil;
  excluida: boolean;
  concluidaEm: Date | null;
  naoFeitaEm: Date | null;
  /** O tempo realizado (fase 55), que anda com a conclusao. */
  minutosRealizados: number | null;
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
  /**
   * Os itens do backlog (v3.1, fase 47) ligados a esta transacao: a situacao
   * do item segue as tarefas ligadas, na transacao da operacao. So existe
   * dentro de `emTransacao`.
   */
  itensBacklog(): RepositorioItemBacklog;
  /**
   * Com `itemBacklogId`, a avulsa nasce ligada ao item (o agendar da fase 47).
   * O segundo agendamento pendente do mesmo item e recusado com 409, pelo
   * indice `tarefa_item_backlog_pendente`, como no desmarcar.
   */
  criar(
    usuarioId: number,
    dados: DadosTarefa,
    agora: Date,
    itemBacklogId?: number,
  ): Promise<Tarefa>;
  buscarPorId(usuarioId: number, id: number): Promise<Tarefa | null>;
  /** Como `buscarPorId`, travando a linha ate o fim da transacao. */
  buscarParaAlterar(usuarioId: number, id: number): Promise<Tarefa | null>;
  atualizar(
    usuarioId: number,
    id: number,
    dados: DadosTarefa,
    agora: Date,
  ): Promise<Tarefa | null>;
  /**
   * Avulsa. Idempotente: concluir de novo preserva o instante original.
   * Concluir tira o "Nao fiz"; desmarcar (`null`) tira so a conclusao.
   */
  definirConclusao(
    usuarioId: number,
    id: number,
    concluidaEm: Date | null,
    agora: Date,
  ): Promise<Tarefa | null>;
  /**
   * Avulsa, o "Nao fiz" (fase 33), como `definirConclusao`: marcar de novo
   * preserva o instante original, marcar tira a conclusao, e desmarcar
   * (`null`) tira so o "Nao fiz".
   */
  definirNaoFeita(
    usuarioId: number,
    id: number,
    naoFeitaEm: Date | null,
    agora: Date,
  ): Promise<Tarefa | null>;
  /**
   * Avulsa, o tempo realizado (fase 55): grava `minutos` (nulo = o
   * planejado). Quem chama ja conferiu que ela esta concluida e tem duracao.
   */
  definirTempoRealizado(
    usuarioId: number,
    id: number,
    minutos: number | null,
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
   * Conclui (idempotente, como a avulsa, e tirando o "Nao fiz") ou desmarca
   * uma ocorrencia. Desmarcar nao deixa linha vazia: a linha sem nada que
   * difira da serie e apagada.
   */
  definirConclusaoDaOcorrencia(
    usuarioId: number,
    tarefaId: number,
    dataOriginal: DataCivil,
    concluidaEm: Date | null,
  ): Promise<void>;
  /**
   * O "Nao fiz" de uma ocorrencia (fase 33), como `definirConclusaoDaOcorrencia`:
   * marcar tira a conclusao, e desmarcar nao deixa linha vazia.
   */
  definirNaoFeitaDaOcorrencia(
    usuarioId: number,
    tarefaId: number,
    dataOriginal: DataCivil,
    naoFeitaEm: Date | null,
  ): Promise<void>;
  /**
   * O tempo realizado de uma ocorrencia concluida (fase 55), na linha dela;
   * nulo = o planejado.
   */
  definirTempoRealizadoDaOcorrencia(
    usuarioId: number,
    tarefaId: number,
    dataOriginal: DataCivil,
    minutos: number | null,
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
