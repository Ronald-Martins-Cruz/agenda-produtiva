import { type DataCivil, somarDias } from "../data-civil/DataCivil.js";
import { duracaoDoHorario } from "../tarefa/Horario.js";
import { type Ocorrencia } from "../tarefa/Ocorrencia.js";

/**
 * A regra da produtividade (design 4.1), pura: recebe as ocorrencias ja
 * montadas (as excluidas fora, a movida na data nova) e o "agora" do
 * navegador (o dia e a hora) por parametro. Nenhuma leitura de relogio.
 *
 * As datas sao `AAAA-MM-DD` e as horas `HH:mm`: de largura fixa, a ordem do
 * texto e a do calendario e a do relogio, e os `<`/`>` abaixo as comparam.
 */

/**
 * O agora do navegador (restricao 3 do CLAUDE.md): o dia e a hora, `HH:mm`.
 * Uma ocorrencia conta quando ja terminou nele (design 4.1, 2).
 */
export type Agora = { hoje: DataCivil; hora: string };

/** O horario de uma ocorrencia, que diz quando ela termina. */
type Termino = Pick<Ocorrencia, "hora" | "horaFim">;

/** O que a soma le de uma ocorrencia, alem da data e da conclusao. */
type CamposDaSoma = Pick<Ocorrencia, "peso" | "hora" | "horaFim" | "duracaoMinutos">;

/**
 * O que a regra le de uma ocorrencia (design 4.1): com o horario, que da o
 * termino e o tempo planejado, e o tempo realizado (fase 55).
 */
export type OcorrenciaContavel = Pick<Ocorrencia, "data" | "concluida" | "minutosRealizados"> &
  CamposDaSoma;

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

/** Converte um peso (ate tres casas) para milesimos inteiros, sem drift de float. */
export function pesoEmMilesimos(peso: number): number {
  return Math.round(MILESIMOS_POR_PONTO * peso);
}

/**
 * Os pontos de uma ocorrencia, em milesimos (fase 55): o inteiro e o peso; o
 * feito e proporcional ao tempo realizado, com teto no peso, para baixo
 * (`floor(1000 x peso x min(r, p) / p)`). Sem tempo informado, ou sem
 * duracao, o peso inteiro.
 */
export function pontosEmMilesimos(peso: number, { planejado, realizado }: Tempo): Valor {
  const inteiro = pesoEmMilesimos(peso);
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
 * O que ja terminou em `agora` (design 4.1, 2), decidido num lugar so: a
 * ocorrencia com hora termina no termino, que cai no dia seguinte quando ele
 * vem antes da hora (a que atravessa a meia-noite, e a que termina a 00:00);
 * a sem hora termina no fim do dia dela. Em qualquer estado: a concluida e a
 * "Nao fiz" tambem esperam o termino.
 */
export class Terminadas {
  private readonly hoje: DataCivil;
  private readonly ontem: DataCivil;
  private readonly anteontem: DataCivil;

  constructor(private readonly agora: Agora) {
    this.hoje = agora.hoje;
    this.ontem = somarDias(agora.hoje, -1);
    this.anteontem = somarDias(agora.hoje, -2);
  }

  /**
   * O ultimo dia em que uma ocorrencia com este horario ja terminou: as de
   * data ate ele terminaram, e as depois dele, nao.
   */
  ultimoDia({ hora, horaFim }: Termino): DataCivil {
    if (hora === null || horaFim === null) return this.ontem;
    const oTerminoDeHojeChegou = horaFim <= this.agora.hora;
    if (horaFim < hora) return oTerminoDeHojeChegou ? this.ontem : this.anteontem;
    return oTerminoDeHojeChegou ? this.hoje : this.ontem;
  }
}

/** Soma o que conta em `[de, ate]`: as ocorrencias que ja terminaram em `agora`. */
export function calcular(
  ocorrencias: readonly OcorrenciaContavel[],
  de: DataCivil,
  ate: DataCivil,
  agora: Agora,
): Produtividade {
  const soma = new SomaDoPeriodo(de, ate, agora);
  for (const o of ocorrencias) {
    soma.somar(o.data, o, o.concluida, o.minutosRealizados);
  }
  return soma.resultado();
}

/**
 * Uma entrada por dia de `[de, ate]` que tenha algo que ja terminou em
 * `agora`, em ordem de data. Os dias futuros nunca entram: nada neles
 * terminou.
 */
export function porDia(
  ocorrencias: readonly OcorrenciaContavel[],
  de: DataCivil,
  ate: DataCivil,
  agora: Agora,
): ProdutividadeDoDia[] {
  const soma = new SomaPorDia(de, ate, agora);
  for (const o of ocorrencias) {
    soma.somar(o.data, o, o.concluida, o.minutosRealizados);
  }
  return soma.resultado();
}

/**
 * O que conta (design 4.1) numa grandeza qualquer, uma ocorrencia por vez,
 * sem guardar a lista: quem percorre centenas de milhares de ocorrencias (um
 * periodo de 10 anos) soma direto. A produtividade soma milesimos de ponto; a
 * Analise, tambem minutos e ocorrencias. O que conta e decidido num lugar so
 * (`Terminadas`), para uma ocorrencia e para varias.
 */
export class SomaDoQueConta {
  private concluido = 0;
  private contam = 0;
  private readonly terminadas: Terminadas | null;

  /** Com `agora` nulo, tudo o que esta no periodo conta: e o planejado da Analise. */
  constructor(
    private readonly de: DataCivil,
    private readonly ate: DataCivil,
    agora: Agora | null,
  ) {
    this.terminadas = agora === null ? null : new Terminadas(agora);
  }

  somar(data: DataCivil, termino: Termino, { inteiro, feito }: Valor, concluida: boolean): void {
    if (data < this.de || data > this.ultimoDiaQueConta(termino)) return;
    this.contam += inteiro;
    if (concluida) this.concluido += feito;
  }

  /** Como `somar` em cada uma, com o mesmo valor; as `datas` vem em ordem crescente. */
  somarVarias(
    datas: readonly DataCivil[],
    termino: Termino,
    { inteiro, feito }: Valor,
    concluida: boolean,
  ): void {
    const ultimoDia = this.ultimoDiaQueConta(termino);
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
   * O que conta (design 4.1, 2): a que ja terminou, ate o fim do periodo. O
   * numerador continua so com as concluidas.
   */
  private ultimoDiaQueConta(termino: Termino): DataCivil {
    const ultimo = this.terminadas?.ultimoDia(termino) ?? this.ate;
    return ultimo < this.ate ? ultimo : this.ate;
  }
}

/**
 * `calcular` uma ocorrencia por vez, em milesimos de ponto (fase 55), sobre a
 * soma do que conta. As ocorrencias de uma serie sem linha (`somarVarias`)
 * nao tem tempo informado: valem o peso inteiro.
 */
export class SomaDoPeriodo {
  private readonly soma: SomaDoQueConta;

  constructor(de: DataCivil, ate: DataCivil, agora: Agora) {
    this.soma = new SomaDoQueConta(de, ate, agora);
  }

  somar(
    data: DataCivil,
    campos: CamposDaSoma,
    concluida: boolean,
    minutosRealizados: number | null,
  ): void {
    const tempo = tempoDe(campos, minutosRealizados);
    this.soma.somar(data, campos, pontosEmMilesimos(campos.peso, tempo), concluida);
  }

  /** Como `somar` em cada uma, com o tempo planejado; as `datas` vem em ordem crescente. */
  somarVarias(datas: readonly DataCivil[], campos: CamposDaSoma, concluida: boolean): void {
    const tempo = tempoDe(campos, null);
    this.soma.somarVarias(datas, campos, pontosEmMilesimos(campos.peso, tempo), concluida);
  }

  resultado(): Produtividade {
    return produtividade(this.soma.total());
  }
}

/**
 * `porDia` uma ocorrencia por vez, como `SomaDoPeriodo`, em milesimos: so as
 * que ja terminaram (`Terminadas`), cada uma no dia dela.
 */
export class SomaPorDia {
  private readonly somas = new Map<DataCivil, Total>();
  private readonly terminadas: Terminadas;

  constructor(
    private readonly de: DataCivil,
    private readonly ate: DataCivil,
    agora: Agora,
  ) {
    this.terminadas = new Terminadas(agora);
  }

  somar(
    data: DataCivil,
    campos: CamposDaSoma,
    concluida: boolean,
    minutosRealizados: number | null,
  ): void {
    if (data < this.de || data > this.ate || data > this.terminadas.ultimoDia(campos)) return;
    const { inteiro, feito } = pontosEmMilesimos(campos.peso, tempoDe(campos, minutosRealizados));
    const soma = this.somas.get(data) ?? { concluido: 0, contam: 0 };
    soma.contam += inteiro;
    if (concluida) soma.concluido += feito;
    this.somas.set(data, soma);
  }

  /** Como `somar` em cada uma, com o tempo planejado; as `datas` vem em ordem crescente. */
  somarVarias(datas: readonly DataCivil[], campos: CamposDaSoma, concluida: boolean): void {
    const ultimoDia = this.terminadas.ultimoDia(campos);
    for (const data of datas) {
      if (data > ultimoDia) break;
      this.somar(data, campos, concluida, null);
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
