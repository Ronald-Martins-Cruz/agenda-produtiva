import type { MetaComProgresso } from "@/entities/meta";
import { comparar, inicioDaSemana, type DataCivil } from "@/shared/lib/data-civil";

/** O que o ⋮ de um cartão pode pedir. */
export type AcaoDaMeta = "editar" | "encerrar" | "excluir";

/** Uma ação do ⋮ e se ela vale agora. */
export type AcaoOferecida = { acao: AcaoDaMeta; habilitada: boolean };

/**
 * A semanal começou na semana de hoje (ou depois, com o relógio do navegador
 * atrasado): encerrar a fecharia antes de começar, e a API recusa (409). A
 * tela desabilita o "Encerrar" e diz que ela se exclui (decisoes.md da
 * v3.2).
 */
export function comecouNestaSemana(meta: MetaComProgresso, hoje: DataCivil): boolean {
  return comparar(meta.de, inicioDaSemana(hoje)) >= 0;
}

/**
 * As ações do ⋮, na ordem do menu (escopo v3.2 §3.3 a §3.5): a encerrada só
 * se exclui; a fixa se edita e se exclui (encerra sozinha); a semanal se
 * edita, se encerra e se exclui, com o "Encerrar" desabilitado na que
 * começou nesta semana.
 */
export function acoesDaMeta(meta: MetaComProgresso, hoje: DataCivil): AcaoOferecida[] {
  const editar: AcaoOferecida = { acao: "editar", habilitada: true };
  const excluir: AcaoOferecida = { acao: "excluir", habilitada: true };
  if (meta.situacao === "encerrada") {
    return [excluir];
  }
  if (meta.periodo === "fixo") {
    return [editar, excluir];
  }
  return [
    editar,
    { acao: "encerrar", habilitada: !comecouNestaSemana(meta, hoje) },
    excluir,
  ];
}
