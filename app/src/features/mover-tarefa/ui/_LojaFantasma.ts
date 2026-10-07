import type { Ocorrencia } from "@/entities/ocorrencia";
import type { InicioTarefa } from "@/entities/tarefa";

/** O bloco que segue o ponteiro: a tarefa, para onde iria e a caixa na janela, em px. */
export type Fantasma = {
  ocorrencia: Ocorrencia;
  /** Para onde a tarefa iria se fosse solta agora (a origem, fora de um alvo). */
  destino: InicioTarefa;
  esquerda: number;
  topo: number;
  largura: number;
  altura: number;
};

/**
 * Onde o arraste guarda o fantasma a cada movimento do ponteiro. Só o
 * fantasma a assina (`useSyncExternalStore`): andar o ponteiro não desenha
 * de novo as grades.
 */
export class LojaFantasma {
  private atual: Fantasma | null = null;
  private readonly ouvintes = new Set<() => void>();

  readonly ler = (): Fantasma | null => this.atual;

  readonly assinar = (ouvinte: () => void): (() => void) => {
    this.ouvintes.add(ouvinte);
    return () => {
      this.ouvintes.delete(ouvinte);
    };
  };

  definir(fantasma: Fantasma | null): void {
    this.atual = fantasma;
    for (const ouvinte of this.ouvintes) {
      ouvinte();
    }
  }
}
