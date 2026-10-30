import { NaoEncontradoException } from "../../excecoes/NaoEncontradoException.js";
import { RegraNegocioException } from "../../excecoes/RegraNegocioException.js";
import { MENSAGEM_JA_AGENDADO } from "../backlog/AgendamentoItemBacklog.js";
import { type Relogio } from "../relogio/Relogio.js";
import { AlteracaoDesfeita } from "./AlteracaoDesfeita.js";
import { type RepositorioAlteracao } from "./RepositorioAlteracao.js";
import { type ValidadorAlteracao } from "./ValidadorAlteracao.js";

const MENSAGEM_NAO_ENCONTRADA = "Alteracao nao encontrada";
const MENSAGEM_JA_DESFEITA = "A alteracao ja foi desfeita";
const MENSAGEM_NAO_E_A_ULTIMA = "So a ultima alteracao pode ser desfeita";
const MENSAGEM_CATEGORIA_EXCLUIDA = "A categoria da tarefa foi excluida";
const MENSAGEM_CATEGORIA_DO_ITEM_EXCLUIDA =
  "A categoria do item do backlog foi excluida";
const MENSAGEM_ITEM_DA_TAREFA_EXCLUIDO = "O item do backlog da tarefa foi excluido";

/**
 * O "Desfazer" do aviso (design 5.9). Toda operacao que altera tarefas grava,
 * na propria transacao, a imagem anterior das linhas que tocou e as tarefas
 * que criou (`RegistradorAlteracao`). Desfazer devolve essa imagem, com os
 * mesmos ids, e apaga as criadas: um mecanismo so para todas as operacoes e
 * escopos.
 */
export class GestorAlteracao {
  constructor(
    private readonly repositorioAlteracao: RepositorioAlteracao,
    private readonly validadorAlteracao: ValidadorAlteracao,
    private readonly relogio: Relogio,
  ) {}

  /**
   * Desfaz a alteracao `id`, que precisa ser a ultima do usuario e ainda nao
   * desfeita (409 senao; 404 se nao existe, foi podada ou e de outro
   * usuario). Tambem 409 quando a imagem aponta para uma categoria excluida
   * depois (fase 22). Tudo numa transacao, e sem gravar alteracao nova: nao ha
   * "refazer", e a alteracao anterior continua sem poder ser desfeita.
   */
  async desfazer(
    usuarioId: number,
    parametrosBrutos: unknown,
  ): Promise<AlteracaoDesfeita> {
    const { id } = this.validadorAlteracao.parametros(parametrosBrutos);
    const agora = this.relogio.agora();

    await this.repositorioAlteracao.emTransacao(async (repositorio) => {
      const situacao = await repositorio.buscarParaDesfazer(usuarioId, id);
      if (!situacao) {
        throw new NaoEncontradoException(MENSAGEM_NAO_ENCONTRADA);
      }
      if (situacao.desfeita) {
        throw new RegraNegocioException(MENSAGEM_JA_DESFEITA);
      }
      if (!situacao.ultima) {
        throw new RegraNegocioException(MENSAGEM_NAO_E_A_ULTIMA);
      }

      // A imagem que aponta para uma categoria excluida depois (fase 22) nao
      // volta: a recusa desfaz a transacao inteira, como as outras.
      const resultado = await repositorio.restaurar(usuarioId, id);
      if (resultado === "categoriaExcluida") {
        throw new RegraNegocioException(MENSAGEM_CATEGORIA_EXCLUIDA);
      }
      if (resultado === "categoriaDoItemExcluida") {
        throw new RegraNegocioException(MENSAGEM_CATEGORIA_DO_ITEM_EXCLUIDA);
      }
      if (resultado === "itemDaTarefaExcluido") {
        throw new RegraNegocioException(MENSAGEM_ITEM_DA_TAREFA_EXCLUIDO);
      }
      if (resultado === "itemJaAgendado") {
        throw new RegraNegocioException(MENSAGEM_JA_AGENDADO);
      }
      await repositorio.marcarDesfeita(usuarioId, id, agora);
    });

    return new AlteracaoDesfeita(id, agora);
  }
}
