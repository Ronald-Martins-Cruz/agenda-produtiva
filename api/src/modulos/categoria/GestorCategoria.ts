import { EntradaInvalidaException } from "../../excecoes/EntradaInvalidaException.js";
import { NaoEncontradoException } from "../../excecoes/NaoEncontradoException.js";
import { RegraNegocioException } from "../../excecoes/RegraNegocioException.js";
import { type Relogio } from "../relogio/Relogio.js";
import { type Categoria, ordenarPorNome } from "./Categoria.js";
import { CategoriaDto, montarArvore } from "./CategoriaDto.js";
import { type RepositorioCategoria } from "./RepositorioCategoria.js";
import {
  type DadosEditarCategoria,
  MENSAGEM_CATEGORIA_NAO_VIRA_SUBCATEGORIA,
  MENSAGEM_SUBCATEGORIA_SEM_COR,
  STATUS_ENTRADA_INVALIDA,
  type ValidadorCategoria,
} from "./ValidadorCategoria.js";

const MENSAGEM_NAO_ENCONTRADA = "Categoria nao encontrada";
const MENSAGEM_COM_ITENS_BACKLOG =
  "Não é possível excluir uma categoria com itens no backlog.";
const MENSAGEM_COM_METAS = "Não é possível excluir uma categoria com metas.";

// As mensagens do 409 vao para a tela como vieram: pt-BR, com os nomes.
const entreAspas = (categoria: Categoria): string => `"${categoria.nome}"`;

function nomeRepetido(pai: Categoria | null, irma: Categoria): string {
  return pai
    ? `${entreAspas(pai)} já tem uma subcategoria chamada ${entreAspas(irma)}.`
    : `Já existe uma categoria chamada ${entreAspas(irma)}.`;
}

function paiArquivado(pai: Categoria): string {
  return `A categoria ${entreAspas(pai)} está arquivada.`;
}

function paiSubcategoria(pai: Categoria): string {
  return `${entreAspas(pai)} é uma subcategoria e não pode ter subcategorias.`;
}

/** "A", "A e B", "A, B e C". */
function emLista(itens: readonly string[]): string {
  const ultimo = itens.at(-1) ?? "";
  return itens.length > 1
    ? `${itens.slice(0, -1).join(", ")} e ${ultimo}`
    : ultimo;
}

function comTarefas(alvo: Categoria, comTarefa: readonly Categoria[]): string {
  return comTarefa.length === 1 && comTarefa[0]?.id === alvo.id
    ? `${entreAspas(alvo)} tem tarefas e não pode ser excluída.`
    : `${entreAspas(alvo)} não pode ser excluída: há tarefas em ${emLista(comTarefa.map(entreAspas))}.`;
}

/**
 * As categorias do usuario em dois niveis (escopo v2 1 e 6). Sem desfazer e
 * sem diario `alteracao` (decisao 22).
 */
export class GestorCategoria {
  constructor(
    private readonly repositorioCategoria: RepositorioCategoria,
    private readonly validadorCategoria: ValidadorCategoria,
    private readonly relogio: Relogio,
  ) {}

  /** A arvore do usuario, ativas e arquivadas, em ordem de pt-BR. */
  async listar(usuarioId: number): Promise<CategoriaDto[]> {
    return montarArvore(await this.repositorioCategoria.listar(usuarioId));
  }

  async criar(usuarioId: number, brutos: unknown): Promise<CategoriaDto> {
    const { nome, cor, paiId } = this.validadorCategoria.criar(brutos);
    const pai =
      paiId === null ? null : await this.buscarPaiAtivo(usuarioId, paiId);
    await this.exigirNomeLivre(usuarioId, pai, nome, null);

    const categoria = await this.repositorioCategoria.criar(
      usuarioId,
      { nome, cor, paiId },
      this.relogio.agora(),
    );

    return new CategoriaDto(categoria);
  }

  /**
   * Renomeia, troca a cor, move a subcategoria (`paiId`) e arquiva ou
   * desarquiva, em qualquer combinacao, numa transacao so.
   */
  async editar(
    usuarioId: number,
    parametrosBrutos: unknown,
    brutos: unknown,
  ): Promise<CategoriaDto> {
    const { id } = this.validadorCategoria.parametros(parametrosBrutos);
    const mudancas = this.validadorCategoria.editar(brutos);
    const atual = await this.buscar(usuarioId, id);
    this.exigirMudancasDoNivel(atual, mudancas);

    const nome = mudancas.nome ?? atual.nome;
    const cor = mudancas.cor ?? atual.cor;
    const paiId = mudancas.paiId ?? atual.paiId;
    const movendo = paiId !== atual.paiId;
    let pai: Categoria | null = null;
    if (paiId !== null) {
      pai = movendo
        ? await this.buscarPaiAtivo(usuarioId, paiId)
        : await this.buscar(usuarioId, paiId);
    }

    if (movendo || nome !== atual.nome) {
      await this.exigirNomeLivre(usuarioId, pai, nome, atual.id);
    }

    const arquivar = mudancas.arquivada === true && !atual.arquivada;
    const desarquivar = mudancas.arquivada === false && atual.arquivada;
    if (desarquivar && pai?.arquivada) {
      throw new RegraNegocioException(paiArquivado(pai));
    }

    const agora = this.relogio.agora();
    await this.repositorioCategoria.emTransacao(async (repositorio) => {
      if (movendo || nome !== atual.nome || cor !== atual.cor) {
        await repositorio.atualizar(usuarioId, id, { nome, cor, paiId }, agora);
      }

      // So a subcategoria se move: os itens dela no quadro vao para o fim da
      // lista da categoria nova (escopo v3.1 2).
      if (movendo && paiId !== null) {
        await repositorio.levarItensDoBacklogAoFim(usuarioId, id, paiId, agora);
      }

      if (arquivar) {
        await repositorio.arquivar(usuarioId, id, agora);
      }

      if (desarquivar) {
        await repositorio.desarquivar(usuarioId, id, agora);
      }
    });

    return this.montarCategoria(usuarioId, id);
  }

  /**
   * Exclui a categoria (e as subcategorias junto) ou a subcategoria, se
   * nenhuma delas tem tarefa (decisao 21), item no backlog (v3.1) nem meta
   * (v3.2). Vale tambem para a arquivada.
   */
  async excluir(usuarioId: number, parametrosBrutos: unknown): Promise<void> {
    const { id } = this.validadorCategoria.parametros(parametrosBrutos);
    const alvo = await this.buscar(usuarioId, id);
    const subcategorias = alvo.ehSubcategoria
      ? []
      : ordenarPorNome(
          await this.repositorioCategoria.listarSubcategorias(usuarioId, id),
        );
    const todas = [alvo, ...subcategorias];
    const idsComTarefa = new Set(
      await this.repositorioCategoria.idsComTarefa(
        todas.map((categoria) => categoria.id),
      ),
    );

    const comTarefa = todas.filter((categoria) => idsComTarefa.has(categoria.id));
    if (comTarefa.length > 0) {
      throw new RegraNegocioException(comTarefas(alvo, comTarefa));
    }

    const idsComBacklog = await this.repositorioCategoria.idsComItemBacklog(
      todas.map((categoria) => categoria.id),
    );
    if (idsComBacklog.length > 0) {
      throw new RegraNegocioException(MENSAGEM_COM_ITENS_BACKLOG);
    }

    // A meta encerrada tambem prende a categoria (escopo v3.2 3.5).
    const idsComMeta = await this.repositorioCategoria.idsComMeta(
      todas.map((categoria) => categoria.id),
    );
    if (idsComMeta.length > 0) {
      throw new RegraNegocioException(MENSAGEM_COM_METAS);
    }

    await this.repositorioCategoria.excluir(usuarioId, id);
  }

  private async buscar(usuarioId: number, id: number): Promise<Categoria> {
    const categoria = await this.repositorioCategoria.buscarPorId(usuarioId, id);
    if (!categoria) {
      throw new NaoEncontradoException(MENSAGEM_NAO_ENCONTRADA);
    }

    return categoria;
  }

  /** O pai de uma subcategoria nova ou movida: categoria do usuario, ativa. */
  private async buscarPaiAtivo(
    usuarioId: number,
    paiId: number,
  ): Promise<Categoria> {
    const pai = await this.buscar(usuarioId, paiId);
    if (pai.ehSubcategoria) {
      throw new RegraNegocioException(paiSubcategoria(pai));
    }

    if (pai.arquivada) {
      throw new RegraNegocioException(paiArquivado(pai));
    }

    return pai;
  }

  /** Nome unico entre irmas, sem diferenca de maiusculas, contando as arquivadas. */
  private async exigirNomeLivre(
    usuarioId: number,
    pai: Categoria | null,
    nome: string,
    proprioId: number | null,
  ): Promise<void> {
    const irma = await this.repositorioCategoria.buscarIrmaPorNome(
      usuarioId,
      pai?.id ?? null,
      nome,
    );
    if (irma && irma.id !== proprioId) {
      throw new RegraNegocioException(nomeRepetido(pai, irma));
    }
  }

  /** A subcategoria nao tem cor, e a categoria nao vira subcategoria: 422. */
  private exigirMudancasDoNivel(
    atual: Categoria,
    mudancas: DadosEditarCategoria,
  ): void {
    if (atual.ehSubcategoria && mudancas.cor !== undefined) {
      throw new EntradaInvalidaException(
        `cor: ${MENSAGEM_SUBCATEGORIA_SEM_COR}`,
        STATUS_ENTRADA_INVALIDA,
      );
    }

    if (!atual.ehSubcategoria && mudancas.paiId !== undefined) {
      throw new EntradaInvalidaException(
        `paiId: ${MENSAGEM_CATEGORIA_NAO_VIRA_SUBCATEGORIA}`,
        STATUS_ENTRADA_INVALIDA,
      );
    }
  }

  /** A categoria como o GET a mostra, com as subcategorias dentro. */
  private async montarCategoria(
    usuarioId: number,
    id: number,
  ): Promise<CategoriaDto> {
    const categoria = await this.buscar(usuarioId, id);
    const subcategorias = categoria.ehSubcategoria
      ? []
      : await this.repositorioCategoria.listarSubcategorias(usuarioId, id);

    return new CategoriaDto(categoria, subcategorias);
  }
}
