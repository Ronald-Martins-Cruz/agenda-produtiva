import { type DataCivil } from "../data-civil/DataCivil.js";
import { duracaoDoHorario } from "../tarefa/Horario.js";
import { type Ocorrencia } from "../tarefa/Ocorrencia.js";

/**
 * A regra da produtividade (design 4.1), pura: recebe as ocorrencias ja
 * montadas (as excluidas fora, a movida na data nova) e o "hoje" do navegador
 * por parametro. Nenhuma leitura de relogio.
 *
 * As datas sao `AAAA-MM-DD`: de largura fixa, a ordem do texto e a do
 * calendario, e os `<`/`>` abaixo comparam datas.
 */

/**
 * O que a regra le de uma ocorrencia (design 4.1): com o horario, que da o
 * tempo planejado, e o tempo realizado (fase 55).
 */
export type OcorrenciaContavel = Pick<
  Ocorrencia,
  | "data"
  | "peso"
  | "hora"
  | "horaFim"
  | "duracaoMinutos"
  | "concluida"
  | "naoFeita"
  | "minutosRealizados"
>;

export type Produtividade = {
  /** Ate tres casas (fase 55): o concluido e proporcional ao tempo realizado. */
  pontosConcluidos: number;
  pontosTotais: number;
  /** `null` quando nada conta ("—" na tela). */
  percentual: number | null;
};

export type ProdutividadeDoDia = Produtividade & { data: DataCivil };

/** A escala do percentual: 100 % e tudo o que conta concluido. */
const CEM_POR_CENTO = 100;

/**
 * Um ponto, em milesimos (fase 55): o concluido de uma ocorrencia pode ser
 * uma dizima (5 x 50 / 60), e as somas sao de inteiros, para 100 % continuar
 * sendo tudo feito.
 */
const MILESIMOS_POR_PONTO = 1000;

/**
 * O tempo de uma ocorrencia (fase 55), em minutos: o planejado, nulo na sem
 * duracao, e o realizado, nulo quando nao foi informado (vale o planejado).
 */
type Tempo = { planejado: number | null; realizado: number | null };

/** O tempo da ocorrencia sem tempo informado: vale o planejado. */
const TEMPO_PLANEJADO: Tempo = { planejado: null, realizado: null };

/**
 * O que uma ocorrencia soma numa grandeza (milesimos de ponto, minutos ou
 * ocorrencias): o `inteiro`, que entra no que conta, e o `feito`, que a
 * concluida soma no concluido.
 */
export type Valor = { inteiro: number; feito: number };

/** O concluido e o que conta de uma soma, na unidade dela. */
type Total = { concluido: number; contam: number };

/** O tempo de uma ocorrencia (fase 55), do horario dela e do realizado. */
export function tempoDe(
  horario: Pick<Ocorrencia, "hora" | "horaFim" | "duracaoMinutos">,
  realizado: number | null,
): Tempo {
  return { planejado: duracaoDoHorario(horario), realizado };
}

/**
 * Os pontos de uma ocorrencia, em milesimos (fase 55): o inteiro e o peso; o
 * feito e proporcional ao tempo realizado, com teto no peso, para baixo
 * (`floor(1000 x peso x min(r, p) / p)`). Sem tempo informado, ou sem
 * duracao, o peso inteiro.
 */
export function pontosEmMilesimos(peso: number, { planejado, realizado }: Tempo): Valor {
  const inteiro = MILESIMOS_POR_PONTO * peso;
  if (planejado === null || realizado === null) {
    return { inteiro, feito: inteiro };
  }
  return { inteiro, feito: Math.floor((inteiro * Math.min(realizado, planejado)) / planejado) };
}

/** Os pontos de uma soma em milesimos: ate tres casas. */
export function emPontos(milesimos: number): number {
  return milesimos / MILESIMOS_POR_PONTO;
}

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
  for (const o of ocorrencias) {
    soma.somar(o.data, o.peso, o.concluida, o.naoFeita, tempoDe(o, o.minutosRealizados));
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
  for (const o of ocorrencias) {
    soma.somar(o.data, o.peso, o.concluida, o.naoFeita, tempoDe(o, o.minutosRealizados));
  }
  return soma.resultado();
}

/**
 * O que conta (design 4.1) numa grandeza qualquer, uma ocorrencia por vez,
 * sem guardar a lista: quem percorre centenas de milhares de ocorrencias (um
 * periodo de 10 anos) soma direto. A produtividade soma milesimos de ponto; a
 * Analise, tambem minutos e ocorrencias. O que conta e decidido num lugar so
 * (`ultimoDiaQueConta`), para uma ocorrencia e para varias.
 */
export class SomaDoQueConta {
  private concluido = 0;
  private contam = 0;
  /** Ate onde a pendente conta: hoje, ou o fim do periodo, se vier antes. */
  private readonly ultimoDiaDaPendente: DataCivil;

  constructor(
    private readonly de: DataCivil,
    private readonly ate: DataCivil,
    hoje: DataCivil,
  ) {
    this.ultimoDiaDaPendente = hoje < ate ? hoje : ate;
  }

  somar(data: DataCivil, { inteiro, feito }: Valor, concluida: boolean, naoFeita: boolean): void {
    if (data < this.de || data > this.ultimoDiaQueConta(concluida, naoFeita)) return;
    this.contam += inteiro;
    if (concluida) this.concluido += feito;
  }

  /** Como `somar` em cada uma, com o mesmo valor; as `datas` vem em ordem crescente. */
  somarVarias(
    datas: readonly DataCivil[],
    { inteiro, feito }: Valor,
    concluida: boolean,
    naoFeita: boolean,
  ): void {
    const ultimoDia = this.ultimoDiaQueConta(concluida, naoFeita);
    let contam = 0;
    for (const data of datas) {
      if (data > ultimoDia) break;
      if (data >= this.de) contam += 1;
    }
    this.contam += contam * inteiro;
    if (concluida) this.concluido += contam * feito;
  }

  total(): Total {
    return { concluido: this.concluido, contam: this.contam };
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
 * `calcular` uma ocorrencia por vez, em milesimos de ponto (fase 55), sobre a
 * soma do que conta. As ocorrencias de uma serie sem linha (`somarVarias`)
 * nao tem tempo informado: valem o peso inteiro.
 */
export class SomaDoPeriodo {
  private readonly soma: SomaDoQueConta;

  constructor(de: DataCivil, ate: DataCivil, hoje: DataCivil) {
    this.soma = new SomaDoQueConta(de, ate, hoje);
  }

  somar(data: DataCivil, peso: number, concluida: boolean, naoFeita: boolean, tempo: Tempo): void {
    this.soma.somar(data, pontosEmMilesimos(peso, tempo), concluida, naoFeita);
  }

  /** Como `somar` em cada uma, com o tempo planejado; as `datas` vem em ordem crescente. */
  somarVarias(
    datas: readonly DataCivil[],
    peso: number,
    concluida: boolean,
    naoFeita: boolean,
  ): void {
    this.soma.somarVarias(datas, pontosEmMilesimos(peso, TEMPO_PLANEJADO), concluida, naoFeita);
  }

  resultado(): Produtividade {
    return produtividade(this.soma.total());
  }
}

/**
 * `porDia` uma ocorrencia por vez, como `SomaDoPeriodo`, em milesimos. So ate
 * hoje: ali tudo conta, e o "Nao fiz" nao muda nada (a futura nao aparece por
 * dia).
 */
export class SomaPorDia {
  private readonly somas = new Map<DataCivil, Total>();
  private readonly ultimoDia: DataCivil;

  constructor(
    private readonly de: DataCivil,
    ate: DataCivil,
    hoje: DataCivil,
  ) {
    this.ultimoDia = hoje < ate ? hoje : ate;
  }

  somar(data: DataCivil, peso: number, concluida: boolean, _naoFeita: boolean, tempo: Tempo): void {
    if (data < this.de || data > this.ultimoDia) return;
    const { inteiro, feito } = pontosEmMilesimos(peso, tempo);
    const soma = this.somas.get(data) ?? { concluido: 0, contam: 0 };
    soma.contam += inteiro;
    if (concluida) soma.concluido += feito;
    this.somas.set(data, soma);
  }

  /** Como `somar` em cada uma, com o tempo planejado; as `datas` vem em ordem crescente. */
  somarVarias(
    datas: readonly DataCivil[],
    peso: number,
    concluida: boolean,
    naoFeita: boolean,
  ): void {
    for (const data of datas) {
      if (data > this.ultimoDia) break;
      this.somar(data, peso, concluida, naoFeita, TEMPO_PLANEJADO);
    }
  }

  resultado(): ProdutividadeDoDia[] {
    return [...this.somas]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([data, total]) => ({ data, ...produtividade(total) }));
  }
}

/** Em pontos, de um total em milesimos; o percentual sai dos milesimos. */
function produtividade({ concluido, contam }: Total): Produtividade {
  return {
    pontosConcluidos: emPontos(concluido),
    pontosTotais: emPontos(contam),
    percentual: percentual(concluido, contam),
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
