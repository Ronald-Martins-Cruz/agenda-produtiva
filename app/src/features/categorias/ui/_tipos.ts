import type { Categoria } from "@/entities/categoria";

import type { AcaoDaLinha } from "../model";

/** A recusa da API a uma ação feita direto numa linha, com o id da linha. */
export type ErroDaLinha = { id: number; mensagem: string };

/** O que as linhas recebem da tela para agir. */
export type EventosDaLinha = {
  /** A recusa a mostrar, na linha do id dela. */
  erro: ErroDaLinha | null;
  /** Uma ação escolhida no menu de uma linha. */
  aoEscolher: (acao: AcaoDaLinha, categoria: Categoria) => void;
};
