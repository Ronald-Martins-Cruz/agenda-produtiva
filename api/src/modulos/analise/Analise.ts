import {
  type Categoria,
  type CorCategoria,
  ordenarPorNome,
} from "../categoria/Categoria.js";
import { type DataCivil } from "../data-civil/DataCivil.js";
import {
  emPontos,
  percentual,
  pontosEmMilesimos,
  SomaDoQueConta,
  tempoDe,
  type Valor,
} from "../produtividade/Produtividade.js";
import { duracaoDoHorario } from "../tarefa/Horario.js";
import { type CamposContaveis } from "../tarefa/MontagemOcorrencias.js";
import { type Ocorrencia } from "../tarefa/Ocorrencia.js";

/**
 * A Analise por categoria (design 4.4), pura: recebe as ocorrencias ja
 * montadas (as excluidas fora, a movida na data nova, so as do periodo exato,
 * sem a vespera) e a arvore atual das categorias, com o "hoje" do navegador
 * por parametro. Nenhuma leitura de relogio.
 *
 * O que conta e a regra da produtividade (design 4.1), pela mesma soma
 * (`SomaDoQueConta`): nada aqui decide de novo o que conta. Os pontos se
 * somam em milesimos, como no painel (fase 55), e viram pontos no fim.
 */

/** O que a Analise le de uma ocorrencia ja montada. */
export type OcorrenciaDaAnalise = Pick<
  Ocorrencia,
  | "data"
  | "peso"
  | "categoriaId"
  | "hora"
  | "horaFim"
  | "duracaoMinutos"
  | "concluida"
  | "naoFeita"
  | "minutosRealizados"
>;

/** Os tres numeros de uma grandeza (pontos ou minutos), antes do cumprimento. */
type Somas = { planejado: number; concluido: number; contam: number };

/** Os tres numeros e o cumprimento (`concluido / contam`, como o percentual). */
export type Numeros = Somas & { cumprimento: number | null };

type NumerosDaAnalise = {
  pontos: Numeros;
  minutos: Numeros;
  /**
   * Quantas ocorrencias do periodo nao tem duracao (as de dia inteiro sem
   * ela, fase 53): contam nos pontos, nao nas horas.
   */
  diaInteiro: number;
};

/** A "geral" e o que esta direto na categoria: o id e o nome sao os dela. */
type LinhaDaSubcategoria = {
  id: number;
  nome: string;
  geral: boolean;
  arquivada: boolean;
} & NumerosDaAnalise;

type LinhaDaCategoria = {
  id: number;
  nome: string;
  cor: CorCategoria | null;
  arquivada: boolean;
} & NumerosDaAnalise & { subcategorias: LinhaDaSubcategoria[] };

export class Analise {
  /** So as que tem ocorrencia no periodo, em ordem de pt-BR. */
  readonly categorias: LinhaDaCategoria[];
  /** Todas as ocorrencias do periodo: os pontos sao os do painel. */
  readonly total: NumerosDaAnalise;

  constructor(categorias: LinhaDaCategoria[], total: NumerosDaAnalise) {
    this.categorias = categorias;
    this.total = total;
  }
}

/** A Analise de `[de, ate]` sobre uma lista ja montada. */
export function analisar(
  ocorrencias: readonly OcorrenciaDaAnalise[],
  categorias: readonly Categoria[],
  de: DataCivil,
  ate: DataCivil,
  hoje: DataCivil,
): Analise {
  const soma = new SomaDaAnalise(de, ate, hoje);
  for (const ocorrencia of ocorrencias) {
    soma.somar(
      ocorrencia.data,
      ocorrencia,
      ocorrencia.concluida,
      ocorrencia.naoFeita,
      ocorrencia.minutosRealizados,
    );
  }
  return soma.resultado(categorias);
}

/**
 * Os minutos de uma ocorrencia, inteiros no dia do inicio: a duracao da com
 * hora ou a da de dia inteiro (fase 53); nulo na de dia inteiro sem duracao,
 * que fica fora das horas.
 */
export function minutosDe(campos: CamposContaveis): number | null {
  return duracaoDoHorario(campos);
}

/**
 * Os minutos de uma ocorrencia com duracao (fase 55): o inteiro e o
 * planejado; o feito e o realizado, sem teto, ou o planejado sem tempo
 * informado. Por isso o cumprimento em minutos pode passar de 100.
 */
export function minutosFeitos(planejado: number, realizado: number | null): Valor {
  return { inteiro: planejado, feito: realizado ?? planejado };
}

/** Uma categoria e as subcategorias dela, em ordem de pt-BR nos dois niveis. */
type Ramo = { categoria: Categoria; subcategorias: Categoria[] };

/** A arvore atual: mover uma subcategoria leva o historico dela junto. */
export function ramosDe(categorias: readonly Categoria[]): Ramo[] {
  return ordenarPorNome(categorias.filter((c) => !c.ehSubcategoria)).map((categoria) => ({
    categoria,
    subcategorias: ordenarPorNome(categorias.filter((c) => c.paiId === categoria.id)),
  }));
}

/**
 * A Analise uma ocorrencia por vez, sem guardar a lista (como `SomaDoPeriodo`
 * na produtividade). Soma por categoria da ocorrencia; a arvore so entra no
 * `resultado`.
 */
export class SomaDaAnalise {
  private readonly porCategoria = new Map<number, SomaDaCategoria>();

  constructor(
    private readonly de: DataCivil,
    private readonly ate: DataCivil,
    private readonly hoje: DataCivil,
  ) {}

  somar(
    data: DataCivil,
    campos: CamposContaveis,
    concluida: boolean,
    naoFeita: boolean,
    minutosRealizados: number | null,
  ): void {
    this.daCategoria(campos.categoriaId).somar(data, campos, concluida, naoFeita, minutosRealizados);
  }

  /** Como `somar` em cada uma; as `datas` vem em ordem crescente. */
  somarVarias(
    datas: readonly DataCivil[],
    campos: CamposContaveis,
    concluida: boolean,
    naoFeita: boolean,
  ): void {
    this.daCategoria(campos.categoriaId).somarVarias(datas, campos, concluida, naoFeita);
  }

  resultado(categorias: readonly Categoria[]): Analise {
    const acumulados = new Map(
      [...this.porCategoria].map(([id, soma]) => [id, soma.acumulado()]),
    );
    const doId = (id: number): Acumulado => acumulados.get(id) ?? NADA;

    const linhas = ramosDe(categorias).flatMap(({ categoria, subcategorias }) => {
      const partes = [
        { categoria, geral: true },
        ...subcategorias.map((subcategoria) => ({ categoria: subcategoria, geral: false })),
      ].filter((parte) => temOcorrencia(doId(parte.categoria.id)));
      if (partes.length === 0) return [];

      return [
        {
          id: categoria.id,
          nome: categoria.nome,
          cor: categoria.cor,
          arquivada: categoria.arquivada,
          ...numeros(juntar(partes.map((parte) => doId(parte.categoria.id)))),
          subcategorias: partes.map(({ categoria: parte, geral }) => ({
            id: parte.id,
            nome: parte.nome,
            geral,
            arquivada: parte.arquivada,
            ...numeros(doId(parte.id)),
          })),
        },
      ];
    });

    // Toda ocorrencia tem categoria (fase 27): o total e a soma delas, o do painel.
    return new Analise(linhas, numeros(juntar([...acumulados.values()])));
  }

  private daCategoria(categoriaId: number): SomaDaCategoria {
    let soma = this.porCategoria.get(categoriaId);
    if (soma === undefined) {
      soma = new SomaDaCategoria(this.de, this.ate, this.hoje);
      this.porCategoria.set(categoriaId, soma);
    }
    return soma;
  }
}

/** Os pontos em milesimos (fase 55), como no painel: viram pontos em `numeros`. */
type Acumulado = { pontos: Somas; minutos: Somas; diaInteiro: number };

const ZERO: Somas = { planejado: 0, concluido: 0, contam: 0 };
const NADA: Acumulado = { pontos: ZERO, minutos: ZERO, diaInteiro: 0 };

/** Cada ocorrencia de dia inteiro soma um na contagem. */
const UMA_OCORRENCIA: Valor = { inteiro: 1, feito: 1 };

/**
 * O que esta direto numa categoria (ou subcategoria): os pontos, os minutos
 * das que tem duracao (com hora ou de dia inteiro com ela) e a contagem das
 * sem duracao.
 */
class SomaDaCategoria {
  private readonly pontos: SomaDeUmaGrandeza;
  private readonly minutos: SomaDeUmaGrandeza;
  /** Com o hoje no fim do periodo, tudo conta: a contagem e de todas do periodo. */
  private readonly diaInteiro: SomaDoQueConta;

  constructor(de: DataCivil, ate: DataCivil, hoje: DataCivil) {
    this.pontos = new SomaDeUmaGrandeza(de, ate, hoje);
    this.minutos = new SomaDeUmaGrandeza(de, ate, hoje);
    this.diaInteiro = new SomaDoQueConta(de, ate, ate);
  }

  /** Com o tempo realizado (fase 55): os pontos proporcionais e os minutos feitos. */
  somar(
    data: DataCivil,
    campos: CamposContaveis,
    concluida: boolean,
    naoFeita: boolean,
    minutosRealizados: number | null,
  ): void {
    const tempo = tempoDe(campos, minutosRealizados);
    this.pontos.somar(data, pontosEmMilesimos(campos.peso, tempo), concluida, naoFeita);
    if (tempo.planejado === null) {
      this.diaInteiro.somar(data, UMA_OCORRENCIA, concluida, naoFeita);
    } else {
      this.minutos.somar(data, minutosFeitos(tempo.planejado, tempo.realizado), concluida, naoFeita);
    }
  }

  somarVarias(
    datas: readonly DataCivil[],
    campos: CamposContaveis,
    concluida: boolean,
    naoFeita: boolean,
  ): void {
    // As de uma serie sem linha nao tem tempo informado: o planejado.
    const tempo = tempoDe(campos, null);
    this.pontos.somarVarias(datas, pontosEmMilesimos(campos.peso, tempo), concluida, naoFeita);
    if (tempo.planejado === null) {
      this.diaInteiro.somarVarias(datas, UMA_OCORRENCIA, concluida, naoFeita);
    } else {
      this.minutos.somarVarias(datas, minutosFeitos(tempo.planejado, null), concluida, naoFeita);
    }
  }

  acumulado(): Acumulado {
    return {
      pontos: this.pontos.somas(),
      minutos: this.minutos.somas(),
      diaInteiro: this.diaInteiro.total().contam,
    };
  }
}

/**
 * Os tres numeros de uma grandeza pela soma da produtividade, sem outra copia
 * do que conta: com o hoje do navegador, ela da o concluido e o que conta;
 * com o hoje no fim do periodo, tudo o que esta nele conta, e o total e o
 * planejado (inclusive as futuras pendentes).
 */
class SomaDeUmaGrandeza {
  private readonly ateHoje: SomaDoQueConta;
  private readonly todas: SomaDoQueConta;

  constructor(de: DataCivil, ate: DataCivil, hoje: DataCivil) {
    this.ateHoje = new SomaDoQueConta(de, ate, hoje);
    this.todas = new SomaDoQueConta(de, ate, ate);
  }

  somar(data: DataCivil, valor: Valor, concluida: boolean, naoFeita: boolean): void {
    this.ateHoje.somar(data, valor, concluida, naoFeita);
    this.todas.somar(data, valor, concluida, naoFeita);
  }

  somarVarias(
    datas: readonly DataCivil[],
    valor: Valor,
    concluida: boolean,
    naoFeita: boolean,
  ): void {
    this.ateHoje.somarVarias(datas, valor, concluida, naoFeita);
    this.todas.somarVarias(datas, valor, concluida, naoFeita);
  }

  somas(): Somas {
    const { concluido, contam } = this.ateHoje.total();
    return { planejado: this.todas.total().contam, concluido, contam };
  }
}

/** Todo peso e pelo menos 1: planejado zero e nenhuma ocorrencia no periodo. */
function temOcorrencia(acumulado: Acumulado): boolean {
  return acumulado.pontos.planejado > 0;
}

function juntar(acumulados: readonly Acumulado[]): Acumulado {
  const somar = (a: Somas, b: Somas): Somas => ({
    planejado: a.planejado + b.planejado,
    concluido: a.concluido + b.concluido,
    contam: a.contam + b.contam,
  });
  return acumulados.reduce(
    (total, a) => ({
      pontos: somar(total.pontos, a.pontos),
      minutos: somar(total.minutos, a.minutos),
      diaInteiro: total.diaInteiro + a.diaInteiro,
    }),
    NADA,
  );
}

/** Os pontos voltam dos milesimos (fase 55); o cumprimento sai dos milesimos. */
function numeros({ pontos, minutos, diaInteiro }: Acumulado): NumerosDaAnalise {
  return {
    pontos: {
      planejado: emPontos(pontos.planejado),
      concluido: emPontos(pontos.concluido),
      contam: emPontos(pontos.contam),
      cumprimento: percentual(pontos.concluido, pontos.contam),
    },
    minutos: { ...minutos, cumprimento: percentual(minutos.concluido, minutos.contam) },
    diaInteiro,
  };
}
