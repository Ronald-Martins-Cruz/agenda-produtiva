import { NaoEncontradoException } from "../../excecoes/NaoEncontradoException.js";
import { type Relogio } from "../relogio/Relogio.js";
import { type Ocorrencia } from "./Ocorrencia.js";
import { type RepositorioTarefa } from "./RepositorioTarefa.js";
import { type Tarefa } from "./Tarefa.js";
import { ResultadoTarefa, TarefaDto } from "./TarefaDto.js";
import { type ValidadorTarefa } from "./ValidadorTarefa.js";

const MENSAGEM_NAO_ENCONTRADA = "Tarefa nao encontrada";

/**
 * Tarefas avulsas. Toda operacao recebe o `usuarioId` da sessao, e a tarefa de
 * outro usuario responde 404, igual a uma que nao existe.
 */
export class GestorTarefa {
  constructor(
    private readonly repositorioTarefa: RepositorioTarefa,
    private readonly validadorTarefa: ValidadorTarefa,
    private readonly relogio: Relogio,
  ) {}

  async criar(usuarioId: number, corpoBruto: unknown): Promise<ResultadoTarefa> {
    const dados = this.validadorTarefa.criar(corpoBruto);

    const tarefa = await this.repositorioTarefa.criar(
      usuarioId,
      {
        titulo: dados.titulo,
        descricao: dados.descricao,
        data: dados.data,
        hora: dados.hora,
        peso: dados.peso,
      },
      this.relogio.agora(),
    );

    return new ResultadoTarefa(tarefa);
  }

  async buscarPorId(
    usuarioId: number,
    parametrosBrutos: unknown,
  ): Promise<TarefaDto> {
    const { id } = this.validadorTarefa.parametros(parametrosBrutos);

    return new TarefaDto(await this.exigirTarefa(usuarioId, id));
  }

  async editar(
    usuarioId: number,
    parametrosBrutos: unknown,
    corpoBruto: unknown,
  ): Promise<ResultadoTarefa> {
    const { id } = this.validadorTarefa.parametros(parametrosBrutos);
    const alteracoes = this.validadorTarefa.editar(corpoBruto);

    const atual = await this.exigirTarefa(usuarioId, id);
    const atualizada = await this.repositorioTarefa.atualizar(
      usuarioId,
      id,
      {
        titulo: alteracoes.titulo ?? atual.titulo,
        descricao: alteracoes.descricao ?? atual.descricao,
        data: alteracoes.data ?? atual.data,
        // `hora: null` e uma alteracao valida (dia inteiro); so `undefined`
        // significa "nao enviado".
        hora: alteracoes.hora === undefined ? atual.hora : alteracoes.hora,
        peso: alteracoes.peso ?? atual.peso,
      },
      this.relogio.agora(),
    );
    if (!atualizada) {
      throw new NaoEncontradoException(MENSAGEM_NAO_ENCONTRADA);
    }

    return new ResultadoTarefa(atualizada);
  }

  async definirConclusao(
    usuarioId: number,
    parametrosBrutos: unknown,
    corpoBruto: unknown,
  ): Promise<ResultadoTarefa> {
    const { id } = this.validadorTarefa.parametros(parametrosBrutos);
    const { concluida } = this.validadorTarefa.conclusao(corpoBruto);

    const agora = this.relogio.agora();
    const tarefa = await this.repositorioTarefa.definirConclusao(
      usuarioId,
      id,
      concluida ? agora : null,
      agora,
    );
    if (!tarefa) {
      throw new NaoEncontradoException(MENSAGEM_NAO_ENCONTRADA);
    }

    return new ResultadoTarefa(tarefa);
  }

  async excluir(usuarioId: number, parametrosBrutos: unknown): Promise<void> {
    const { id } = this.validadorTarefa.parametros(parametrosBrutos);

    const excluida = await this.repositorioTarefa.excluir(usuarioId, id);
    if (!excluida) {
      throw new NaoEncontradoException(MENSAGEM_NAO_ENCONTRADA);
    }
  }

  async listarOcorrencias(
    usuarioId: number,
    consultaBruta: unknown,
  ): Promise<Ocorrencia[]> {
    const { de, ate } = this.validadorTarefa.ocorrencias(consultaBruta);

    return this.repositorioTarefa.listarOcorrencias(usuarioId, de, ate);
  }

  private async exigirTarefa(usuarioId: number, id: number): Promise<Tarefa> {
    const tarefa = await this.repositorioTarefa.buscarPorId(usuarioId, id);
    if (!tarefa) {
      throw new NaoEncontradoException(MENSAGEM_NAO_ENCONTRADA);
    }

    return tarefa;
  }
}
