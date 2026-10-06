import { EntradaInvalidaException } from "../../excecoes/EntradaInvalidaException.js";
import { NaoEncontradoException } from "../../excecoes/NaoEncontradoException.js";
import { type DataCivil } from "../data-civil/DataCivil.js";
import {
  normalizarInicio,
  ocorrenciaExiste,
  truncarAntes,
} from "../repeticao/MotorRepeticao.js";
import { type Repeticao } from "../repeticao/ValidadorRepeticao.js";
import { type Relogio } from "../relogio/Relogio.js";
import { montarOcorrencias } from "./MontagemOcorrencias.js";
import { temOcorrenciaVisivel } from "./OcorrenciaVisivel.js";
import { type Ocorrencia } from "./Ocorrencia.js";
import {
  type DadosTarefa,
  type RepositorioTarefa,
} from "./RepositorioTarefa.js";
import { type Tarefa } from "./Tarefa.js";
import { ResultadoTarefa, TarefaDto } from "./TarefaDto.js";
import {
  STATUS_ENTRADA_INVALIDA,
  type ValidadorTarefa,
} from "./ValidadorTarefa.js";

const MENSAGEM_NAO_ENCONTRADA = "Tarefa nao encontrada";
const MENSAGEM_OCORRENCIA_NAO_ENCONTRADA = "Ocorrencia nao encontrada";

type SerieComRepeticao = Tarefa & { repeticao: Repeticao };

/**
 * Tarefas avulsas e series (design 3). Toda operacao recebe o `usuarioId` da
 * sessao, e a tarefa de outro usuario responde 404, igual a uma que nao
 * existe. Toda operacao que escreve roda numa transacao so (a fase 07 grava o
 * diario do desfazer dentro dela).
 */
export class GestorTarefa {
  constructor(
    private readonly repositorioTarefa: RepositorioTarefa,
    private readonly validadorTarefa: ValidadorTarefa,
    private readonly relogio: Relogio,
  ) {}

  async criar(usuarioId: number, corpoBruto: unknown): Promise<ResultadoTarefa> {
    const dados = this.validadorTarefa.criar(corpoBruto);
    // Design 3: a data da serie e a primeira ocorrencia, ajustada a regra.
    const data = dados.repeticao
      ? this.inicioDaSerie(dados.repeticao, dados.data)
      : dados.data;
    const agora = this.relogio.agora();

    const tarefa = await this.repositorioTarefa.emTransacao((repositorio) =>
      repositorio.criar(
        usuarioId,
        {
          titulo: dados.titulo,
          descricao: dados.descricao,
          data,
          hora: dados.hora,
          peso: dados.peso,
          repeticao: dados.repeticao,
        },
        agora,
      ),
    );

    return new ResultadoTarefa(tarefa);
  }

  async buscarPorId(
    usuarioId: number,
    parametrosBrutos: unknown,
  ): Promise<TarefaDto> {
    const { id } = this.validadorTarefa.parametros(parametrosBrutos);

    const tarefa = await this.repositorioTarefa.buscarPorId(usuarioId, id);
    return new TarefaDto(this.exigirTarefa(tarefa));
  }

  async editar(
    usuarioId: number,
    parametrosBrutos: unknown,
    corpoBruto: unknown,
  ): Promise<ResultadoTarefa> {
    const { id } = this.validadorTarefa.parametros(parametrosBrutos);
    const alteracoes = this.validadorTarefa.editar(corpoBruto);
    const agora = this.relogio.agora();

    const atualizada = await this.repositorioTarefa.emTransacao(
      async (repositorio) => {
        const atual = this.exigirTarefa(
          await repositorio.buscarParaAlterar(usuarioId, id),
        );
        if (atual.repeticao !== null) {
          // Editar e mover com escopo e da fase 05.
          throw this.entradaInvalida(
            "edicao de tarefa repetida ainda nao suportada",
          );
        }

        return repositorio.atualizar(
          usuarioId,
          id,
          {
            titulo: alteracoes.titulo ?? atual.titulo,
            descricao: alteracoes.descricao ?? atual.descricao,
            data: alteracoes.data ?? atual.data,
            // `hora: null` e uma alteracao valida (dia inteiro); so
            // `undefined` significa "nao enviado".
            hora: alteracoes.hora === undefined ? atual.hora : alteracoes.hora,
            peso: alteracoes.peso ?? atual.peso,
            repeticao: null,
          },
          agora,
        );
      },
    );

    return new ResultadoTarefa(this.exigirTarefa(atualizada));
  }

  /**
   * Avulsa: conclui ou desmarca a tarefa. Repetida: conclui ou desmarca so a
   * ocorrencia da `dataOriginal`, que precisa existir e nao estar excluida.
   */
  async definirConclusao(
    usuarioId: number,
    parametrosBrutos: unknown,
    corpoBruto: unknown,
  ): Promise<ResultadoTarefa> {
    const { id } = this.validadorTarefa.parametros(parametrosBrutos);
    const { concluida, dataOriginal } =
      this.validadorTarefa.conclusao(corpoBruto);
    const agora = this.relogio.agora();
    const concluidaEm = concluida ? agora : null;

    const tarefa = await this.repositorioTarefa.emTransacao(
      async (repositorio) => {
        const atual = this.exigirTarefa(
          await repositorio.buscarParaAlterar(usuarioId, id),
        );

        if (!this.ehSerie(atual)) {
          this.recusarCampos({ dataOriginal }, "tarefa avulsa");
          return this.exigirTarefa(
            await repositorio.definirConclusao(usuarioId, id, concluidaEm, agora),
          );
        }

        if (dataOriginal === undefined) {
          throw this.entradaInvalida(...this.faltando({ dataOriginal }));
        }
        await this.exigirOcorrencia(repositorio, usuarioId, atual, dataOriginal);
        await repositorio.definirConclusaoDaOcorrencia(
          usuarioId,
          id,
          dataOriginal,
          concluidaEm,
        );
        return atual;
      },
    );

    return new ResultadoTarefa(tarefa);
  }

  /**
   * Avulsa: apaga. Repetida, com `escopo` e `dataOriginal` (design 3.1):
   * "esta" exclui so a ocorrencia; "seguintes" termina a serie na vespera e
   * apaga as linhas de `ocorrencia` dali em diante (na primeira ocorrencia,
   * apaga a serie); "todas" apaga a serie, com as ocorrencias em cascata.
   */
  async excluir(
    usuarioId: number,
    parametrosBrutos: unknown,
    consultaBruta: unknown = {},
  ): Promise<void> {
    const { id } = this.validadorTarefa.parametros(parametrosBrutos);
    const { escopo, dataOriginal } =
      this.validadorTarefa.exclusao(consultaBruta);
    const agora = this.relogio.agora();

    await this.repositorioTarefa.emTransacao(async (repositorio) => {
      const atual = this.exigirTarefa(
        await repositorio.buscarParaAlterar(usuarioId, id),
      );

      if (!this.ehSerie(atual)) {
        this.recusarCampos({ escopo, dataOriginal }, "tarefa avulsa");
        await repositorio.excluir(usuarioId, id);
        return;
      }

      if (escopo === undefined || dataOriginal === undefined) {
        throw this.entradaInvalida(
          ...this.faltando({ escopo, dataOriginal }),
        );
      }
      await this.exigirOcorrencia(repositorio, usuarioId, atual, dataOriginal);

      switch (escopo) {
        case "esta":
          await repositorio.excluirOcorrencia(usuarioId, id, dataOriginal);
          await this.apagarSeNadaVisivel(repositorio, usuarioId, atual);
          return;
        case "seguintes": {
          const truncada = truncarAntes(atual.repeticao, atual.data, dataOriginal);
          if (truncada === null) {
            await repositorio.excluir(usuarioId, id);
            return;
          }
          await repositorio.atualizar(
            usuarioId,
            id,
            { ...this.dadosDe(atual), repeticao: truncada },
            agora,
          );
          await repositorio.apagarExcecoesAPartirDe(usuarioId, id, dataOriginal);
          await this.apagarSeNadaVisivel(repositorio, usuarioId, {
            ...atual,
            repeticao: truncada,
          });
          return;
        }
        case "todas":
          await repositorio.excluir(usuarioId, id);
          return;
      }
    });
  }

  async listarOcorrencias(
    usuarioId: number,
    consultaBruta: unknown,
  ): Promise<Ocorrencia[]> {
    const { de, ate } = this.validadorTarefa.ocorrencias(consultaBruta);

    return this.ocorrenciasDoPeriodo(usuarioId, de, ate);
  }

  /**
   * As ocorrencias de `[de, ate]` ja expandidas, com as excecoes aplicadas e
   * em ordem, sem validar o periodo: o caminho unico de `GET /ocorrencias`,
   * para quem mais precisar dele (a produtividade, fase 06).
   */
  async ocorrenciasDoPeriodo(
    usuarioId: number,
    de: DataCivil,
    ate: DataCivil,
  ): Promise<Ocorrencia[]> {
    const dados = await this.repositorioTarefa.listarDoPeriodo(usuarioId, de, ate);

    return montarOcorrencias(dados, de, ate);
  }

  /**
   * O inicio normalizado (design 3). O `normalizarInicio` ignora o termino:
   * se a serie fica sem nenhuma ocorrencia (um `em` antes do inicio), 422.
   */
  private inicioDaSerie(repeticao: Repeticao, data: DataCivil): DataCivil {
    let inicio: DataCivil | undefined;
    try {
      inicio = normalizarInicio(repeticao, data);
    } catch (error) {
      // Sem ocorrencia representavel (perto de 9999-12-31).
      if (!(error instanceof RangeError)) {
        throw error;
      }
    }
    if (inicio === undefined || !ocorrenciaExiste(repeticao, inicio, inicio)) {
      throw this.entradaInvalida(
        "repeticao: a repeticao termina antes da primeira ocorrencia",
      );
    }

    return inicio;
  }

  private ehSerie(tarefa: Tarefa): tarefa is SerieComRepeticao {
    return tarefa.repeticao !== null;
  }

  /** 404 para a data que nao e ocorrencia da serie, ou que foi excluida. */
  private async exigirOcorrencia(
    repositorio: RepositorioTarefa,
    usuarioId: number,
    serie: SerieComRepeticao,
    dataOriginal: DataCivil,
  ): Promise<void> {
    const naoEncontrada = new NaoEncontradoException(
      MENSAGEM_OCORRENCIA_NAO_ENCONTRADA,
    );
    if (!ocorrenciaExiste(serie.repeticao, serie.data, dataOriginal)) {
      throw naoEncontrada;
    }
    const excecao = await repositorio.buscarExcecao(
      usuarioId,
      serie.id,
      dataOriginal,
    );
    if (excecao?.excluida) {
      throw naoEncontrada;
    }
  }

  /**
   * A serie que ficou sem nenhuma ocorrencia visivel (nao excluida) e apagada,
   * como em "todas", na mesma transacao: senao a linha ficaria para sempre, sem
   * nada na tela e sem uma `dataOriginal` valida para exclui-la.
   */
  private async apagarSeNadaVisivel(
    repositorio: RepositorioTarefa,
    usuarioId: number,
    serie: Pick<SerieComRepeticao, "id" | "data" | "repeticao">,
  ): Promise<void> {
    const excecoes = await repositorio.listarExcecoesDaSerie(usuarioId, serie.id);
    const excluidas = new Set(
      excecoes.filter((e) => e.excluida).map((e) => e.dataOriginal),
    );
    if (!temOcorrenciaVisivel(serie.repeticao, serie.data, excluidas)) {
      await repositorio.excluir(usuarioId, serie.id);
    }
  }

  private dadosDe(tarefa: Tarefa): DadosTarefa {
    return {
      titulo: tarefa.titulo,
      descricao: tarefa.descricao,
      data: tarefa.data,
      hora: tarefa.hora,
      peso: tarefa.peso,
      repeticao: tarefa.repeticao,
    };
  }

  /** 422 para cada campo enviado que nao se aplica (`campo: ... nao se aplica a ...`). */
  private recusarCampos(
    campos: Record<string, unknown>,
    alvo: string,
  ): void {
    const mensagens = Object.entries(campos)
      .filter(([, valor]) => valor !== undefined)
      .map(([campo]) => `${campo}: ${campo} nao se aplica a ${alvo}`);
    if (mensagens.length > 0) {
      throw this.entradaInvalida(...mensagens);
    }
  }

  /** Uma mensagem por campo que a repetida exige e nao veio. */
  private faltando(campos: { escopo?: unknown; dataOriginal?: unknown }): string[] {
    const mensagens: string[] = [];
    if ("escopo" in campos && campos.escopo === undefined) {
      mensagens.push("escopo: escopo e obrigatorio na tarefa repetida");
    }
    if (campos.dataOriginal === undefined) {
      mensagens.push("dataOriginal: dataOriginal e obrigatoria na tarefa repetida");
    }
    return mensagens;
  }

  private entradaInvalida(...mensagens: string[]): EntradaInvalidaException {
    return new EntradaInvalidaException(mensagens, STATUS_ENTRADA_INVALIDA);
  }

  private exigirTarefa(tarefa: Tarefa | null): Tarefa {
    if (!tarefa) {
      throw new NaoEncontradoException(MENSAGEM_NAO_ENCONTRADA);
    }

    return tarefa;
  }
}
