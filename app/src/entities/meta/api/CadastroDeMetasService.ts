import { requisicaoService } from "@/shared/api";
import type { DataCivil } from "@/shared/lib/data-civil";

import { MetaComProgresso, type DadosNovaMeta, type MudancasMeta } from "../model";

const CONFLITO = 409;

const FALHA_NA_CARGA = "Não foi possível carregar as metas.";
const FALHA_AO_SALVAR = "Não foi possível salvar a meta.";
const FALHA_AO_ENCERRAR = "Não foi possível encerrar a meta.";
const FALHA_AO_EXCLUIR = "Não foi possível excluir a meta.";

/** A consulta com o `hoje` do navegador (a API não lê o relógio). */
function comHoje(caminho: string, hoje: DataCivil): string {
  return `${caminho}?${new URLSearchParams({ hoje }).toString()}`;
}

/**
 * O `Error` de uma resposta não-ok. A recusa de regra (409) vem da API em
 * pt-BR, com acento, para a tela mostrar como veio (handoff 54: `A categoria
 * "X" está arquivada.`, `A meta começou nesta semana e não pode ser
 * encerrada: exclua-a.`); o resto vira `generica`.
 */
async function falhaDa(res: Response, generica: string): Promise<Error> {
  if (res.status !== CONFLITO) {
    return new Error(generica);
  }
  const corpo: unknown = await res.json().catch(() => null);
  const erros =
    typeof corpo === "object" && corpo !== null && "errors" in corpo ? corpo.errors : null;
  const mensagens = Array.isArray(erros)
    ? erros.filter((erro): erro is string => typeof erro === "string")
    : [];
  return new Error(mensagens.length > 0 ? mensagens.join(" ") : generica);
}

/**
 * O cadastro das metas (fases 54 e 57): a lista com o progresso, criar,
 * editar, encerrar e excluir. Sem desfazer e sem `alteracaoId`: depois de
 * cada ação, quem a pediu relê a lista (`useListaDeMetas().recarregar`),
 * porque criar, editar e encerrar respondem a meta sem o progresso. Toda
 * resposta não-ok vira `Error` (no 409, a mensagem da API); o 401 de sessão
 * já foi tratado pelo `requisicaoService`.
 */
export class CadastroDeMetasService {
  /**
   * `GET /metas?hoje&hora`: as metas do usuário, em ordem de criação, com o
   * progresso, contado com o que já terminou na `hora` ("HH:mm") de hoje.
   */
  async listar(hoje: DataCivil, hora: string, signal?: AbortSignal): Promise<MetaComProgresso[]> {
    const consulta = new URLSearchParams({ hoje, hora }).toString();
    const res = await requisicaoService.fetch(`/metas?${consulta}`, {
      signal: signal ?? null,
    });
    if (!res.ok) {
      throw new Error(FALHA_NA_CARGA);
    }
    const corpo: unknown = await res.json();
    if (!Array.isArray(corpo)) {
      throw new Error(FALHA_NA_CARGA);
    }
    return corpo.map((dado) => MetaComProgresso.deObjeto(dado));
  }

  /** `POST /metas?hoje`: cria a meta (a semanal começa na semana de hoje). */
  async criar(hoje: DataCivil, dados: DadosNovaMeta): Promise<void> {
    const res = await requisicaoService.fetch(comHoje("/metas", hoje), {
      method: "POST",
      body: JSON.stringify(dados),
    });
    if (!res.ok) {
      throw await falhaDa(res, FALHA_AO_SALVAR);
    }
  }

  /** `PATCH /metas/:id?hoje`: o valor (na semanal, desta semana em diante) e, na fixa, as datas. */
  async editar(id: number, hoje: DataCivil, mudancas: MudancasMeta): Promise<void> {
    const res = await requisicaoService.fetch(comHoje(`/metas/${String(id)}`, hoje), {
      method: "PATCH",
      body: JSON.stringify(mudancas),
    });
    if (!res.ok) {
      throw await falhaDa(res, FALHA_AO_SALVAR);
    }
  }

  /** `POST /metas/:id/encerrar?hoje`: fecha a semanal na semana anterior à de hoje. */
  async encerrar(id: number, hoje: DataCivil): Promise<void> {
    const res = await requisicaoService.fetch(
      comHoje(`/metas/${String(id)}/encerrar`, hoje),
      { method: "POST" },
    );
    if (!res.ok) {
      throw await falhaDa(res, FALHA_AO_ENCERRAR);
    }
  }

  /** `DELETE /metas/:id`: apaga a meta e o histórico dela (204). */
  async excluir(id: number): Promise<void> {
    const res = await requisicaoService.fetch(`/metas/${String(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      throw await falhaDa(res, FALHA_AO_EXCLUIR);
    }
  }
}

export const cadastroDeMetasService = new CadastroDeMetasService();
