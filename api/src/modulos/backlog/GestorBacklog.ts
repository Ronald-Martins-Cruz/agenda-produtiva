import { NaoEncontradoException } from "../../excecoes/NaoEncontradoException.js";
import { RegraNegocioException } from "../../excecoes/RegraNegocioException.js";
import { comDiario } from "../alteracao/DiarioDaOperacao.js";
import { type AlvosAlteracao } from "../alteracao/RegistradorAlteracao.js";
import { type Categoria, ordenarPorNome } from "../categoria/Categoria.js";
import { type RepositorioCategoria } from "../categoria/RepositorioCategoria.js";
import { emPontos, pesoEmMilesimos } from "../produtividade/Produtividade.js";
import { type Relogio } from "../relogio/Relogio.js";
import { resolverHorario } from "../tarefa/Horario.js";
import { type DadosTarefa, type RepositorioTarefa } from "../tarefa/RepositorioTarefa.js";
import { type Tarefa } from "../tarefa/Tarefa.js";
import { ResultadoTarefa } from "../tarefa/TarefaDto.js";
import { type DadosAgendamento, type ValidadorTarefa } from "../tarefa/ValidadorTarefa.js";
import {
  type AgendamentoItemBacklog,
  MENSAGEM_JA_AGENDADO,
  pendenteDe,
} from "./AgendamentoItemBacklog.js";
import { type ItemBacklog } from "./ItemBacklog.js";
import {
  ColunaBacklogDto,
  DetalhesItemBacklogDto,
  ItemBacklogDto,
  ResultadoConclusaoItemBacklog,
  ResultadoExclusaoItemBacklog,
  type SubcategoriaItemBacklogDto,
} from "./ItemBacklogDto.js";
import {
  type ItemReordenacao,
  type RepositorioItemBacklog,
} from "./RepositorioItemBacklog.js";
import { type ValidadorBacklog } from "./ValidadorBacklog.js";

const MENSAGEM_ITEM_NAO_ENCONTRADO = "Item do backlog nao encontrado";
const MENSAGEM_CATEGORIA_NAO_ENCONTRADA = "Categoria nao encontrada";
const MENSAGEM_TAREFA_PENDENTE = "O item possui tarefa agendada pendente";
const MENSAGEM_SO_DO_QUADRO_DESCARTA = "So um item do quadro pode ser descartado";
const MENSAGEM_SO_DESCARTADO_RESTAURA = "So um item descartado pode ser restaurado";
const MENSAGEM_SO_DO_QUADRO_REORDENA = "So itens do quadro podem ser reordenados";
const MENSAGEM_SO_DO_QUADRO_AGENDA = "So um item do quadro pode ser agendado";
const MENSAGEM_SO_DO_QUADRO_CONCLUI = "So um item do quadro pode ser concluido";
const MENSAGEM_SEM_ATRASADA = "O item nao possui tarefa atrasada";

/** O horario de quem ainda nao existe: a tarefa nova parte dele. */
const SEM_HORARIO = { hora: null, horaFim: null, duracaoMinutos: null };

/** As tarefas ligadas, por item, na ordem do historico. */
function agruparPorItem(
  agendamentos: readonly AgendamentoItemBacklog[],
): Map<number, AgendamentoItemBacklog[]> {
  const porItem = new Map<number, AgendamentoItemBacklog[]>();
  for (const agendamento of agendamentos) {
    const doItem = porItem.get(agendamento.itemBacklogId) ?? [];
    doItem.push(agendamento);
    porItem.set(agendamento.itemBacklogId, doItem);
  }
  return porItem;
}

/** A categoria raiz: a propria, ou o pai da subcategoria. */
function raizDe(categoria: Categoria): number {
  return categoria.paiId ?? categoria.id;
}

function subcategoriaDe(
  categoria: Categoria | null,
): SubcategoriaItemBacklogDto | null {
  return categoria && categoria.paiId !== null
    ? { id: categoria.id, nome: categoria.nome }
    : null;
}

/** Mais recente primeiro; no empate, o id maior. */
function maisRecentePrimeiro(
  instante: (item: ItemBacklogDto) => string | null,
): (a: ItemBacklogDto, b: ItemBacklogDto) => number {
  const tempo = (item: ItemBacklogDto): number => {
    const valor = instante(item);
    return valor === null ? 0 : new Date(valor).getTime();
  };
  return (a, b) => (tempo(b) !== tempo(a) ? tempo(b) - tempo(a) : b.id - a.id);
}

/**
 * O backlog por categoria (escopo v3.1 1 a 5). Os itens nunca contam na
 * produtividade nem na Analise. Reordenar, descartar e restaurar nao tem
 * desfazer; excluir, agendar, "Concluir" e reagendar tem (diario
 * `alteracao`). As operacoes que mexem em tarefas (fase 47) rodam na
 * transacao do repositorio de tarefas, com os itens ligados a ela.
 */
export class GestorBacklog {
  constructor(
    private readonly repositorioItemBacklog: RepositorioItemBacklog,
    private readonly repositorioCategoria: RepositorioCategoria,
    private readonly repositorioTarefa: RepositorioTarefa,
    private readonly validadorBacklog: ValidadorBacklog,
    private readonly validadorTarefa: ValidadorTarefa,
    private readonly relogio: Relogio,
  ) {}

  /**
   * Uma coluna por categoria raiz ativa, na ordem da arvore (pt-BR), com os
   * itens do quadro na ordem manual. Os concluidos e os descartados so vem
   * quando pedidos; as contagens vem sempre.
   */
  async listar(
    usuarioId: number,
    consultaBruta: unknown,
  ): Promise<ColunaBacklogDto[]> {
    const consulta = this.validadorBacklog.listar(consultaBruta);
    const { hoje } = consulta;
    const incluirConcluidos = consulta.incluirConcluidos === true;
    const incluirDescartados = consulta.incluirDescartados === true;

    const todasCategorias = await this.repositorioCategoria.listar(usuarioId);
    const categoriasAtivasRaiz = ordenarPorNome(
      todasCategorias.filter((c) => c.paiId === null && !c.arquivada),
    );

    const mapaCategorias = new Map<number, Categoria>(
      todasCategorias.map((c) => [c.id, c]),
    );

    const todosItens = await this.repositorioItemBacklog.listarPorUsuario(usuarioId);
    const agendamentosPorItem = agruparPorItem(
      await this.repositorioItemBacklog.listarAgendamentos(usuarioId),
    );

    // Agrupa itens pela categoria raiz da coluna
    const itensAtivosPorRaiz = new Map<number, ItemBacklogDto[]>();
    const itensConcluidosPorRaiz = new Map<number, ItemBacklogDto[]>();
    const itensDescartadosPorRaiz = new Map<number, ItemBacklogDto[]>();

    for (const cat of categoriasAtivasRaiz) {
      itensAtivosPorRaiz.set(cat.id, []);
      itensConcluidosPorRaiz.set(cat.id, []);
      itensDescartadosPorRaiz.set(cat.id, []);
    }

    for (const item of todosItens) {
      const cat = mapaCategorias.get(item.categoriaId);
      if (!cat) {
        continue;
      }
      const raizId = raizDe(cat);
      if (!itensAtivosPorRaiz.has(raizId)) {
        continue; // raiz arquivada
      }

      const dto = new ItemBacklogDto(
        item,
        subcategoriaDe(cat),
        agendamentosPorItem.get(item.id),
        hoje,
      );

      if (item.situacao === "quadro") {
        itensAtivosPorRaiz.get(raizId)?.push(dto);
      } else if (item.situacao === "concluido") {
        itensConcluidosPorRaiz.get(raizId)?.push(dto);
      } else {
        itensDescartadosPorRaiz.get(raizId)?.push(dto);
      }
    }

    return categoriasAtivasRaiz.map((raiz) => {
      const ativos = itensAtivosPorRaiz.get(raiz.id) ?? [];
      const concluidos = (itensConcluidosPorRaiz.get(raiz.id) ?? []).sort(
        maisRecentePrimeiro((item) => item.concluidoEm),
      );
      const descartados = (itensDescartadosPorRaiz.get(raiz.id) ?? []).sort(
        maisRecentePrimeiro((item) => item.descartadoEm),
      );

      return new ColunaBacklogDto({
        id: raiz.id,
        nome: raiz.nome,
        cor: raiz.cor ?? "",
        totalItens: ativos.length,
        somaPesos: emPontos(ativos.reduce((acc, i) => acc + pesoEmMilesimos(i.peso), 0)),
        concluidosCount: concluidos.length,
        descartadosCount: descartados.length,
        itens: ativos,
        concluidos: incluirConcluidos ? concluidos : undefined,
        descartados: incluirDescartados ? descartados : undefined,
      });
    });
  }

  /** Cria no fim da lista da raiz, no quadro. */
  async criar(usuarioId: number, brutos: unknown): Promise<ItemBacklogDto> {
    const dados = this.validadorBacklog.criar(brutos);
    const categoria = await this.buscarCategoriaAtiva(usuarioId, dados.categoriaId);

    const ordem = await this.repositorioItemBacklog.obterProximaOrdem(
      usuarioId,
      raizDe(categoria),
    );

    const agora = this.relogio.agora();
    const item = await this.repositorioItemBacklog.criar(
      usuarioId,
      {
        titulo: dados.titulo,
        descricao: dados.descricao,
        peso: dados.peso,
        categoriaId: dados.categoriaId,
        ordem,
      },
      agora,
    );

    return new ItemBacklogDto(item, subcategoriaDe(categoria));
  }

  /**
   * Muda titulo, descricao, peso e categoria. A categoria nova precisa estar
   * ativa (a atual vale mesmo arquivada); trocar de raiz leva o item para o
   * fim da lista nova, e trocar so a subcategoria mantem a ordem.
   */
  async editar(
    usuarioId: number,
    parametrosBrutos: unknown,
    brutos: unknown,
  ): Promise<ItemBacklogDto> {
    const { id } = this.validadorBacklog.parametros(parametrosBrutos);
    const mudancas = this.validadorBacklog.editar(brutos);
    const item = await this.buscarItem(usuarioId, id);

    const atual = await this.repositorioCategoria.buscarPorId(
      usuarioId,
      item.categoriaId,
    );
    let categoria = atual;
    let ordem: number | undefined;
    if (
      mudancas.categoriaId !== undefined &&
      mudancas.categoriaId !== item.categoriaId
    ) {
      const nova = await this.buscarCategoriaAtiva(usuarioId, mudancas.categoriaId);
      if (!atual || raizDe(nova) !== raizDe(atual)) {
        ordem = await this.repositorioItemBacklog.obterProximaOrdem(
          usuarioId,
          raizDe(nova),
        );
      }
      categoria = nova;
    }

    const itemAtualizado = await this.repositorioItemBacklog.atualizar(
      usuarioId,
      id,
      { ...mudancas, ordem },
      this.relogio.agora(),
    );

    return new ItemBacklogDto(
      itemAtualizado,
      subcategoriaDe(categoria),
      await this.repositorioItemBacklog.listarAgendamentos(usuarioId, [id]),
    );
  }

  /**
   * Grava a ordem (e a lista) dos itens enviados, numa transacao. O
   * `categoriaId` de cada um e a lista de destino: se for a raiz da categoria
   * atual do item, o item fica onde esta (com a subcategoria); senao, passa a
   * ele. So itens do quadro; tudo e conferido antes da primeira escrita.
   */
  async reordenar(usuarioId: number, brutos: unknown): Promise<void> {
    const { itens } = this.validadorBacklog.reordenar(brutos);

    const destinos: ItemReordenacao[] = [];
    for (const pedido of itens) {
      const item = await this.buscarItem(usuarioId, pedido.id);
      if (item.situacao !== "quadro") {
        throw new RegraNegocioException(MENSAGEM_SO_DO_QUADRO_REORDENA);
      }

      destinos.push({
        id: item.id,
        categoriaId: await this.categoriaDeDestino(
          usuarioId,
          item,
          pedido.categoriaId,
        ),
        ordem: pedido.ordem,
      });
    }

    const agora = this.relogio.agora();
    await this.repositorioItemBacklog.emTransacao(async (repositorio) => {
      await repositorio.reordenar(usuarioId, destinos, agora);
    });
  }

  /** Do quadro para "Descartados", sem tarefa ligada pendente. */
  async descartar(
    usuarioId: number,
    parametrosBrutos: unknown,
  ): Promise<ItemBacklogDto> {
    const { id } = this.validadorBacklog.parametros(parametrosBrutos);
    const item = await this.buscarItem(usuarioId, id);
    if (item.situacao !== "quadro") {
      throw new RegraNegocioException(MENSAGEM_SO_DO_QUADRO_DESCARTA);
    }

    const temPendente = await this.repositorioItemBacklog.possuiTarefaPendente(id);
    if (temPendente) {
      throw new RegraNegocioException(MENSAGEM_TAREFA_PENDENTE);
    }

    const itemDescartado = await this.repositorioItemBacklog.descartar(
      usuarioId,
      id,
      this.relogio.agora(),
    );

    return this.montarDto(usuarioId, itemDescartado);
  }

  /**
   * De "Descartados" de volta ao fim da lista da raiz; com alguma tarefa
   * ligada concluida, o item vai para "Concluidos" (fase 47).
   */
  async restaurar(
    usuarioId: number,
    parametrosBrutos: unknown,
  ): Promise<ItemBacklogDto> {
    const { id } = this.validadorBacklog.parametros(parametrosBrutos);
    const item = await this.buscarItem(usuarioId, id);
    if (item.situacao !== "descartado") {
      throw new RegraNegocioException(MENSAGEM_SO_DESCARTADO_RESTAURA);
    }

    const categoria = await this.repositorioCategoria.buscarPorId(
      usuarioId,
      item.categoriaId,
    );
    const novaOrdem = await this.repositorioItemBacklog.obterProximaOrdem(
      usuarioId,
      categoria ? raizDe(categoria) : item.categoriaId,
    );

    // A situacao segue as tarefas ligadas (fase 47): a ligada concluida com
    // o item descartado o leva a Concluidos, com o instante do restaurar.
    const agora = this.relogio.agora();
    const itemRestaurado = await this.repositorioItemBacklog.emTransacao(
      async (repositorio) => {
        await repositorio.restaurar(usuarioId, id, novaOrdem, agora);
        await repositorio.sincronizarSituacao(usuarioId, id, agora);
        return this.buscarItemNo(repositorio, usuarioId, id);
      },
    );

    return new ItemBacklogDto(
      itemRestaurado,
      subcategoriaDe(categoria),
      await this.repositorioItemBacklog.listarAgendamentos(usuarioId, [id]),
    );
  }

  /**
   * Apaga o item, com o aviso de desfazer: o diario guarda a linha e as
   * tarefas ligadas a ele, que a exclusao desliga e o desfazer religa.
   */
  async excluir(
    usuarioId: number,
    parametrosBrutos: unknown,
  ): Promise<ResultadoExclusaoItemBacklog> {
    const { id } = this.validadorBacklog.parametros(parametrosBrutos);
    await this.buscarItem(usuarioId, id);

    const agora = this.relogio.agora();
    return this.repositorioItemBacklog.emTransacao(async (repositorio) => {
      const registrador = repositorio.registrador();
      const antes = await registrador.capturar(usuarioId, {
        itensBacklog: [id],
      });
      await repositorio.excluir(usuarioId, id);
      const alteracaoId = await registrador.registrar(
        usuarioId,
        antes,
        [],
        agora,
      );

      return new ResultadoExclusaoItemBacklog(alteracaoId);
    });
  }

  async buscarPorId(
    usuarioId: number,
    id: number,
  ): Promise<ItemBacklogDto | null> {
    const item = await this.repositorioItemBacklog.buscarPorId(usuarioId, id);
    return item ? this.montarDto(usuarioId, item) : null;
  }

  /**
   * `GET /backlog/itens/:id`: o item, a situacao do agendamento em `hoje` e o
   * historico de agendamentos, derivado das tarefas ligadas.
   */
  async detalhar(
    usuarioId: number,
    parametrosBrutos: unknown,
    consultaBruta: unknown,
  ): Promise<DetalhesItemBacklogDto> {
    const { id } = this.validadorBacklog.parametros(parametrosBrutos);
    const { hoje } = this.validadorBacklog.comHoje(consultaBruta);
    const item = await this.buscarItem(usuarioId, id);
    const categoria = await this.repositorioCategoria.buscarPorId(
      usuarioId,
      item.categoriaId,
    );

    return new DetalhesItemBacklogDto(
      item,
      subcategoriaDe(categoria),
      await this.repositorioItemBacklog.listarAgendamentos(usuarioId, [id]),
      hoje,
    );
  }

  /**
   * "Agendar" (escopo v3.1 4): cria a tarefa avulsa ligada ao item, com o
   * titulo, a descricao, o peso e a categoria dele, e o item continua no
   * quadro. So o item do quadro, e um agendamento pendente por vez.
   */
  async agendar(
    usuarioId: number,
    parametrosBrutos: unknown,
    corpoBruto: unknown,
  ): Promise<ResultadoTarefa> {
    const { id } = this.validadorBacklog.parametros(parametrosBrutos);
    const pedido = this.validadorTarefa.agendamento(corpoBruto);
    const agora = this.relogio.agora();

    const { resultado, alteracaoId } = await this.repositorioTarefa.emTransacao(
      async (repositorio) => {
        const itens = repositorio.itensBacklog();
        const item = await this.travarNoQuadro(
          itens,
          usuarioId,
          id,
          MENSAGEM_SO_DO_QUADRO_AGENDA,
        );
        if (pendenteDe(await itens.listarAgendamentos(usuarioId, [id]))) {
          throw new RegraNegocioException(MENSAGEM_JA_AGENDADO);
        }
        const dados = await this.tarefaDoAgendamento(usuarioId, item, pedido);

        // Desfazer apaga a tarefa criada; o item volta como estava.
        return this.comDiarioDoItem(
          repositorio,
          usuarioId,
          { itensBacklog: [id] },
          agora,
          () => repositorio.criar(usuarioId, dados, agora, id),
        );
      },
    );

    return new ResultadoTarefa(resultado, alteracaoId);
  }

  /**
   * "Concluir" nos detalhes (escopo v3.1 5): com a tarefa ligada pendente,
   * conclui essa tarefa, no dia dela; sem ela, cria a tarefa ligada ja
   * concluida em `hoje`, sem hora, com os campos do item. O item fica
   * concluido, e o desfazer devolve os dois.
   */
  async concluir(
    usuarioId: number,
    parametrosBrutos: unknown,
    consultaBruta: unknown,
  ): Promise<ResultadoConclusaoItemBacklog> {
    const { id } = this.validadorBacklog.parametros(parametrosBrutos);
    const { hoje } = this.validadorBacklog.comHoje(consultaBruta);
    const agora = this.relogio.agora();

    const { alteracaoId } = await this.repositorioTarefa.emTransacao(
      async (repositorio) => {
        const itens = repositorio.itensBacklog();
        const item = await this.travarNoQuadro(
          itens,
          usuarioId,
          id,
          MENSAGEM_SO_DO_QUADRO_CONCLUI,
        );
        const pendente = pendenteDe(await itens.listarAgendamentos(usuarioId, [id]));

        if (pendente) {
          await repositorio.buscarParaAlterar(usuarioId, pendente.tarefaId);
          return this.comDiarioDoItem(
            repositorio,
            usuarioId,
            { tarefas: [pendente.tarefaId], itensBacklog: [id] },
            agora,
            async () => {
              await repositorio.definirConclusao(usuarioId, pendente.tarefaId, agora, agora);
              await itens.sincronizarSituacao(usuarioId, id, agora);
              return undefined;
            },
          );
        }

        const dados = await this.tarefaDoAgendamento(usuarioId, item, {
          data: hoje,
          hora: null,
        });
        return this.comDiarioDoItem(
          repositorio,
          usuarioId,
          { itensBacklog: [id] },
          agora,
          async () => {
            const criada = await repositorio.criar(usuarioId, dados, agora, id);
            await repositorio.definirConclusao(usuarioId, criada.id, agora, agora);
            await itens.sincronizarSituacao(usuarioId, id, agora);
            return criada;
          },
        );
      },
    );

    return new ResultadoConclusaoItemBacklog(alteracaoId);
  }

  /**
   * "Nao fiz e agendar de novo" (escopo v3.1 4): marca "Nao fiz" na tarefa
   * ligada atrasada (pendente, com a data antes de `hoje`), que fica no dia
   * dela, e cria a nova ligada, como o agendar, numa alteracao so.
   */
  async reagendarAtrasada(
    usuarioId: number,
    parametrosBrutos: unknown,
    consultaBruta: unknown,
    corpoBruto: unknown,
  ): Promise<ResultadoTarefa> {
    const { id } = this.validadorBacklog.parametros(parametrosBrutos);
    const { hoje } = this.validadorBacklog.comHoje(consultaBruta);
    const pedido = this.validadorTarefa.agendamento(corpoBruto);
    const agora = this.relogio.agora();

    const { resultado, alteracaoId } = await this.repositorioTarefa.emTransacao(
      async (repositorio) => {
        const itens = repositorio.itensBacklog();
        const item = await this.travarNoQuadro(
          itens,
          usuarioId,
          id,
          MENSAGEM_SO_DO_QUADRO_AGENDA,
        );
        const pendente = pendenteDe(await itens.listarAgendamentos(usuarioId, [id]));
        if (!pendente?.atrasada(hoje)) {
          throw new RegraNegocioException(MENSAGEM_SEM_ATRASADA);
        }
        const dados = await this.tarefaDoAgendamento(usuarioId, item, pedido);
        await repositorio.buscarParaAlterar(usuarioId, pendente.tarefaId);

        return this.comDiarioDoItem(
          repositorio,
          usuarioId,
          { tarefas: [pendente.tarefaId], itensBacklog: [id] },
          agora,
          async () => {
            await repositorio.definirNaoFeita(usuarioId, pendente.tarefaId, agora, agora);
            return repositorio.criar(usuarioId, dados, agora, id);
          },
        );
      },
    );

    return new ResultadoTarefa(resultado, alteracaoId);
  }

  private async montarDto(
    usuarioId: number,
    item: ItemBacklog,
  ): Promise<ItemBacklogDto> {
    const categoria = await this.repositorioCategoria.buscarPorId(
      usuarioId,
      item.categoriaId,
    );
    return new ItemBacklogDto(
      item,
      subcategoriaDe(categoria),
      await this.repositorioItemBacklog.listarAgendamentos(usuarioId, [item.id]),
    );
  }

  /** O item do usuario, travado ate o fim da transacao, e no quadro (409 senao). */
  private async travarNoQuadro(
    itens: RepositorioItemBacklog,
    usuarioId: number,
    id: number,
    mensagemForaDoQuadro: string,
  ): Promise<ItemBacklog> {
    const item = await itens.buscarParaAlterar(usuarioId, id);
    if (!item) {
      throw new NaoEncontradoException(MENSAGEM_ITEM_NAO_ENCONTRADO);
    }
    if (item.situacao !== "quadro") {
      throw new RegraNegocioException(mensagemForaDoQuadro);
    }
    return item;
  }

  /**
   * A tarefa avulsa que o agendamento cria: o titulo e a descricao do item; o
   * peso e a categoria pedidos ou, sem eles, os do item; o horario pelas
   * regras da criacao (`resolverHorario`). A categoria precisa ser do usuario
   * e estar ativa, tambem quando vem do item.
   */
  private async tarefaDoAgendamento(
    usuarioId: number,
    item: ItemBacklog,
    pedido: Pick<DadosAgendamento, "data" | "hora"> &
      Partial<Pick<DadosAgendamento, "horaFim" | "duracaoMinutos" | "peso" | "categoriaId">>,
  ): Promise<DadosTarefa> {
    const { hora, horaFim, duracaoMinutos } = resolverHorario(SEM_HORARIO, SEM_HORARIO, pedido);
    const categoria = await this.buscarCategoriaAtiva(
      usuarioId,
      pedido.categoriaId ?? item.categoriaId,
    );

    return {
      titulo: item.titulo,
      descricao: item.descricao,
      data: pedido.data,
      hora,
      horaFim,
      duracaoMinutos,
      peso: pedido.peso ?? item.peso,
      categoriaId: categoria.id,
      repeticao: null,
    };
  }

  /**
   * O diario da operacao, na transacao de tarefas: a `Tarefa` que `aplicar`
   * devolve e a que a operacao criou (`criadas`).
   */
  private comDiarioDoItem<T extends Tarefa | undefined>(
    repositorio: RepositorioTarefa,
    usuarioId: number,
    alvos: AlvosAlteracao,
    agora: Date,
    aplicar: () => Promise<T>,
  ): Promise<{ resultado: T; alteracaoId: number }> {
    return comDiario(
      repositorio.registrador(),
      usuarioId,
      alvos,
      agora,
      aplicar,
      (criada) => (criada ? [criada.id] : []),
    );
  }

  /**
   * A categoria que o item tera ao ir para a lista `destinoId`: a atual, se
   * `destinoId` e ela ou a raiz dela (vale arquivada); senao, `destinoId`, que
   * precisa ser do usuario e estar ativa.
   */
  private async categoriaDeDestino(
    usuarioId: number,
    item: ItemBacklog,
    destinoId: number,
  ): Promise<number> {
    if (destinoId === item.categoriaId) {
      return item.categoriaId;
    }

    const atual = await this.repositorioCategoria.buscarPorId(
      usuarioId,
      item.categoriaId,
    );
    if (atual && raizDe(atual) === destinoId) {
      return item.categoriaId;
    }

    return (await this.buscarCategoriaAtiva(usuarioId, destinoId)).id;
  }

  private async buscarItem(usuarioId: number, id: number): Promise<ItemBacklog> {
    return this.buscarItemNo(this.repositorioItemBacklog, usuarioId, id);
  }

  private async buscarItemNo(
    repositorio: RepositorioItemBacklog,
    usuarioId: number,
    id: number,
  ): Promise<ItemBacklog> {
    const item = await repositorio.buscarPorId(usuarioId, id);
    if (!item) {
      throw new NaoEncontradoException(MENSAGEM_ITEM_NAO_ENCONTRADO);
    }
    return item;
  }

  private async buscarCategoriaAtiva(
    usuarioId: number,
    categoriaId: number,
  ): Promise<Categoria> {
    const categoria = await this.repositorioCategoria.buscarPorId(
      usuarioId,
      categoriaId,
    );
    if (!categoria) {
      throw new NaoEncontradoException(MENSAGEM_CATEGORIA_NAO_ENCONTRADA);
    }

    if (categoria.arquivada) {
      throw new RegraNegocioException(
        `A categoria "${categoria.nome}" está arquivada.`,
      );
    }

    return categoria;
  }
}
