import { requisicaoService } from "@/shared/api";

import {
  Categoria,
  type DadosNovaCategoria,
  type MudancasCategoria,
} from "../model";

const CONFLITO = 409;

/**
 * O `Error` de uma resposta não-ok. A recusa de regra (409) vem da API em
 * pt-BR, com acento, para a tela mostrar como veio (handoff 20: nome
 * repetido, pai arquivado, categoria com tarefas); o resto vira `generica`.
 */
async function falhaDa(res: Response, generica: string): Promise<Error> {
  if (res.status !== CONFLITO) {
    return new Error(generica);
  }
  const corpo: unknown = await res.json().catch(() => null);
  const erros =
    typeof corpo === "object" && corpo !== null && "errors" in corpo
      ? corpo.errors
      : null;
  const mensagens = Array.isArray(erros)
    ? erros.filter((erro): erro is string => typeof erro === "string")
    : [];
  return new Error(mensagens.length > 0 ? mensagens.join(" ") : generica);
}

/**
 * As rotas de `/categorias` (fase 20). Sem desfazer e sem `alteracaoId`
 * (decisão 22): quem altera chama `useCategorias().recarregar()` depois.
 * Qualquer resposta não-ok vira `Error` (a mensagem do 409 é a da API); o
 * 401 de sessão já foi tratado pelo `requisicaoService`.
 */
export class CategoriaService {
  /** `GET /categorias`: a árvore do usuário, ativas e arquivadas, em ordem de pt-BR. */
  async listar(signal?: AbortSignal): Promise<Categoria[]> {
    const res = await requisicaoService.fetch("/categorias", {
      signal: signal ?? null,
    });
    if (!res.ok) {
      throw new Error("Não foi possível carregar as categorias.");
    }
    const corpo: unknown = await res.json();
    if (!Array.isArray(corpo)) {
      throw new Error("Não foi possível carregar as categorias.");
    }
    return corpo.map((dado) => Categoria.deObjeto(dado));
  }

  /** `POST /categorias`: cria a categoria (`{ nome, cor }`) ou a subcategoria (`{ nome, paiId }`). */
  async criar(dados: DadosNovaCategoria): Promise<Categoria> {
    const res = await requisicaoService.fetch("/categorias", {
      method: "POST",
      body: JSON.stringify(dados),
    });
    if (!res.ok) {
      throw await falhaDa(res, "Não foi possível salvar a categoria.");
    }
    return Categoria.deObjeto(await res.json());
  }

  /** `PATCH /categorias/:id`: renomeia, troca a cor, move, arquiva ou desarquiva. */
  async editar(id: number, mudancas: MudancasCategoria): Promise<Categoria> {
    const res = await requisicaoService.fetch(`/categorias/${String(id)}`, {
      method: "PATCH",
      body: JSON.stringify(mudancas),
    });
    if (!res.ok) {
      throw await falhaDa(res, "Não foi possível salvar a categoria.");
    }
    return Categoria.deObjeto(await res.json());
  }

  /** `DELETE /categorias/:id`: exclui, com as subcategorias, se nenhuma tem tarefa. */
  async excluir(id: number): Promise<void> {
    const res = await requisicaoService.fetch(`/categorias/${String(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      throw await falhaDa(res, "Não foi possível excluir a categoria.");
    }
  }
}

export const categoriaService = new CategoriaService();
