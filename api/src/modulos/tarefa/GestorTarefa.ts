import { EntradaInvalidaException } from "../../excecoes/EntradaInvalidaException.js";
import { NaoEncontradoException } from "../../excecoes/NaoEncontradoException.js";
import { RegraNegocioException } from "../../excecoes/RegraNegocioException.js";
import { comDiario } from "../alteracao/DiarioDaOperacao.js";
import { type AlvosAlteracao } from "../alteracao/RegistradorAlteracao.js";
import { type RepositorioCategoria } from "../categoria/RepositorioCategoria.js";
import {
  comparar,
  type DataCivil,
  diasEntre,
  somarDias,
} from "../data-civil/DataCivil.js";
import {
  deslocar,
  inicioAncorado,
  normalizarInicio,
  ocorrenciaExiste,
  restanteApos,
  truncarAntes,
} from "../repeticao/MotorRepeticao.js";
import { paraRrule } from "../repeticao/Rrule.js";
import { type Repeticao } from "../repeticao/ValidadorRepeticao.js";
import { type Relogio } from "../relogio/Relogio.js";
import { type ExcecaoOcorrencia } from "./ExcecaoOcorrencia.js";
import {
  atravessaMeiaNoite,
  duracaoDoHorario,
  type Horario,
  resolverHorario,
} from "./Horario.js";
import { migrarExcecoes } from "./MigracaoExcecoes.js";
import { montarOcorrencias } from "./MontagemOcorrencias.js";
import { temOcorrenciaVisivel } from "./OcorrenciaVisivel.js";
import { type Ocorrencia } from "./Ocorrencia.js";
import {
  type DadosTarefa,
  type EstadoOcorrencia,
  type RepositorioTarefa,
} from "./RepositorioTarefa.js";
import { type Tarefa } from "./Tarefa.js";
import { ResultadoExclusao, ResultadoTarefa, TarefaDto } from "./TarefaDto.js";
import {
  type DadosEditarTarefa,
  STATUS_ENTRADA_INVALIDA,
  type ValidadorTarefa,
} from "./ValidadorTarefa.js";

const MENSAGEM_NAO_ENCONTRADA = "Tarefa nao encontrada";
const MENSAGEM_OCORRENCIA_NAO_ENCONTRADA = "Ocorrencia nao encontrada";
const MENSAGEM_CATEGORIA_NAO_ENCONTRADA = "categoriaId: categoria nao encontrada";
const MENSAGEM_LIGADA_SEM_REPETICAO = "repeticao: a tarefa do backlog nao se repete";
const MENSAGEM_TEMPO_SO_CONCLUIDA = "minutos: o tempo realizado so existe na tarefa concluida";
const MENSAGEM_TEMPO_SO_COM_DURACAO = "minutos: o tempo realizado so existe na tarefa com duracao";

// O 409 vai para a tela como veio, em pt-BR, como os das categorias (fase 20).
const categoriaArquivada = (nome: string): string =>
  `A categoria "${nome}" está arquivada.`;

type SerieComRepeticao = Tarefa & { repeticao: Repeticao };

/** O que o PATCH muda nos campos (a `data` e a da ocorrencia). */
type Mudancas = Omit<DadosEditarTarefa, "escopo" | "dataOriginal" | "repeticao">;

/** Os campos de uma tarefa que nao sao data nem repeticao. */
type CamposTarefa = Pick<
  DadosTarefa,
  "titulo" | "descricao" | "hora" | "horaFim" | "duracaoMinutos" | "peso" | "categoriaId"
>;

/**
 * Como a conclusao, o "Nao fiz" (fase 33) ou o tempo realizado (fase 55) se
 * grava, na avulsa e na ocorrencia.
 */
type GravacaoDaMarca = {
  naAvulsa: (repositorio: RepositorioTarefa, avulsa: Tarefa) => Promise<Tarefa | null>;
  /** Com a serie e a linha da ocorrencia, se houver (o tempo realizado as confere). */
  naOcorrencia: (
    repositorio: RepositorioTarefa,
    dataOriginal: DataCivil,
    serie: Tarefa,
    excecao: ExcecaoOcorrencia | null,
  ) => Promise<void>;
};

/**
 * Sem duracao (nem hora, nem a da de dia inteiro), a tarefa nao tem tempo
 * realizado (fase 55): a edicao que a deixa assim o apaga.
 */
const semDuracao = (horario: Horario): boolean => duracaoDoHorario(horario) === null;

/** O horario de quem ainda nao existe: a criacao parte dele. */
const SEM_HORARIO: Horario = { hora: null, horaFim: null, duracaoMinutos: null };

/** Um pedido de "seguintes" ou "todas" sobre a ocorrencia `dataOriginal`. */
type PedidoNaSerie = {
  dataOriginal: DataCivil;
  /** Quantos dias a ocorrencia anda: a `data` pedida menos a `dataOriginal`. */
  dias: number;
  /** Os campos da serie com as mudancas pedidas. */
  campos: CamposTarefa;
  /** `undefined` = a mesma; `null` = tirar a repeticao. */
  repeticao: Repeticao | null | undefined;
};

/**
 * Tarefas avulsas e series (design 3). Toda operacao recebe o `usuarioId` da
 * sessao, e a tarefa de outro usuario responde 404, igual a uma que nao
 * existe. Toda operacao que escreve roda numa transacao so e grava nela o
 * diario do desfazer (`comDiario`), devolvendo o `alteracaoId`.
 */
export class GestorTarefa {
  constructor(
    private readonly repositorioTarefa: RepositorioTarefa,
    private readonly repositorioCategoria: RepositorioCategoria,
    private readonly validadorTarefa: ValidadorTarefa,
    private readonly relogio: Relogio,
  ) {}

  async criar(usuarioId: number, corpoBruto: unknown): Promise<ResultadoTarefa> {
    const dados = this.validadorTarefa.criar(corpoBruto);
    // Design 2: sem `horaFim`, o termino e a hora mais o padrao; a duracao
    // so vale sem hora (fase 53).
    const { hora, horaFim, duracaoMinutos } = resolverHorario(SEM_HORARIO, SEM_HORARIO, dados);
    // Design 3: a data da serie e a primeira ocorrencia, ajustada a regra.
    const data = dados.repeticao
      ? this.inicioDaSerie(dados.repeticao, dados.data)
      : dados.data;
    // Nenhuma categoria e a da tarefa ainda: a arquivada e recusada.
    await this.exigirCategoria(usuarioId, dados.categoriaId, []);
    const agora = this.relogio.agora();

    const { resultado, alteracaoId } = await this.repositorioTarefa.emTransacao(
      (repositorio) =>
        // Criar nao toca linha que existia: desfazer apaga a tarefa criada.
        this.comDiario(
          repositorio,
          usuarioId,
          {},
          agora,
          () =>
            repositorio.criar(
              usuarioId,
              {
                titulo: dados.titulo,
                descricao: dados.descricao,
                data,
                hora,
                horaFim,
                duracaoMinutos,
                peso: dados.peso,
                categoriaId: dados.categoriaId,
                repeticao: dados.repeticao,
              },
              agora,
            ),
          (criada) => [criada.id],
        ),
    );

    return new ResultadoTarefa(resultado, alteracaoId);
  }

  async buscarPorId(
    usuarioId: number,
    parametrosBrutos: unknown,
  ): Promise<TarefaDto> {
    const { id } = this.validadorTarefa.parametros(parametrosBrutos);

    const tarefa = await this.repositorioTarefa.buscarPorId(usuarioId, id);
    return new TarefaDto(this.exigirTarefa(tarefa));
  }

  /**
   * Edita ou move (design 3.1). Avulsa: muda os campos; com `repeticao`, vira
   * serie. Repetida, com `escopo` e `dataOriginal`: "esta" edita so a
   * ocorrencia; "seguintes" termina a serie na vespera e cria uma nova a
   * partir da ocorrencia; "todas" muda a serie. Mover e mudar a `data` (a da
   * ocorrencia): em "seguintes" e "todas", a serie anda os mesmos dias.
   * Responde com a tarefa onde a ocorrencia ficou: a serie, a serie nova ou a
   * avulsa.
   */
  async editar(
    usuarioId: number,
    parametrosBrutos: unknown,
    corpoBruto: unknown,
  ): Promise<ResultadoTarefa> {
    const { id } = this.validadorTarefa.parametros(parametrosBrutos);
    const { escopo, dataOriginal, repeticao, ...mudancas } =
      this.validadorTarefa.editar(corpoBruto);
    const agora = this.relogio.agora();

    const { resultado, alteracaoId } = await this.repositorioTarefa.emTransacao(
      async (repositorio) => {
        const atual = this.exigirTarefa(
          await repositorio.buscarParaAlterar(usuarioId, id),
        );

        if (!this.ehSerie(atual)) {
          this.recusarCampos({ escopo, dataOriginal }, "tarefa avulsa");
          // A tarefa ligada ao backlog nao se repete (escopo v3.1 4).
          if (repeticao && atual.origemBacklog !== null) {
            throw this.entradaInvalida(MENSAGEM_LIGADA_SEM_REPETICAO);
          }
          await this.exigirCategoria(usuarioId, mudancas.categoriaId, [atual.categoriaId]);
          return this.comDiario(repositorio, usuarioId, this.alvosDaAvulsa(atual), agora, () =>
            this.editarAvulsa(
              repositorio,
              usuarioId,
              atual,
              mudancas,
              repeticao ?? null,
              agora,
            ),
          );
        }

        if (escopo === undefined || dataOriginal === undefined) {
          throw this.entradaInvalida(
            ...this.faltando({ escopo, dataOriginal }),
          );
        }
        const dias = diasEntre(dataOriginal, mudancas.data ?? dataOriginal);
        const repeticaoNova = this.repeticaoPedida(atual, repeticao, {
          escopo,
          dias,
        });
        if (escopo === "esta" && repeticaoNova !== undefined) {
          // Design 3.1: mudar a repeticao nao oferece "esta".
          throw this.entradaInvalida(
            "repeticao: a repeticao nao muda com o escopo esta",
          );
        }
        const excecao = await this.exigirOcorrencia(
          repositorio,
          usuarioId,
          atual,
          dataOriginal,
        );
        // A categoria arquivada vale se ja e a da ocorrencia pedida (a da
        // edicao "esta", se houver) ou a da serie.
        await this.exigirCategoria(usuarioId, mudancas.categoriaId, [
          excecao?.edicao ? excecao.edicao.categoriaId : atual.categoriaId,
          atual.categoriaId,
        ]);

        if (escopo === "esta") {
          // So a linha da ocorrencia muda; a serie fica como esta.
          return this.comDiario(
            repositorio,
            usuarioId,
            { ocorrencias: [{ tarefaId: id, dataOriginal }] },
            agora,
            async () => {
              await this.editarEsta(repositorio, usuarioId, atual, {
                dataOriginal,
                excecao,
                mudancas,
              });
              return atual;
            },
          );
        }

        const pedido: PedidoNaSerie = {
          dataOriginal,
          dias,
          // Os campos que nao vieram sao os da serie; a hora nova sem termino
          // mantem a duracao da ocorrencia pedida (a que foi arrastada).
          campos: this.comMudancas(atual, mudancas, excecao?.edicao ?? atual),
          repeticao: repeticaoNova,
        };
        return this.comDiario(
          repositorio,
          usuarioId,
          { tarefas: [id] },
          agora,
          () =>
            escopo === "seguintes"
              ? this.editarSeguintes(repositorio, usuarioId, atual, pedido, agora)
              : this.editarTodas(repositorio, usuarioId, atual, pedido, agora),
          // O "seguintes" que divide a serie cria a tarefa da resposta.
          (tarefa) => (tarefa.id === id ? [] : [tarefa.id]),
        );
      },
    );

    return new ResultadoTarefa(resultado, alteracaoId);
  }

  /**
   * Avulsa: conclui ou desmarca a tarefa. Repetida: conclui ou desmarca so a
   * ocorrencia da `dataOriginal`, que precisa existir e nao estar excluida.
   * Concluir tira o "Nao fiz"; desmarcar nao mexe nele.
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

    return this.marcar(usuarioId, id, dataOriginal, agora, {
      naAvulsa: (repositorio) =>
        repositorio.definirConclusao(usuarioId, id, concluidaEm, agora),
      naOcorrencia: (repositorio, data) =>
        repositorio.definirConclusaoDaOcorrencia(usuarioId, id, data, concluidaEm),
    });
  }

  /**
   * O "Nao fiz" (fase 33), como a conclusao: na avulsa, a tarefa; na
   * repetida, so a ocorrencia da `dataOriginal`. Marcar tira a conclusao;
   * desmarcar devolve a tarefa a pendente.
   */
  async definirNaoFeita(
    usuarioId: number,
    parametrosBrutos: unknown,
    corpoBruto: unknown,
  ): Promise<ResultadoTarefa> {
    const { id } = this.validadorTarefa.parametros(parametrosBrutos);
    const { naoFeita, dataOriginal } = this.validadorTarefa.naoFeita(corpoBruto);
    const agora = this.relogio.agora();
    const naoFeitaEm = naoFeita ? agora : null;

    return this.marcar(usuarioId, id, dataOriginal, agora, {
      naAvulsa: (repositorio) =>
        repositorio.definirNaoFeita(usuarioId, id, naoFeitaEm, agora),
      naOcorrencia: (repositorio, data) =>
        repositorio.definirNaoFeitaDaOcorrencia(usuarioId, id, data, naoFeitaEm),
    });
  }

  /**
   * O tempo realizado (fase 55), como o "Nao fiz": na avulsa, a tarefa; na
   * repetida, so a ocorrencia da `dataOriginal`, sem escopo. So na concluida
   * com duracao (422 senao); `null` volta ao planejado.
   */
  async definirTempoRealizado(
    usuarioId: number,
    parametrosBrutos: unknown,
    corpoBruto: unknown,
  ): Promise<ResultadoTarefa> {
    const { id } = this.validadorTarefa.parametros(parametrosBrutos);
    const { minutos, dataOriginal } = this.validadorTarefa.tempoRealizado(corpoBruto);
    const agora = this.relogio.agora();

    return this.marcar(usuarioId, id, dataOriginal, agora, {
      naAvulsa: (repositorio, avulsa) => {
        this.exigirConcluidaComDuracao(avulsa.concluidaEm, avulsa);
        return repositorio.definirTempoRealizado(usuarioId, id, minutos, agora);
      },
      naOcorrencia: (repositorio, data, serie, excecao) => {
        this.exigirConcluidaComDuracao(excecao?.concluidaEm ?? null, excecao?.edicao ?? serie);
        return repositorio.definirTempoRealizadoDaOcorrencia(usuarioId, id, data, minutos);
      },
    });
  }

  /**
   * A conclusao e o "Nao fiz": na avulsa, `naAvulsa` grava a tarefa; na
   * repetida, `naOcorrencia` grava so a linha da ocorrencia da `dataOriginal`,
   * que precisa existir e nao estar excluida. Uma alteracao so no diario.
   */
  private async marcar(
    usuarioId: number,
    id: number,
    dataOriginal: DataCivil | undefined,
    agora: Date,
    gravar: GravacaoDaMarca,
  ): Promise<ResultadoTarefa> {
    const { resultado, alteracaoId } = await this.repositorioTarefa.emTransacao(
      async (repositorio) => {
        const atual = this.exigirTarefa(
          await repositorio.buscarParaAlterar(usuarioId, id),
        );

        if (!this.ehSerie(atual)) {
          this.recusarCampos({ dataOriginal }, "tarefa avulsa");
          return this.comDiario(repositorio, usuarioId, this.alvosDaAvulsa(atual), agora, async () => {
            const marcada = this.exigirTarefa(await gravar.naAvulsa(repositorio, atual));
            await this.sincronizarItem(repositorio, usuarioId, atual, agora);
            return marcada;
          });
        }

        if (dataOriginal === undefined) {
          throw this.entradaInvalida(...this.faltando({ dataOriginal }));
        }
        const excecao = await this.exigirOcorrencia(repositorio, usuarioId, atual, dataOriginal);
        // So a linha da ocorrencia muda; a serie fica como esta.
        return this.comDiario(
          repositorio,
          usuarioId,
          { ocorrencias: [{ tarefaId: id, dataOriginal }] },
          agora,
          async () => {
            await gravar.naOcorrencia(repositorio, dataOriginal, atual, excecao);
            return atual;
          },
        );
      },
    );

    return new ResultadoTarefa(resultado, alteracaoId);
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
  ): Promise<ResultadoExclusao> {
    const { id } = this.validadorTarefa.parametros(parametrosBrutos);
    const { escopo, dataOriginal } =
      this.validadorTarefa.exclusao(consultaBruta);
    const agora = this.relogio.agora();

    const { alteracaoId } = await this.repositorioTarefa.emTransacao(
      async (repositorio) => {
        const atual = this.exigirTarefa(
          await repositorio.buscarParaAlterar(usuarioId, id),
        );

        if (!this.ehSerie(atual)) {
          this.recusarCampos({ escopo, dataOriginal }, "tarefa avulsa");
          return this.comDiario(repositorio, usuarioId, this.alvosDaAvulsa(atual), agora, async () => {
            await repositorio.excluir(usuarioId, id);
            await this.sincronizarItem(repositorio, usuarioId, atual, agora);
          });
        }

        if (escopo === undefined || dataOriginal === undefined) {
          throw this.entradaInvalida(
            ...this.faltando({ escopo, dataOriginal }),
          );
        }
        await this.exigirOcorrencia(repositorio, usuarioId, atual, dataOriginal);

        // A serie inteira: "esta" e "seguintes" tambem a apagam quando nao
        // sobra ocorrencia visivel.
        return this.comDiario(repositorio, usuarioId, { tarefas: [id] }, agora, () =>
          this.excluirNaSerie(repositorio, usuarioId, atual, escopo, dataOriginal, agora),
        );
      },
    );

    return new ResultadoExclusao(alteracaoId);
  }

  /** As escritas da exclusao numa serie, depois das checagens. */
  private async excluirNaSerie(
    repositorio: RepositorioTarefa,
    usuarioId: number,
    atual: SerieComRepeticao,
    escopo: "esta" | "seguintes" | "todas",
    dataOriginal: DataCivil,
    agora: Date,
  ): Promise<void> {
    const id = atual.id;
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
  }

  /**
   * O diario do desfazer (fase 07), na transacao da operacao: captura a
   * imagem anterior de `alvos`, aplica a operacao e grava a alteracao, com
   * as tarefas que ela criou. Se a operacao lancar (uma recusa no meio), a
   * transacao inteira volta e nada fica no diario. Toda operacao que altera
   * passa por aqui; quem acrescentar uma operacao diz o que ela toca:
   * `tarefas` (a linha e todas as ocorrencias dela) quando pode reescrever
   * ou apagar a tarefa, e `ocorrencias` quando so mexe em linhas de
   * `ocorrencia` pela chave.
   */
  private async comDiario<T>(
    repositorio: RepositorioTarefa,
    usuarioId: number,
    alvos: AlvosAlteracao,
    agora: Date,
    aplicar: () => Promise<T>,
    criadas: (resultado: T) => number[] = () => [],
  ): Promise<{ resultado: T; alteracaoId: number }> {
    return comDiario(repositorio.registrador(), usuarioId, alvos, agora, aplicar, criadas);
  }

  /**
   * O que a operacao numa avulsa toca: a tarefa e, na ligada ao backlog (fase
   * 47), o item dela, para o desfazer devolver o par (a tarefa e a situacao
   * do item).
   */
  private alvosDaAvulsa(avulsa: Tarefa): AlvosAlteracao {
    return avulsa.origemBacklog === null
      ? { tarefas: [avulsa.id] }
      : { tarefas: [avulsa.id], itensBacklog: [avulsa.origemBacklog.id] };
  }

  /**
   * A situacao do item segue as tarefas ligadas a ele (fase 47), na mesma
   * transacao: concluir conclui o item, e desmarcar, o "Nao fiz" sobre a
   * concluida e excluir a concluida o devolvem ao quadro.
   */
  private async sincronizarItem(
    repositorio: RepositorioTarefa,
    usuarioId: number,
    avulsa: Tarefa,
    agora: Date,
  ): Promise<void> {
    if (avulsa.origemBacklog !== null) {
      await repositorio
        .itensBacklog()
        .sincronizarSituacao(usuarioId, avulsa.origemBacklog.id, agora);
    }
  }

  /**
   * `GET /ocorrencias`: as ocorrencias de `[de, ate]` e, antes delas, as da
   * vespera de `de` que atravessam a meia-noite para dentro dele (fase 21),
   * com a data delas, para a grade desenhar a parte da manha. A tarefa
   * pertence ao dia do inicio: nenhuma soma conta a vespera no periodo.
   */
  async listarOcorrencias(
    usuarioId: number,
    consultaBruta: unknown,
  ): Promise<Ocorrencia[]> {
    const { de, ate } = this.validadorTarefa.ocorrencias(consultaBruta);
    const vespera = this.vesperaDe(de);
    if (vespera === null) {
      return this.ocorrenciasDoPeriodo(usuarioId, de, ate);
    }

    const ocorrencias = await this.ocorrenciasDoPeriodo(usuarioId, vespera, ate);
    return ocorrencias.filter((o) => o.data !== vespera || atravessaMeiaNoite(o));
  }

  /**
   * As ocorrencias de `[de, ate]` ja expandidas, com as excecoes aplicadas e
   * em ordem, sem validar o periodo e sem a vespera: o caminho de
   * `GET /ocorrencias`, para quem mais precisar dele.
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
   * Sem `repeticao`, edita os campos. Com ela, a avulsa vira a primeira
   * ocorrencia da serie, no inicio normalizado, e a conclusao (com o tempo
   * realizado, fase 55) ou o "Nao fiz" dela passa a ser o dessa ocorrencia
   * (design 3.1). Sem duracao, nao fica tempo realizado.
   */
  private async editarAvulsa(
    repositorio: RepositorioTarefa,
    usuarioId: number,
    avulsa: Tarefa,
    mudancas: Mudancas,
    repeticao: Repeticao | null,
    agora: Date,
  ): Promise<Tarefa> {
    const campos = this.comMudancas(avulsa, mudancas);
    const data = mudancas.data ?? avulsa.data;
    if (repeticao === null) {
      const editada = this.exigirTarefa(
        await repositorio.atualizar(
          usuarioId,
          avulsa.id,
          { ...campos, data, repeticao: null },
          agora,
        ),
      );
      if (editada.minutosRealizados === null || !semDuracao(editada)) {
        return editada;
      }
      return this.exigirTarefa(
        await repositorio.definirTempoRealizado(usuarioId, avulsa.id, null, agora),
      );
    }

    const inicio = this.inicioDaSerie(repeticao, data);
    // A serie nao guarda conclusao nem "Nao fiz" proprios: eles moram na
    // ocorrencia.
    await repositorio.definirConclusao(usuarioId, avulsa.id, null, agora);
    await repositorio.definirNaoFeita(usuarioId, avulsa.id, null, agora);
    const serie = await repositorio.atualizar(
      usuarioId,
      avulsa.id,
      { ...campos, data: inicio, repeticao },
      agora,
    );
    const { concluidaEm, naoFeitaEm } = avulsa;
    const minutosRealizados = semDuracao(campos) ? null : avulsa.minutosRealizados;
    await repositorio.substituirExcecoes(
      usuarioId,
      avulsa.id,
      concluidaEm === null && naoFeitaEm === null
        ? []
        : [{ dataOriginal: inicio, excluida: false, concluidaEm, naoFeitaEm, minutosRealizados }],
    );
    return this.exigirTarefa(serie);
  }

  /**
   * "Esta": a ocorrencia vira editada, com todos os campos. A que ja era
   * editada parte da propria edicao; as outras, dos campos da serie. A
   * conclusao dela fica, e o tempo realizado tambem, a menos que ela fique
   * sem duracao (fase 55).
   */
  private async editarEsta(
    repositorio: RepositorioTarefa,
    usuarioId: number,
    serie: SerieComRepeticao,
    {
      dataOriginal,
      excecao,
      mudancas,
    }: {
      dataOriginal: DataCivil;
      excecao: ExcecaoOcorrencia | null;
      mudancas: Mudancas;
    },
  ): Promise<void> {
    const base = excecao?.edicao ?? { ...this.camposDe(serie), data: dataOriginal };
    const campos = this.comMudancas(base, mudancas);
    await repositorio.gravarEdicaoDaOcorrencia(usuarioId, serie.id, dataOriginal, {
      ...campos,
      data: mudancas.data ?? base.data,
    });
    if ((excecao?.minutosRealizados ?? null) !== null && semDuracao(campos)) {
      await repositorio.definirTempoRealizadoDaOcorrencia(usuarioId, serie.id, dataOriginal, null);
    }
  }

  /**
   * "Esta e as seguintes": a serie original termina na vespera (e e apagada
   * se nao sobra nada visivel), e nasce uma serie nova na data da ocorrencia
   * mais o deslocamento, com a regra que faltava (`restanteApos`, deslocada)
   * ou a nova. As conclusoes, os "Nao fiz" e as exclusoes de dali em diante
   * andam junto, onde a data deslocada existe; as edicoes sao descartadas. Sem
   * repeticao, a ocorrencia vira avulsa, concluida ou "Nao fiz" se estava. Na
   * primeira ocorrencia, e o mesmo que "todas".
   */
  private async editarSeguintes(
    repositorio: RepositorioTarefa,
    usuarioId: number,
    serie: SerieComRepeticao,
    pedido: PedidoNaSerie,
    agora: Date,
  ): Promise<Tarefa> {
    const truncada = truncarAntes(serie.repeticao, serie.data, pedido.dataOriginal);
    if (truncada === null) {
      return this.editarTodas(repositorio, usuarioId, serie, pedido, agora);
    }

    const seguintes = (
      await repositorio.listarExcecoesDaSerie(usuarioId, serie.id)
    ).filter((e) => comparar(e.dataOriginal, pedido.dataOriginal) >= 0);
    const data = this.dentroDasDatas(() =>
      somarDias(pedido.dataOriginal, pedido.dias),
    );
    // Tudo o que pode recusar o pedido (422) vem antes da primeira escrita.
    const repeticaoPedida = pedido.repeticao;
    const nova =
      repeticaoPedida === null
        ? null
        : this.serieNova(pedido, seguintes, () =>
            repeticaoPedida === undefined
              ? this.deslocarSerie(
                  this.restante(serie, pedido.dataOriginal),
                  pedido.dataOriginal,
                  pedido.dias,
                )
              : {
                  repeticao: repeticaoPedida,
                  inicio: this.inicioDaSerie(repeticaoPedida, data),
                },
          );

    await repositorio.atualizar(
      usuarioId,
      serie.id,
      { ...this.dadosDe(serie), repeticao: truncada },
      agora,
    );
    await repositorio.apagarExcecoesAPartirDe(usuarioId, serie.id, pedido.dataOriginal);
    await this.apagarSeNadaVisivel(repositorio, usuarioId, {
      ...serie,
      repeticao: truncada,
    });

    if (nova === null) {
      const avulsa = await repositorio.criar(
        usuarioId,
        { ...pedido.campos, data, repeticao: null },
        agora,
      );
      const daOcorrencia = seguintes.find(
        (e) => e.dataOriginal === pedido.dataOriginal,
      );
      return this.herdarMarca(repositorio, usuarioId, avulsa, daOcorrencia, agora);
    }

    const criada = await repositorio.criar(
      usuarioId,
      { ...pedido.campos, data: nova.inicio, repeticao: nova.repeticao },
      agora,
    );
    await repositorio.substituirExcecoes(usuarioId, criada.id, nova.estados);
    return criada;
  }

  /**
   * "Todas": muda a serie, com a regra ancorada na ocorrencia, na data nova
   * dela (`serieAncorada`). As edicoes sao descartadas; as conclusoes, os "Nao
   * fiz" e as exclusoes andam *d* e ficam so onde a data continua existindo.
   * Sem repeticao, a serie vira avulsa na data de inicio dela andada *d*, com a
   * conclusao ou o "Nao fiz" da primeira ocorrencia.
   */
  private async editarTodas(
    repositorio: RepositorioTarefa,
    usuarioId: number,
    serie: SerieComRepeticao,
    pedido: PedidoNaSerie,
    agora: Date,
  ): Promise<Tarefa> {
    const excecoes = await repositorio.listarExcecoesDaSerie(usuarioId, serie.id);
    const inicio = this.dentroDasDatas(() => somarDias(serie.data, pedido.dias));

    if (pedido.repeticao === null) {
      const primeira = excecoes.find(
        (e) => e.dataOriginal === serie.data && !e.excluida,
      );
      await repositorio.substituirExcecoes(usuarioId, serie.id, []);
      const avulsa = this.exigirTarefa(
        await repositorio.atualizar(
          usuarioId,
          serie.id,
          { ...pedido.campos, data: inicio, repeticao: null },
          agora,
        ),
      );
      return this.herdarMarca(repositorio, usuarioId, avulsa, primeira, agora);
    }

    const repeticaoPedida = pedido.repeticao;
    const nova = this.serieNova(pedido, excecoes, () =>
      this.serieAncorada(serie, pedido, repeticaoPedida, inicio),
    );
    await repositorio.substituirExcecoes(usuarioId, serie.id, nova.estados);
    return this.exigirTarefa(
      await repositorio.atualizar(
        usuarioId,
        serie.id,
        { ...pedido.campos, data: nova.inicio, repeticao: nova.repeticao },
        agora,
      ),
    );
  }

  /**
   * A regra *R'* e o inicio *S'* de "todas" (design 3.1, fase 18), ancorados
   * na ocorrencia: a ancora e a data nova dela, `dataOriginal` + *d*. A
   * repeticao pedida vale como veio; sem ela, *R'* e a regra da serie andando
   * a partir da ocorrencia (`deslocar(R, dataOriginal, d)`, como em
   * "seguintes"). *S'* e a primeira data de *R'* que passa pela ancora (ou
   * pela primeira data seguinte que casa) e nao fica antes de `limite`, o
   * inicio antigo andado *d*. Sem regra nova e com *d* = 0, a serie fica
   * como esta.
   */
  private serieAncorada(
    serie: SerieComRepeticao,
    pedido: PedidoNaSerie,
    repeticao: Repeticao | undefined,
    limite: DataCivil,
  ): { repeticao: Repeticao; inicio: DataCivil } {
    if (repeticao === undefined && pedido.dias === 0) {
      return { repeticao: serie.repeticao, inicio: serie.data };
    }

    const ancora = this.dentroDasDatas(() =>
      somarDias(pedido.dataOriginal, pedido.dias),
    );
    const regra =
      repeticao ??
      this.deslocarSerie(serie.repeticao, pedido.dataOriginal, pedido.dias)
        .repeticao;
    let ancorada: { repeticao: Repeticao; inicio: DataCivil } | undefined;
    try {
      ancorada = inicioAncorado(regra, ancora, limite);
    } catch (error) {
      // Sem ocorrencia representavel a partir da ancora (perto de 9999-12-31).
      if (!(error instanceof RangeError)) {
        throw error;
      }
    }
    // O termino vale a partir de *S'*: o COUNT conta dele, e o `em` pode vir
    // antes dele.
    if (
      ancorada === undefined ||
      !ocorrenciaExiste(ancorada.repeticao, ancorada.inicio, ancorada.inicio)
    ) {
      throw this.entradaInvalida(
        "repeticao: a repeticao termina antes da primeira ocorrencia",
      );
    }

    return { repeticao: ancorada.repeticao, inicio: ancorada.inicio };
  }

  /**
   * A regra e o inicio da serie que fica (de `calcular`) e as excecoes que
   * migram para ela. A serie que ficaria sem nenhuma ocorrencia visivel e
   * recusada (422): uma edicao nao some com a serie.
   */
  private serieNova(
    pedido: PedidoNaSerie,
    excecoes: readonly ExcecaoOcorrencia[],
    calcular: () => { repeticao: Repeticao; inicio: DataCivil },
  ): { repeticao: Repeticao; inicio: DataCivil; estados: EstadoOcorrencia[] } {
    const { repeticao, inicio } = calcular();
    const migradas = migrarExcecoes(excecoes, pedido.dias, repeticao, inicio);
    // As edicoes sao descartadas: sem duracao na serie, nenhuma ocorrencia
    // dela tem tempo realizado (fase 55).
    const estados = semDuracao(pedido.campos)
      ? migradas.map((estado) => ({ ...estado, minutosRealizados: null }))
      : migradas;
    const excluidas = new Set(
      estados.filter((e) => e.excluida).map((e) => e.dataOriginal),
    );
    if (!temOcorrenciaVisivel(repeticao, inicio, excluidas)) {
      throw this.entradaInvalida(
        "repeticao: a serie ficaria sem nenhuma ocorrencia visivel",
      );
    }

    return { repeticao, inicio, estados };
  }

  /**
   * A avulsa que vem de uma ocorrencia concluida nasce concluida, com o tempo
   * realizado dela se tem duracao (fase 55), e a que vem de uma "Nao fiz"
   * nasce "Nao fiz" (fase 33), no mesmo instante.
   */
  private async herdarMarca(
    repositorio: RepositorioTarefa,
    usuarioId: number,
    avulsa: Tarefa,
    origem: Pick<ExcecaoOcorrencia, "concluidaEm" | "naoFeitaEm" | "minutosRealizados"> | undefined,
    agora: Date,
  ): Promise<Tarefa> {
    if (origem?.concluidaEm) {
      const concluida = this.exigirTarefa(
        await repositorio.definirConclusao(usuarioId, avulsa.id, origem.concluidaEm, agora),
      );
      if (origem.minutosRealizados === null || semDuracao(concluida)) {
        return concluida;
      }
      return this.exigirTarefa(
        await repositorio.definirTempoRealizado(usuarioId, avulsa.id, origem.minutosRealizados, agora),
      );
    }
    if (origem?.naoFeitaEm) {
      return this.exigirTarefa(
        await repositorio.definirNaoFeita(usuarioId, avulsa.id, origem.naoFeitaEm, agora),
      );
    }

    return avulsa;
  }

  /**
   * A repeticao que o pedido muda: `undefined` quando ela nao veio, ou veio
   * igual a da serie (comparada pela RRULE canonica, a partir do inicio) sem
   * a data mudar. Com a data mudada (*d* != 0), a igual vale como veio em
   * "seguintes" e "todas", ancorada na data nova, e nao anda com ela (fase
   * 18). Em "esta", a igual nunca conta: a regra nao muda nesse escopo.
   */
  private repeticaoPedida(
    serie: SerieComRepeticao,
    repeticao: Repeticao | null | undefined,
    { escopo, dias }: { escopo: "esta" | "seguintes" | "todas"; dias: number },
  ): Repeticao | null | undefined {
    if (repeticao === undefined || repeticao === null) {
      return repeticao;
    }

    const mesma =
      paraRrule(repeticao, serie.data) === paraRrule(serie.repeticao, serie.data);
    if (!mesma) {
      return repeticao;
    }
    return escopo !== "esta" && dias !== 0 ? repeticao : undefined;
  }

  /** A regra das ocorrencias a partir de `dataOriginal`, uma ocorrencia da serie. */
  private restante(serie: SerieComRepeticao, dataOriginal: DataCivil): Repeticao {
    const restante = restanteApos(serie.repeticao, serie.data, dataOriginal);
    if (restante === null) {
      // Nao acontece: `exigirOcorrencia` ja conferiu a `dataOriginal`.
      throw new NaoEncontradoException(MENSAGEM_OCORRENCIA_NAO_ENCONTRADA);
    }

    return restante;
  }

  private deslocarSerie(
    repeticao: Repeticao,
    inicio: DataCivil,
    dias: number,
  ): { repeticao: Repeticao; inicio: DataCivil } {
    if (dias === 0) {
      return { repeticao, inicio };
    }

    return this.dentroDasDatas(() => deslocar(repeticao, inicio, dias));
  }

  /** 422 quando o deslocamento leva o inicio ou o termino alem de 0001..9999. */
  private dentroDasDatas<T>(calcular: () => T): T {
    try {
      return calcular();
    } catch (error) {
      if (error instanceof RangeError) {
        throw this.entradaInvalida("data: a serie sairia das datas suportadas");
      }
      throw error;
    }
  }

  /**
   * Os campos de `base` com as mudancas. A hora, o termino e a duracao da de
   * dia inteiro seguem `resolverHorario` (`hora: null` e uma alteracao valida,
   * o dia inteiro; so `undefined` significa "nao enviado"): a hora nova sem
   * termino, e o dia inteiro sem `duracaoMinutos`, mantem a duracao de
   * `duracaoDe` (fase 53). Responde 422 para um horario que nao vale.
   */
  private comMudancas(
    base: CamposTarefa,
    mudancas: Mudancas,
    duracaoDe: Horario = base,
  ): CamposTarefa {
    const { hora, horaFim, duracaoMinutos } = resolverHorario(base, duracaoDe, mudancas);
    return {
      titulo: mudancas.titulo ?? base.titulo,
      descricao: mudancas.descricao ?? base.descricao,
      hora,
      horaFim,
      duracaoMinutos,
      peso: mudancas.peso ?? base.peso,
      categoriaId: mudancas.categoriaId ?? base.categoriaId,
    };
  }

  private camposDe(tarefa: Tarefa): CamposTarefa {
    return {
      titulo: tarefa.titulo,
      descricao: tarefa.descricao,
      hora: tarefa.hora,
      horaFim: tarefa.horaFim,
      duracaoMinutos: tarefa.duracaoMinutos,
      peso: tarefa.peso,
      categoriaId: tarefa.categoriaId,
    };
  }

  /** A vespera de `data`, ou `null` em 0001-01-01 (nao ha dia antes). */
  private vesperaDe(data: DataCivil): DataCivil | null {
    try {
      return somarDias(data, -1);
    } catch (error) {
      if (error instanceof RangeError) {
        return null;
      }
      throw error;
    }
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

  /**
   * A categoria pedida (fase 22) existe e e do usuario (422 senao, como a de
   * outro usuario) e nao esta arquivada (409), a menos que ja seja uma das
   * `atuais`: a da tarefa ou a da ocorrencia. Sem categoria pedida (ausente no
   * PATCH), nao ha o que conferir.
   */
  private async exigirCategoria(
    usuarioId: number,
    categoriaId: number | undefined,
    atuais: readonly number[],
  ): Promise<void> {
    if (categoriaId === undefined) {
      return;
    }

    const categoria = await this.repositorioCategoria.buscarPorId(usuarioId, categoriaId);
    if (!categoria) {
      throw this.entradaInvalida(MENSAGEM_CATEGORIA_NAO_ENCONTRADA);
    }
    if (categoria.arquivada && !atuais.includes(categoria.id)) {
      throw new RegraNegocioException(categoriaArquivada(categoria.nome));
    }
  }

  /**
   * O tempo realizado (fase 55) so existe na concluida (`concluidaEm`) com
   * duracao: com hora, ou de dia inteiro com ela (422 senao).
   */
  private exigirConcluidaComDuracao(concluidaEm: Date | null, horario: Horario): void {
    if (concluidaEm === null) {
      throw this.entradaInvalida(MENSAGEM_TEMPO_SO_CONCLUIDA);
    }
    if (duracaoDoHorario(horario) === null) {
      throw this.entradaInvalida(MENSAGEM_TEMPO_SO_COM_DURACAO);
    }
  }

  private ehSerie(tarefa: Tarefa): tarefa is SerieComRepeticao {
    return tarefa.repeticao !== null;
  }

  /**
   * 404 para a data que nao e ocorrencia da serie, ou que foi excluida. Devolve
   * a linha de `ocorrencia` dela, se houver.
   */
  private async exigirOcorrencia(
    repositorio: RepositorioTarefa,
    usuarioId: number,
    serie: SerieComRepeticao,
    dataOriginal: DataCivil,
  ): Promise<ExcecaoOcorrencia | null> {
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

    return excecao;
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
      horaFim: tarefa.horaFim,
      duracaoMinutos: tarefa.duracaoMinutos,
      peso: tarefa.peso,
      categoriaId: tarefa.categoriaId,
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
