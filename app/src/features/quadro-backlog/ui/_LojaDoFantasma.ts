import type { ItemBacklog } from "@/entities/backlog";

/** O cartão que segue o ponteiro: o item e a caixa na janela, em px. */
export type FantasmaDoCartao = {
  item: ItemBacklog;
  esquerda: number;
  topo: number;
  largura: number;
};

/**
 * Onde o arraste guarda o fantasma a cada movimento do ponteiro. Só o
 * fantasma a assina (`useSyncExternalStore`): andar o ponteiro não desenha
 * de novo as listas (o molde é o `LojaFantasma` de `mover-tarefa`).
 */
export class LojaDoFantasma {
  private atual: FantasmaDoCartao | null = null;
  private readonly ouvintes = new Set<() => void>();

  readonly ler = (): FantasmaDoCartao | null => this.atual;

  readonly assinar = (ouvinte: () => void): (() => void) => {
    this.ouvintes.add(ouvinte);
    return () => {
      this.ouvintes.delete(ouvinte);
    };
  };

  definir(fantasma: FantasmaDoCartao | null): void {
    this.atual = fantasma;
    for (const ouvinte of this.ouvintes) {
      ouvinte();
    }
  }
}
