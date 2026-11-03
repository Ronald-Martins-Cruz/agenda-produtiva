import { PERIODO_MAXIMO_DIAS } from "../../config/constantes.js";
import { type Analise, type OcorrenciaDaAnalise, SomaDaAnalise } from "../analise/Analise.js";
import { type Categoria } from "../categoria/Categoria.js";
import {
  type DataCivil,
  diasEntre,
  inicioDaSemana,
  somarDias,
} from "../data-civil/DataCivil.js";
import { SomaDoQueConta, type Valor } from "../produtividade/Produtividade.js";
import { type CamposContaveis } from "../tarefa/MontagemOcorrencias.js";
import { type MedidaMeta, type Meta } from "./Meta.js";
import { MetaDto } from "./MetaDto.js";

/**
 * O progresso das metas (escopo v3.2 3), puro: recebe as metas, as
 * ocorrencias ja montadas (como na Analise: sem as excluidas, na data
 * efetiva, a que atravessa a meia-noite inteira no dia do inicio, so as do
 * periodo exato) e a arvore atual das categorias, com o "hoje" do navegador
 * por parametro. Nenhuma leitura de relogio, e nada se guarda: tudo sai das
 * tarefas, a cada consulta.
 *
 * As medidas sao as somas da Analise (`SomaDaAnalise`), para o alvo e o
 * periodo da meta: a produtividade e o cumprimento em pontos, as horas sao o
 * concluido em minutos. As vezes contam as concluidas pela soma do que conta
 * da produtividade (`SomaDoQueConta`). Nada aqui decide de novo o que conta.
 *
 * As datas sao `AAAA-MM-DD`: os `<`/`>` abaixo comparam datas.
 */

/**
 * O veredito de um periodo (escopo v3.2 3.2): `futura` antes de comecar;
 * `atingida` ou `nao_atingida` depois de acabar; em andamento, `atingida`
 * nas vezes e nas horas que ja chegaram ao valor (so sobem) e `em_andamento`
 * no resto. A produtividade sem nada que conte e `neutra`, durante e depois.
 */
export type Veredito = "atingida" | "nao_atingida" | "em_andamento" | "neutra" | "futura";

/** A semanal com `ate` e a fixa com o `ate` antes de hoje estao encerradas. */
type SituacaoMeta = "em_andamento" | "futura" | "encerrada";

/** Um periodo de `de` a `ate`, os dois inclusos. */
type Periodo = { de: DataCivil; ate: DataCivil };

/**
 * Um periodo julgado: o valor que vale nele (pela vigencia), o numero (o
 * percentual, nulo quando nada conta; as vezes; ou os minutos) e o veredito.
 */
export type Progresso = Periodo & { valor: number; numero: number | null; veredito: Veredito };

/** `GET /metas`: a meta, a situacao, o periodo atual e, na semanal, o historico. */
export class MetaComProgresso extends MetaDto {
  readonly situacao: SituacaoMeta;
  readonly periodoAtual: Progresso;
  /** Na semanal, as semanas antes da atual, da mais recente a mais antiga; vazio na fixa. */
  readonly historico: Progresso[];

  constructor(meta: Meta, situacao: SituacaoMeta, periodoAtual: Progresso, historico: Progresso[]) {
    super(meta);
    this.situacao = situacao;
    this.periodoAtual = periodoAtual;
    this.historico = historico;
  }
}

/** `GET /metas/semana`: a meta e o progresso dela na semana (a fixa, o do periodo inteiro). */
export class MetaDaSemana extends MetaDto {
  readonly progresso: Progresso;

  constructor(meta: Meta, progresso: Progresso) {
    super(meta);
    this.progresso = progresso;
  }
}

/** Domingo mais seis dias: a semana do design 4.2. */
const DIAS_DEPOIS_DO_DOMINGO = 6;
const DIAS_NA_SEMANA = 7;

/** Cada concluida e uma vez (escopo v3.2 3.1). */
const UMA_VEZ: Valor = { inteiro: 1, feito: 1 };

/** A semana de domingo a sabado que contem `data`. */
function semanaDe(data: DataCivil): Periodo {
  const de = inicioDaSemana(data);
  return { de, ate: somarDias(de, DIAS_DEPOIS_DO_DOMINGO) };
}

/** As semanas de `de` (um domingo) ate a de `ate`, da mais recente para a mais antiga. */
function semanasAte(de: DataCivil, ate: DataCivil): Periodo[] {
  const semanas: Periodo[] = [];
  for (let domingo = inicioDaSemana(ate); domingo >= de; domingo = somarDias(domingo, -DIAS_NA_SEMANA)) {
    semanas.push({ de: domingo, ate: somarDias(domingo, DIAS_DEPOIS_DO_DOMINGO) });
  }
  return semanas;
}

/** A fixa sempre tem `ate` (restricao `meta_fixa_com_ate`). */
function periodoDaFixa(meta: Meta): Periodo {
  return { de: meta.de, ate: meta.ate ?? meta.de };
}

type PlanoDaMeta = {
  meta: Meta;
  situacao: SituacaoMeta;
  atual: Periodo;
  historico: Periodo[];
};

/**
 * Os periodos que `GET /metas` mostra de uma meta. A fixa: o periodo dela. Na
 * semanal, o atual e uma semana, e o historico, as de antes dele, desde o
 * domingo de `de`: juntos dao todas, sem repetir nenhuma. O atual da
 * encerrada e a ultima semana; o da em andamento, a semana de hoje; o da que
 * comeca depois de hoje (o relogio do navegador atrasado), a primeira.
 */
function planoDaMeta(meta: Meta, hoje: DataCivil): PlanoDaMeta {
  if (meta.periodo === "fixo") {
    const periodo = periodoDaFixa(meta);
    let situacao: SituacaoMeta = "em_andamento";
    if (periodo.ate < hoje) situacao = "encerrada";
    else if (periodo.de > hoje) situacao = "futura";
    return { meta, situacao, atual: periodo, historico: [] };
  }
  if (meta.ate !== null) {
    return semanalComAtual(meta, "encerrada", semanaDe(meta.ate));
  }
  if (meta.de > hoje) {
    return { meta, situacao: "futura", atual: semanaDe(meta.de), historico: [] };
  }
  return semanalComAtual(meta, "em_andamento", semanaDe(hoje));
}

/** A semanal com o atual e o historico das semanas antes dele. */
function semanalComAtual(meta: Meta, situacao: SituacaoMeta, atual: Periodo): PlanoDaMeta {
  return { meta, situacao, atual, historico: semanasAte(meta.de, somarDias(atual.de, -1)) };
}

/**
 * O periodo da meta no painel da semana: a propria semana, na semanal que
 * valia nela; o periodo inteiro, na fixa que a cruza; nulo, se nenhum.
 */
function periodoNaSemana(meta: Meta, semana: Periodo): Periodo | null {
  const periodo = meta.periodo === "fixo" ? periodoDaFixa(meta) : null;
  const ate = periodo?.ate ?? meta.ate;
  const cruza = meta.de <= semana.ate && (ate === null || ate >= semana.de);
  if (!cruza) return null;
  return periodo ?? semana;
}

/**
 * O valor que vale no periodo: o da ultima vigencia que comecou ate o
 * primeiro dia dele. A primeira vigencia e sempre a de `de` (fase 54).
 */
function valorNoPeriodo(meta: Meta, periodo: Periodo): number {
  let valor = meta.valores[0]?.valor ?? 0;
  for (const vigencia of meta.valores) {
    if (vigencia.desde <= periodo.de) valor = vigencia.valor;
  }
  return valor;
}

function veredito(
  medida: MedidaMeta,
  numero: number | null,
  valor: number,
  periodo: Periodo,
  hoje: DataCivil,
): Veredito {
  if (periodo.de > hoje) return "futura";
  // So a produtividade e nula: nada contou no alvo (o "—" do design 4.1).
  if (numero === null) return "neutra";
  const chegou = numero >= valor;
  if (periodo.ate < hoje) return chegou ? "atingida" : "nao_atingida";
  // A produtividade sobe e desce: so tem veredito no fim do periodo.
  return medida !== "produtividade" && chegou ? "atingida" : "em_andamento";
}

const chaveDe = ({ de, ate }: Periodo): string => `${de}|${ate}`;

/**
 * Os numeros de um periodo, uma ocorrencia por vez: a Analise (os pontos e os
 * minutos de cada categoria, com o "hoje") e as vezes de cada categoria. O
 * alvo so entra no fim, com a arvore atual.
 */
class SomaDoPeriodo {
  private readonly analise: SomaDaAnalise;
  private readonly vezes = new Map<number, SomaDoQueConta>();
  private resultado: Analise | undefined;

  constructor(
    private readonly periodo: Periodo,
    private readonly hoje: DataCivil,
  ) {
    this.analise = new SomaDaAnalise(periodo.de, periodo.ate, hoje);
  }

  somar(
    data: DataCivil,
    campos: CamposContaveis,
    concluida: boolean,
    naoFeita: boolean,
    minutosRealizados: number | null,
  ): void {
    this.analise.somar(data, campos, concluida, naoFeita, minutosRealizados);
    this.vezesDe(campos.categoriaId).somar(data, UMA_VEZ, concluida, naoFeita);
  }

  somarVarias(
    datas: readonly DataCivil[],
    campos: CamposContaveis,
    concluida: boolean,
    naoFeita: boolean,
  ): void {
    this.analise.somarVarias(datas, campos, concluida, naoFeita);
    this.vezesDe(campos.categoriaId).somarVarias(datas, UMA_VEZ, concluida, naoFeita);
  }

  /** O numero da medida no alvo (`null` = todas as tarefas). */
  numero(medida: MedidaMeta, alvo: number | null, categorias: readonly Categoria[]): number | null {
    if (medida === "vezes") {
      const ids = alvo === null ? [...this.vezes.keys()] : idsDoAlvo(alvo, categorias);
      return ids.reduce((total, id) => total + (this.vezes.get(id)?.total().concluido ?? 0), 0);
    }
    const linha = linhaDoAlvo(this.analiseDe(categorias), alvo);
    if (medida === "produtividade") return linha?.pontos.cumprimento ?? null;
    return linha?.minutos.concluido ?? 0;
  }

  /** As metas de um periodo dividem a Analise dele (a arvore e a mesma). */
  private analiseDe(categorias: readonly Categoria[]): Analise {
    this.resultado ??= this.analise.resultado(categorias);
    return this.resultado;
  }

  private vezesDe(categoriaId: number): SomaDoQueConta {
    let soma = this.vezes.get(categoriaId);
    if (soma === undefined) {
      soma = new SomaDoQueConta(this.periodo.de, this.periodo.ate, this.hoje);
      this.vezes.set(categoriaId, soma);
    }
    return soma;
  }
}

/**
 * A linha da Analise que e o alvo: o total, a categoria (que soma as
 * subcategorias dela) ou a subcategoria. Nula quando o alvo nao teve
 * ocorrencia no periodo.
 */
function linhaDoAlvo(analise: Analise, alvo: number | null): Analise["total"] | null {
  if (alvo === null) return analise.total;
  const categoria = analise.categorias.find((linha) => linha.id === alvo);
  if (categoria !== undefined) return categoria;
  for (const linha of analise.categorias) {
    const subcategoria = linha.subcategorias.find((sub) => !sub.geral && sub.id === alvo);
    if (subcategoria !== undefined) return subcategoria;
  }
  return null;
}

/** O alvo e as filhas dele na arvore atual, como a linha da categoria da Analise. */
function idsDoAlvo(alvo: number, categorias: readonly Categoria[]): number[] {
  return [alvo, ...categorias.filter((c) => c.paiId === alvo).map((c) => c.id)];
}

/**
 * Os numeros de varios periodos de uma montagem so (decisoes v3.2: o
 * historico monta as ocorrencias uma vez e as reparte por semana). Os
 * periodos iguais dividem a soma; as semanas se acham pelo domingo, e os
 * outros (as fixas), pelas pontas.
 */
export class SomaDasMetas {
  private readonly porChave = new Map<string, SomaDoPeriodo>();
  private readonly porSemana = new Map<DataCivil, SomaDoPeriodo>();
  private readonly outros: { periodo: Periodo; soma: SomaDoPeriodo }[] = [];
  private readonly periodos: Periodo[] = [];
  /** O domingo de cada data ja vista: a mesma data volta muitas vezes. */
  private readonly domingos = new Map<DataCivil, DataCivil>();

  constructor(
    periodos: readonly Periodo[],
    private readonly hoje: DataCivil,
  ) {
    for (const periodo of periodos) {
      const chave = chaveDe(periodo);
      if (this.porChave.has(chave)) continue;
      const soma = new SomaDoPeriodo(periodo, hoje);
      this.porChave.set(chave, soma);
      this.periodos.push(periodo);
      if (this.ehSemana(periodo)) this.porSemana.set(periodo.de, soma);
      else this.outros.push({ periodo, soma });
    }
  }

  /**
   * O que ler: os periodos juntos onde se cruzam ou se tocam, em ordem, e
   * cortados em pedacos de no maximo `PERIODO_MAXIMO_DIAS` (o limite de toda
   * consulta). Cada dia sai uma vez so.
   */
  intervalos(): Periodo[] {
    const juntos: Periodo[] = [];
    for (const { de, ate } of [...this.periodos].sort((a, b) => (a.de < b.de ? -1 : 1))) {
      const ultimo = juntos.at(-1);
      if (ultimo !== undefined && de <= somarDias(ultimo.ate, 1)) {
        if (ate > ultimo.ate) ultimo.ate = ate;
      } else {
        juntos.push({ de, ate });
      }
    }
    return juntos.flatMap(({ de, ate }) => {
      const pedacos: Periodo[] = [];
      let inicio = de;
      while (diasEntre(inicio, ate) > PERIODO_MAXIMO_DIAS) {
        const fim = somarDias(inicio, PERIODO_MAXIMO_DIAS);
        pedacos.push({ de: inicio, ate: fim });
        inicio = somarDias(fim, 1);
      }
      pedacos.push({ de: inicio, ate });
      return pedacos;
    });
  }

  somar(
    data: DataCivil,
    campos: CamposContaveis,
    concluida: boolean,
    naoFeita: boolean,
    minutosRealizados: number | null,
  ): void {
    this.porSemana.get(this.domingoDe(data))?.somar(data, campos, concluida, naoFeita, minutosRealizados);
    for (const { periodo, soma } of this.outros) {
      if (periodo.de <= data && data <= periodo.ate) {
        soma.somar(data, campos, concluida, naoFeita, minutosRealizados);
      }
    }
  }

  /** Como `somar` em cada uma; as `datas` vem em ordem crescente. */
  somarVarias(
    datas: readonly DataCivil[],
    campos: CamposContaveis,
    concluida: boolean,
    naoFeita: boolean,
  ): void {
    if (this.porSemana.size > 0) {
      const porDomingo = new Map<DataCivil, DataCivil[]>();
      for (const data of datas) {
        const domingo = this.domingoDe(data);
        const daSemana = porDomingo.get(domingo);
        if (daSemana === undefined) porDomingo.set(domingo, [data]);
        else daSemana.push(data);
      }
      for (const [domingo, daSemana] of porDomingo) {
        this.porSemana.get(domingo)?.somarVarias(daSemana, campos, concluida, naoFeita);
      }
    }
    // A soma do periodo deixa de fora as datas que nao sao dele.
    for (const { soma } of this.outros) soma.somarVarias(datas, campos, concluida, naoFeita);
  }

  /** O periodo julgado para a meta: o valor da vigencia, o numero e o veredito. */
  progresso(meta: Meta, periodo: Periodo, categorias: readonly Categoria[]): Progresso {
    const soma = this.porChave.get(chaveDe(periodo));
    if (soma === undefined) {
      throw new Error("Periodo fora da soma das metas");
    }
    const numero = soma.numero(meta.medida, meta.categoriaId, categorias);
    const valor = valorNoPeriodo(meta, periodo);
    return {
      de: periodo.de,
      ate: periodo.ate,
      valor,
      numero,
      veredito: veredito(meta.medida, numero, valor, periodo, this.hoje),
    };
  }

  private ehSemana({ de, ate }: Periodo): boolean {
    return this.domingoDe(de) === de && diasEntre(de, ate) === DIAS_DEPOIS_DO_DOMINGO;
  }

  private domingoDe(data: DataCivil): DataCivil {
    let domingo = this.domingos.get(data);
    if (domingo === undefined) {
      domingo = inicioDaSemana(data);
      this.domingos.set(data, domingo);
    }
    return domingo;
  }
}

/** `GET /metas?hoje`: cada meta com a situacao, o periodo atual e o historico. */
export class ProgressoDasMetas {
  readonly soma: SomaDasMetas;
  private readonly planos: PlanoDaMeta[];

  constructor(metas: readonly Meta[], hoje: DataCivil) {
    this.planos = metas.map((meta) => planoDaMeta(meta, hoje));
    this.soma = new SomaDasMetas(
      this.planos.flatMap(({ atual, historico }) => [atual, ...historico]),
      hoje,
    );
  }

  resultado(categorias: readonly Categoria[]): MetaComProgresso[] {
    return this.planos.map(
      ({ meta, situacao, atual, historico }) =>
        new MetaComProgresso(
          meta,
          situacao,
          this.soma.progresso(meta, atual, categorias),
          historico.map((periodo) => this.soma.progresso(meta, periodo, categorias)),
        ),
    );
  }
}

/**
 * `GET /metas/semana?data&hoje`, o painel da gaveta: na semana de domingo a
 * sabado que contem `data`, as semanais que valiam nela (com o numero da
 * semana) e depois as fixas que a cruzam (com o do periodo inteiro), cada
 * grupo na ordem das metas (a de criacao).
 */
export class MetasDaSemana {
  readonly soma: SomaDasMetas;
  private readonly itens: { meta: Meta; periodo: Periodo }[];

  constructor(metas: readonly Meta[], data: DataCivil, hoje: DataCivil) {
    const semana = semanaDe(data);
    const naSemana = (meta: Meta) => {
      const periodo = periodoNaSemana(meta, semana);
      return periodo === null ? [] : [{ meta, periodo }];
    };
    this.itens = [
      ...metas.filter((meta) => meta.periodo === "semanal").flatMap(naSemana),
      ...metas.filter((meta) => meta.periodo === "fixo").flatMap(naSemana),
    ];
    this.soma = new SomaDasMetas(
      this.itens.map(({ periodo }) => periodo),
      hoje,
    );
  }

  resultado(categorias: readonly Categoria[]): MetaDaSemana[] {
    return this.itens.map(
      ({ meta, periodo }) => new MetaDaSemana(meta, this.soma.progresso(meta, periodo, categorias)),
    );
  }
}

/** `ProgressoDasMetas` sobre uma lista ja montada. */
export function progressoDasMetas(
  ocorrencias: readonly OcorrenciaDaAnalise[],
  metas: readonly Meta[],
  categorias: readonly Categoria[],
  hoje: DataCivil,
): MetaComProgresso[] {
  const progresso = new ProgressoDasMetas(metas, hoje);
  somarTodas(progresso.soma, ocorrencias);
  return progresso.resultado(categorias);
}

/** `MetasDaSemana` sobre uma lista ja montada. */
export function metasDaSemana(
  ocorrencias: readonly OcorrenciaDaAnalise[],
  metas: readonly Meta[],
  categorias: readonly Categoria[],
  data: DataCivil,
  hoje: DataCivil,
): MetaDaSemana[] {
  const semana = new MetasDaSemana(metas, data, hoje);
  somarTodas(semana.soma, ocorrencias);
  return semana.resultado(categorias);
}

function somarTodas(soma: SomaDasMetas, ocorrencias: readonly OcorrenciaDaAnalise[]): void {
  for (const o of ocorrencias) {
    soma.somar(o.data, o, o.concluida, o.naoFeita, o.minutosRealizados);
  }
}
