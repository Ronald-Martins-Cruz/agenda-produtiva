import { type DataCivil } from "../data-civil/DataCivil.js";
import { type Ocorrencia } from "../tarefa/Ocorrencia.js";

/**
 * A regra da produtividade (design 4.1), pura: recebe as ocorrencias ja
 * montadas (as excluidas fora, a movida na data nova) e o "hoje" do navegador
 * por parametro. Nenhuma leitura de relogio.
 *
 * As datas sao `AAAA-MM-DD`: de largura fixa, a ordem do texto e a do
 * calendario, e os `<`/`>` abaixo comparam datas.
 */

/** O que a regra le de uma ocorrencia (design 4.1). */
export type OcorrenciaContavel = Pick<Ocorrencia, "data" | "peso" | "concluida" | "naoFeita">;

export type Produtividade = {
  pontosConcluidos: number;
  pontosTotais: number;
  /** `null` quando nada conta ("—" na tela). */
  percentual: number | null;
};

export type ProdutividadeDoDia = Produtividade & { data: DataCivil };

/** A escala do percentual: 100 % e tudo o que conta concluido. */
const CEM_POR_CENTO = 100;

/**
 * Soma o que conta em `[de, ate]`: as ocorrencias de data ate `hoje`,
 * inclusive, e as futuras ja fechadas (concluidas ou "Nao fiz").
 */
export function calcular(
  ocorrencias: readonly OcorrenciaContavel[],
  de: DataCivil,
  ate: DataCivil,
  hoje: DataCivil,
): Produtividade {
  const soma = new SomaDoPeriodo(de, ate, hoje);
  for (const { data, peso, concluida, naoFeita } of ocorrencias) {
    soma.somar(data, peso, concluida, naoFeita);
  }
  return soma.resultado();
}

/**
 * Uma entrada por dia de `[de, ate]` ate `hoje`, inclusive, que tenha algo que
 * conte, em ordem de data. Os dias futuros nunca entram, nem com uma
 * concluida ou uma "Nao fiz" (o percentual por dia so aparece ate hoje,
 * design 4.3).
 */
export function porDia(
  ocorrencias: readonly OcorrenciaContavel[],
  de: DataCivil,
  ate: DataCivil,
  hoje: DataCivil,
): ProdutividadeDoDia[] {
  const soma = new SomaPorDia(de, ate, hoje);
  for (const { data, peso, concluida, naoFeita } of ocorrencias) {
    soma.somar(data, peso, concluida, naoFeita);
  }
  return soma.resultado();
}

/**
 * `calcular` uma ocorrencia por vez, sem guardar a lista: quem percorre
 * centenas de milhares de ocorrencias (um periodo de 10 anos) soma direto.
 * O que conta e decidido num lugar so (`ultimoDiaQueConta`), para uma
 * ocorrencia e para varias.
 */
export class SomaDoPeriodo {
  private concluidos = 0;
  private totais = 0;
  /** Ate onde a pendente conta: hoje, ou o fim do periodo, se vier antes. */
  private readonly ultimoDiaDaPendente: DataCivil;

  constructor(
    private readonly de: DataCivil,
    private readonly ate: DataCivil,
    hoje: DataCivil,
  ) {
    this.ultimoDiaDaPendente = hoje < ate ? hoje : ate;
  }

  somar(data: DataCivil, peso: number, concluida: boolean, naoFeita: boolean): void {
    if (data < this.de || data > this.ultimoDiaQueConta(concluida, naoFeita)) return;
    this.totais += peso;
    if (concluida) this.concluidos += peso;
  }

  /** Como `somar` em cada uma; as `datas` vem em ordem crescente. */
  somarVarias(
    datas: readonly DataCivil[],
    peso: number,
    concluida: boolean,
    naoFeita: boolean,
  ): void {
    const ultimoDia = this.ultimoDiaQueConta(concluida, naoFeita);
    let contam = 0;
    for (const data of datas) {
      if (data > ultimoDia) break;
      if (data >= this.de) contam += 1;
    }
    this.totais += contam * peso;
    if (concluida) this.concluidos += contam * peso;
  }

  resultado(): Produtividade {
    return produtividade(this.concluidos, this.totais);
  }

  /**
   * O que conta (design 4.1, 2): a fechada (concluida ou "Nao fiz", fase 33)
   * conta no periodo inteiro; a pendente, so ate hoje. O numerador continua
   * so com as concluidas.
   */
  private ultimoDiaQueConta(concluida: boolean, naoFeita: boolean): DataCivil {
    return concluida || naoFeita ? this.ate : this.ultimoDiaDaPendente;
  }
}

/**
 * `porDia` uma ocorrencia por vez, como `SomaDoPeriodo`. So ate hoje: ali
 * tudo conta, e o "Nao fiz" nao muda nada (a futura nao aparece por dia).
 */
export class SomaPorDia {
  private readonly somas = new Map<DataCivil, { concluidos: number; totais: number }>();
  private readonly ultimoDia: DataCivil;

  constructor(
    private readonly de: DataCivil,
    ate: DataCivil,
    hoje: DataCivil,
  ) {
    this.ultimoDia = hoje < ate ? hoje : ate;
  }

  somar(data: DataCivil, peso: number, concluida: boolean, _naoFeita: boolean): void {
    if (data < this.de || data > this.ultimoDia) return;
    const soma = this.somas.get(data) ?? { concluidos: 0, totais: 0 };
    soma.totais += peso;
    if (concluida) soma.concluidos += peso;
    this.somas.set(data, soma);
  }

  /** Como `somar` em cada uma; as `datas` vem em ordem crescente. */
  somarVarias(
    datas: readonly DataCivil[],
    peso: number,
    concluida: boolean,
    naoFeita: boolean,
  ): void {
    for (const data of datas) {
      if (data > this.ultimoDia) break;
      this.somar(data, peso, concluida, naoFeita);
    }
  }

  resultado(): ProdutividadeDoDia[] {
    return [...this.somas]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([data, { concluidos, totais }]) => ({ data, ...produtividade(concluidos, totais) }));
  }
}

function produtividade(concluidos: number, totais: number): Produtividade {
  return {
    pontosConcluidos: concluidos,
    pontosTotais: totais,
    percentual: percentual(concluidos, totais),
  };
}

/**
 * O percentual e inteiro e arredondado para baixo: 100 so com tudo concluido;
 * nulo quando nada conta. E tambem o cumprimento da Analise (design 4.4).
 */
export function percentual(concluidos: number, totais: number): number | null {
  // 100 * c / t, e nao c / t * 100: a divisao exata fica exata (29 de 100 da 29).
  return totais === 0 ? null : Math.floor((CEM_POR_CENTO * concluidos) / totais);
}
