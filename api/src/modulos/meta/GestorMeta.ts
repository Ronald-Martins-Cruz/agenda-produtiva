import { EntradaInvalidaException } from "../../excecoes/EntradaInvalidaException.js";
import { NaoEncontradoException } from "../../excecoes/NaoEncontradoException.js";
import { RegraNegocioException } from "../../excecoes/RegraNegocioException.js";
import { type Categoria } from "../categoria/Categoria.js";
import { type RepositorioCategoria } from "../categoria/RepositorioCategoria.js";
import { comparar, inicioDaSemana, somarDias } from "../data-civil/DataCivil.js";
import { type Relogio } from "../relogio/Relogio.js";
import { percorrerContaveis } from "../tarefa/MontagemOcorrencias.js";
import { type RepositorioTarefa } from "../tarefa/RepositorioTarefa.js";
import { type Meta } from "./Meta.js";
import { MetaDto } from "./MetaDto.js";
import {
  type MetaComProgresso,
  type MetaDaSemana,
  MetasDaSemana,
  ProgressoDasMetas,
  type SomaDasMetas,
} from "./ProgressoMeta.js";
import { type RepositorioMeta } from "./RepositorioMeta.js";
import { STATUS_ENTRADA_INVALIDA, type ValidadorMeta } from "./ValidadorMeta.js";

const MENSAGEM_NAO_ENCONTRADA = "Meta nao encontrada";
const MENSAGEM_CATEGORIA_NAO_ENCONTRADA = "categoriaId: categoria nao encontrada";

// Os 409 vao para a tela como vieram, em pt-BR, como os das categorias.
const MENSAGEM_ENCERRADA_NAO_SE_EDITA = "A meta encerrada não se edita.";
const MENSAGEM_SO_SEMANAL_ENCERRA = "Só a meta semanal se encerra.";
const MENSAGEM_JA_ENCERRADA = "A meta já está encerrada.";
const MENSAGEM_COMECOU_NESTA_SEMANA =
  "A meta começou nesta semana e não pode ser encerrada: exclua-a.";
const categoriaArquivada = (nome: string): string => `A categoria "${nome}" está arquivada.`;

/** O valor que vale por ultimo; toda meta nasce com uma vigencia. */
function ultimoValor(meta: Meta): number {
  const ultima = meta.valores.at(-1);
  if (!ultima) {
    throw new Error("A meta nao tem valor");
  }
  return ultima.valor;
}

/**
 * As metas do usuario (escopo v3.2 3): o cadastro (fase 54) e o progresso
 * (fase 57), que se calcula das tarefas a cada consulta, pela regra pura de
 * `ProgressoMeta.ts`. Nada aqui tem desfazer nem grava no diario `alteracao`
 * (escopo v3.2 3.5). A semana vem do `hoje` do navegador; a API nao le o
 * relogio para decidir.
 */
export class GestorMeta {
  constructor(
    private readonly repositorioMeta: RepositorioMeta,
    private readonly repositorioCategoria: RepositorioCategoria,
    private readonly repositorioTarefa: RepositorioTarefa,
    private readonly validadorMeta: ValidadorMeta,
    private readonly relogio: Relogio,
  ) {}

  /**
   * As metas do usuario, em ordem de criacao, com as vigencias do valor, a
   * situacao, o periodo atual e, na semanal, o historico (fase 57), julgados
   * com o `hoje` do navegador e contados com o que ja terminou na `hora`.
   */
  async listar(usuarioId: number, consultaBruta: unknown): Promise<MetaComProgresso[]> {
    const agora = this.validadorMeta.comAgora(consultaBruta);
    const metas = await this.repositorioMeta.listar(usuarioId);
    const progresso = new ProgressoDasMetas(metas, agora);

    return progresso.resultado(await this.somarOcorrencias(usuarioId, progresso.soma));
  }

  /**
   * O painel "Metas da semana" (escopo v3.2 4.2): as metas que valiam na
   * semana que contem `data`, com o progresso dela (a fixa, o do periodo
   * inteiro, contado com o que ja terminou em `hoje` e `hora`).
   */
  async daSemana(usuarioId: number, consultaBruta: unknown): Promise<MetaDaSemana[]> {
    const { data, hoje, hora } = this.validadorMeta.daSemana(consultaBruta);
    const metas = await this.repositorioMeta.listar(usuarioId);
    const semana = new MetasDaSemana(metas, data, { hoje, hora });

    return semana.resultado(await this.somarOcorrencias(usuarioId, semana.soma));
  }

  /**
   * A semanal comeca no domingo da semana de `hoje`, sem `ate`; a fixa, no
   * `de` pedido. O primeiro valor vale desde `de`. O alvo, quando ha, e uma
   * categoria ou subcategoria ativa do usuario.
   */
  async criar(usuarioId: number, consultaBruta: unknown, corpoBruto: unknown): Promise<MetaDto> {
    const { hoje } = this.validadorMeta.comHoje(consultaBruta);
    const dados = this.validadorMeta.criar(corpoBruto);
    if (dados.categoriaId !== null) {
      await this.exigirCategoriaAtiva(usuarioId, dados.categoriaId);
    }

    const semanal = dados.periodo === "semanal";
    const de = semanal || dados.de === undefined ? inicioDaSemana(hoje) : dados.de;
    const ate = semanal || dados.ate === undefined ? null : dados.ate;

    const agora = this.relogio.agora();
    const meta = await this.repositorioMeta.emTransacao(async (repositorio) => {
      const id = await repositorio.criar(
        usuarioId,
        {
          categoriaId: dados.categoriaId,
          medida: dados.medida,
          periodo: dados.periodo,
          de,
          ate,
          valor: dados.valor,
        },
        agora,
      );
      return this.buscarNo(repositorio, usuarioId, id);
    });

    return new MetaDto(meta);
  }

  /**
   * Na semanal, so o valor, que vale desde o domingo da semana de `hoje` (nunca
   * antes do comeco da meta); as vigencias anteriores ficam, e a encerrada nao
   * se edita (escopo v3.2 3.3). Na fixa, o valor e as datas, que valem para a
   * meta inteira: a vigencia unica passa a valer desde o `de` (3.4).
   */
  async editar(
    usuarioId: number,
    parametrosBrutos: unknown,
    consultaBruta: unknown,
    corpoBruto: unknown,
  ): Promise<MetaDto> {
    const { id } = this.validadorMeta.parametros(parametrosBrutos);
    const { hoje } = this.validadorMeta.comHoje(consultaBruta);
    const mudancas = this.validadorMeta.editar(corpoBruto);
    const agora = this.relogio.agora();

    const meta = await this.repositorioMeta.emTransacao(async (repositorio) => {
      const atual = await this.travar(repositorio, usuarioId, id);
      const valor =
        mudancas.valor === undefined
          ? undefined
          : this.validadorMeta.valorDaMedida(atual.medida, mudancas.valor);

      if (atual.periodo === "semanal") {
        this.validadorMeta.semDatas(mudancas);
        if (atual.semanalEncerrada) {
          throw new RegraNegocioException(MENSAGEM_ENCERRADA_NAO_SE_EDITA);
        }
        if (valor !== undefined) {
          const domingo = inicioDaSemana(hoje);
          const desde = comparar(domingo, atual.de) < 0 ? atual.de : domingo;
          await repositorio.gravarValor(usuarioId, id, desde, valor, agora);
        }
      } else {
        // A fixa sempre tem `ate` (restricao `meta_fixa_com_ate`).
        const periodo = this.validadorMeta.periodoFixo(
          mudancas.de ?? atual.de,
          mudancas.ate ?? atual.ate ?? atual.de,
        );
        await repositorio.redefinirPeriodoFixo(
          usuarioId,
          id,
          { ...periodo, valor: valor ?? ultimoValor(atual) },
          agora,
        );
      }

      return this.buscarNo(repositorio, usuarioId, id);
    });

    return new MetaDto(meta);
  }

  /**
   * "Encerrar" (escopo v3.2 3.3): so a semanal em andamento, que passa a
   * terminar no sabado da semana anterior a de `hoje`. A que comecou na semana
   * de `hoje` ficaria sem semana nenhuma: 409, e ela se exclui (decisoes v3.2).
   * A vigencia que so comecaria depois do novo `ate` sai.
   */
  async encerrar(
    usuarioId: number,
    parametrosBrutos: unknown,
    consultaBruta: unknown,
  ): Promise<MetaDto> {
    const { id } = this.validadorMeta.parametros(parametrosBrutos);
    const { hoje } = this.validadorMeta.comHoje(consultaBruta);
    const agora = this.relogio.agora();

    const meta = await this.repositorioMeta.emTransacao(async (repositorio) => {
      const atual = await this.travar(repositorio, usuarioId, id);
      if (atual.periodo !== "semanal") {
        throw new RegraNegocioException(MENSAGEM_SO_SEMANAL_ENCERRA);
      }
      if (atual.semanalEncerrada) {
        throw new RegraNegocioException(MENSAGEM_JA_ENCERRADA);
      }

      const domingo = inicioDaSemana(hoje);
      if (comparar(atual.de, domingo) >= 0) {
        throw new RegraNegocioException(MENSAGEM_COMECOU_NESTA_SEMANA);
      }

      await repositorio.encerrar(usuarioId, id, somarDias(domingo, -1), agora);
      return this.buscarNo(repositorio, usuarioId, id);
    });

    return new MetaDto(meta);
  }

  /** Apaga a meta e as vigencias, sem desfazer (escopo v3.2 3.5). */
  async excluir(usuarioId: number, parametrosBrutos: unknown): Promise<void> {
    const { id } = this.validadorMeta.parametros(parametrosBrutos);
    await this.buscarNo(this.repositorioMeta, usuarioId, id);

    await this.repositorioMeta.excluir(usuarioId, id);
  }

  /**
   * Monta as ocorrencias dos periodos que a soma pede, pelo mesmo caminho da
   * Analise (`listarDoPeriodo` e o percurso, so o periodo exato), uma vez
   * para todas as metas, em pedacos de no maximo `PERIODO_MAXIMO_DIAS`.
   * Devolve a arvore atual das categorias, que da o alvo.
   */
  private async somarOcorrencias(usuarioId: number, soma: SomaDasMetas): Promise<Categoria[]> {
    for (const { de, ate } of soma.intervalos()) {
      const dados = await this.repositorioTarefa.listarDoPeriodo(usuarioId, de, ate);
      percorrerContaveis(dados, de, ate, {
        uma: (dia, campos, concluida, minutosRealizados) => {
          soma.somar(dia, campos, concluida, minutosRealizados);
        },
        varias: (datas, campos, concluida) => {
          soma.somarVarias(datas, campos, concluida);
        },
      });
    }

    return this.repositorioCategoria.listar(usuarioId);
  }

  /** A meta do usuario, travada ate o fim da transacao (404 senao). */
  private async travar(
    repositorio: RepositorioMeta,
    usuarioId: number,
    id: number,
  ): Promise<Meta> {
    const meta = await repositorio.buscarParaAlterar(usuarioId, id);
    if (!meta) {
      throw new NaoEncontradoException(MENSAGEM_NAO_ENCONTRADA);
    }
    return meta;
  }

  private async buscarNo(
    repositorio: RepositorioMeta,
    usuarioId: number,
    id: number,
  ): Promise<Meta> {
    const meta = await repositorio.buscarPorId(usuarioId, id);
    if (!meta) {
      throw new NaoEncontradoException(MENSAGEM_NAO_ENCONTRADA);
    }
    return meta;
  }

  /**
   * O alvo e do usuario (422 senao, como a categoria da tarefa) e nao esta
   * arquivado (409, como na tarefa).
   */
  private async exigirCategoriaAtiva(usuarioId: number, categoriaId: number): Promise<void> {
    const categoria = await this.repositorioCategoria.buscarPorId(usuarioId, categoriaId);
    if (!categoria) {
      throw new EntradaInvalidaException(
        MENSAGEM_CATEGORIA_NAO_ENCONTRADA,
        STATUS_ENTRADA_INVALIDA,
      );
    }
    if (categoria.arquivada) {
      throw new RegraNegocioException(categoriaArquivada(categoria.nome));
    }
  }
}
