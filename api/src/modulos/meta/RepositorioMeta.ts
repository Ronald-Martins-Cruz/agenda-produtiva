import { type DataCivil } from "../data-civil/DataCivil.js";
import { type MedidaMeta, type Meta, type PeriodoMeta } from "./Meta.js";

/** A meta nova e o primeiro valor, que vale desde `de`. */
export type DadosCriarMeta = {
  categoriaId: number | null;
  medida: MedidaMeta;
  periodo: PeriodoMeta;
  de: DataCivil;
  ate: DataCivil | null;
  valor: number;
};

/**
 * Toda operacao filtra pelo dono: a meta de outro usuario nao existe para quem
 * pergunta. Nada aqui grava no diario `alteracao`.
 */
export interface RepositorioMeta {
  /** Roda `operacao` numa transacao so (com o repositorio ligado a ela). */
  emTransacao<T>(operacao: (repositorio: RepositorioMeta) => Promise<T>): Promise<T>;

  /** As metas do usuario, em ordem de criacao (id), com as vigencias. */
  listar(usuarioId: number): Promise<Meta[]>;

  buscarPorId(usuarioId: number, id: number): Promise<Meta | null>;

  /** Como `buscarPorId`, travando a meta ate o fim da transacao. */
  buscarParaAlterar(usuarioId: number, id: number): Promise<Meta | null>;

  /** Grava a meta e a primeira vigencia; devolve o id. */
  criar(usuarioId: number, dados: DadosCriarMeta, agora: Date): Promise<number>;

  /** O valor que vale desde `desde`: cria a vigencia ou troca o valor dela. */
  gravarValor(
    usuarioId: number,
    id: number,
    desde: DataCivil,
    valor: number,
    agora: Date,
  ): Promise<void>;

  /** Na fixa: as datas novas e a vigencia unica, desde o `de` novo. */
  redefinirPeriodoFixo(
    usuarioId: number,
    id: number,
    dados: { de: DataCivil; ate: DataCivil; valor: number },
    agora: Date,
  ): Promise<void>;

  /** Fecha a semanal em `ate` e apaga as vigencias que comecariam depois dele. */
  encerrar(usuarioId: number, id: number, ate: DataCivil, agora: Date): Promise<void>;

  /** Apaga a meta e as vigencias. */
  excluir(usuarioId: number, id: number): Promise<void>;
}
