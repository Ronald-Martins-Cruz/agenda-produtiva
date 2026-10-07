import type { InicioTarefa, Rascunho } from "@/entities/tarefa";

import type { FormularioCriacao } from "../model";

/** O estado da criação que a rota guarda (`useCriacao`) e reparte. */
export type ControleCriacao = {
  /** Os campos do popover aberto, ou `null` com ele fechado. */
  formulario: FormularioCriacao | null;
  /** Onde o popover se ancora (o trecho, a célula ou o botão clicado). */
  ancora: DOMRect | null;
  /** Muda a cada abertura: o popover remonta, com o foco no título. */
  abertura: number;
  /** O bloco fantasma que as grades desenham, ou `null`. */
  rascunho: Rascunho | null;
  /** Abre a criação em `inicio` (um horário, ou um dia sem hora). */
  abrir: (inicio: InicioTarefa, ancora: DOMRect) => void;
  /** O "Criar": abre no próximo horário cheio de hoje. */
  abrirAgora: (ancora: DOMRect) => void;
  alterar: (campos: Partial<FormularioCriacao>) => void;
  /** Fecha o que estiver aberto (a rota, ao abrir os detalhes). */
  fechar: () => void;
  /**
   * Fecha só se o aberto ainda é o da `abertura` dada: o próprio popover
   * (Esc, clique fora, Fechar) e o salvar que termina depois de o usuário já
   * ter aberto outra criação, que fica como está.
   */
  fecharAbertura: (abertura: number) => void;
};
