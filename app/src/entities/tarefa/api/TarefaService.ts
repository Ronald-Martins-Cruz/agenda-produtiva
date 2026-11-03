import { requisicaoService } from "@/shared/api";

import {
  Tarefa,
  type AlvoOcorrencia,
  type DadosNovaTarefa,
  type Escopo,
} from "../model";
import type { InicioTarefa } from "../model";
import type { MudancasTarefa } from "../model";

/**
 * O `alteracaoId` que toda rota que altera devolve (handoff 07): um inteiro
 * positivo, guardado para o desfazer.
 */
async function alteracaoIdDa(res: Response, falha: string): Promise<number> {
  if (!res.ok) {
    throw new Error(falha);
  }
  const corpo: unknown = await res.json();
  const id =
    typeof corpo === "object" && corpo !== null && "alteracaoId" in corpo
      ? Number(corpo.alteracaoId)
      : Number.NaN;
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error(falha);
  }
  return id;
}

/**
 * As rotas de `/tarefas`. Cada método que altera devolve o `alteracaoId` da
 * alteração; quem chama o guarda (`useAlteracoes`) e recarrega a tela
 * (`useOcorrencias().recarregar`), porque o estado de uma ocorrência só sai
 * em `GET /ocorrencias`. Qualquer resposta não-ok vira `Error`; o 401 de
 * sessão já foi tratado pelo `requisicaoService`.
 */
export class TarefaService {
  /** `POST /tarefas` de uma avulsa. */
  async criar(dados: DadosNovaTarefa): Promise<number> {
    const res = await requisicaoService.fetch("/tarefas", {
      method: "POST",
      body: JSON.stringify(dados),
    });
    return alteracaoIdDa(res, "Não foi possível salvar a tarefa.");
  }

  /**
   * `PATCH /tarefas/:id` (fase 13): manda só as `mudancas`. Numa ocorrência
   * de série, vão junto o `escopo` e a `dataOriginal`; na avulsa
   * (`dataOriginal` nula), nenhum dos dois (`escopo` é ignorado).
   */
  async editar(
    alvo: AlvoOcorrencia,
    mudancas: MudancasTarefa,
    escopo: Escopo | null,
  ): Promise<number> {
    const corpo =
      alvo.dataOriginal === null
        ? mudancas
        : { ...mudancas, escopo, dataOriginal: alvo.dataOriginal };
    const res = await requisicaoService.fetch(
      `/tarefas/${String(alvo.tarefaId)}`,
      { method: "PATCH", body: JSON.stringify(corpo) },
    );
    return alteracaoIdDa(res, "Não foi possível salvar a tarefa.");
  }

  /** `GET /tarefas/:id`: a avulsa ou a série inteira, com a repetição. */
  async buscar(id: number, signal?: AbortSignal): Promise<Tarefa> {
    const res = await requisicaoService.fetch(`/tarefas/${String(id)}`, {
      signal: signal ?? null,
    });
    if (!res.ok) {
      throw new Error("Não foi possível carregar a tarefa.");
    }
    const corpo: unknown = await res.json();
    const tarefa =
      typeof corpo === "object" && corpo !== null && "tarefa" in corpo
        ? corpo.tarefa
        : null;
    return Tarefa.deObjeto(tarefa);
  }

  /**
   * `PUT /tarefas/:id/conclusao`: marca ou desmarca a avulsa, ou só a
   * ocorrência `dataOriginal` da série.
   */
  async definirConclusao(
    alvo: AlvoOcorrencia,
    concluida: boolean,
  ): Promise<number> {
    const corpo =
      alvo.dataOriginal === null
        ? { concluida }
        : { concluida, dataOriginal: alvo.dataOriginal };
    const res = await requisicaoService.fetch(
      `/tarefas/${String(alvo.tarefaId)}/conclusao`,
      { method: "PUT", body: JSON.stringify(corpo) },
    );
    return alteracaoIdDa(res, "Não foi possível alterar a tarefa.");
  }

  /**
   * `PUT /tarefas/:id/nao-feita` (fase 33): marca ou desmarca o "Não fiz" da
   * avulsa, ou só da ocorrência `dataOriginal` da série. Marcar numa
   * concluída tira a conclusão, e concluir uma "Não fiz" tira a marca: quem
   * cuida disso é a API, numa alteração só.
   */
  async definirNaoFeita(
    alvo: AlvoOcorrencia,
    naoFeita: boolean,
  ): Promise<number> {
    const corpo =
      alvo.dataOriginal === null
        ? { naoFeita }
        : { naoFeita, dataOriginal: alvo.dataOriginal };
    const res = await requisicaoService.fetch(
      `/tarefas/${String(alvo.tarefaId)}/nao-feita`,
      { method: "PUT", body: JSON.stringify(corpo) },
    );
    return alteracaoIdDa(res, "Não foi possível alterar a tarefa.");
  }

  /**
   * `PUT /tarefas/:id/tempo-realizado` (fase 55): o tempo em que a concluída
   * com duração foi feita, em minutos (`null` volta ao planejado), na avulsa
   * ou só na ocorrência `dataOriginal` da série, sem escopo. A API recusa a
   * não concluída e a sem duração.
   */
  async definirTempoRealizado(
    alvo: AlvoOcorrencia,
    minutos: number | null,
  ): Promise<number> {
    const corpo =
      alvo.dataOriginal === null
        ? { minutos }
        : { minutos, dataOriginal: alvo.dataOriginal };
    const res = await requisicaoService.fetch(
      `/tarefas/${String(alvo.tarefaId)}/tempo-realizado`,
      { method: "PUT", body: JSON.stringify(corpo) },
    );
    return alteracaoIdDa(res, "Não foi possível alterar o tempo.");
  }

  /**
   * `PATCH /tarefas/:id` de mover (fase 14): só `data` e/ou `hora` (`null` =
   * dia inteiro), o que mudou. Numa ocorrência de série, vai com o `escopo`
   * e a `dataOriginal` (a original, não a mostrada); a API anda a série por
   * `data − dataOriginal`. Na avulsa, `escopo` é ignorado.
   */
  async mover(
    alvo: AlvoOcorrencia,
    mudancas: Partial<InicioTarefa>,
    escopo: Escopo | null,
  ): Promise<number> {
    const corpo =
      alvo.dataOriginal === null
        ? mudancas
        : { ...mudancas, escopo, dataOriginal: alvo.dataOriginal };
    const res = await requisicaoService.fetch(
      `/tarefas/${String(alvo.tarefaId)}`,
      { method: "PATCH", body: JSON.stringify(corpo) },
    );
    return alteracaoIdDa(res, "Não foi possível mover a tarefa.");
  }

  /**
   * `DELETE /tarefas/:id`: a avulsa sai inteira (`escopo` é ignorado); numa
   * ocorrência de série, o `escopo` é obrigatório e vai com a `dataOriginal`.
   */
  async excluir(alvo: AlvoOcorrencia, escopo: Escopo | null): Promise<number> {
    const consulta =
      alvo.dataOriginal === null
        ? ""
        : `?${new URLSearchParams({
            escopo: escopo ?? "",
            dataOriginal: alvo.dataOriginal,
          }).toString()}`;
    const res = await requisicaoService.fetch(
      `/tarefas/${String(alvo.tarefaId)}${consulta}`,
      { method: "DELETE" },
    );
    return alteracaoIdDa(res, "Não foi possível excluir a tarefa.");
  }
}

export const tarefaService = new TarefaService();
