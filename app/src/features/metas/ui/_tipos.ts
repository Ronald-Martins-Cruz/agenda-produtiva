import type { CorCategoria } from "@/entities/categoria";
import type { MetaComProgresso } from "@/entities/meta";

/** O alvo como a tela o mostra: o caminho e a cor, ou "Todas as tarefas", sem cor. */
export type AlvoDaMeta = { texto: string; cor: CorCategoria | null };

/** A janela aberta da tela: o formulário da meta nova, o de editar ou uma confirmação. */
export type JanelaAberta =
  | { tipo: "nova" }
  | { tipo: "editar" | "encerrar" | "excluir"; meta: MetaComProgresso };
