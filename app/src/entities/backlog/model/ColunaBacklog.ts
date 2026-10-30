import { ehCorDaPaleta, type CorCategoria } from "@/entities/categoria";

import { ItemBacklog } from "./ItemBacklog";

function itensDe(lista: unknown): ItemBacklog[] {
  return Array.isArray(lista)
    ? lista.map((dado) => ItemBacklog.deObjeto(dado))
    : [];
}

/**
 * Uma lista do quadro, como o `GET /backlog` a devolve (handoff 46): a de uma
 * categoria raiz ativa (`id`, `nome`, `cor`), com os itens do quadro dela e
 * das subcategorias (`itens`, na ordem manual) e os números que a API conta:
 * `totalItens` e `somaPesos` (só os do quadro), `concluidosCount` e
 * `descartadosCount`. `concluidos` e `descartados` (o mais recente primeiro)
 * vêm vazios quando não foram pedidos.
 */
export class ColunaBacklog {
  constructor(
    public readonly id: number,
    public readonly nome: string,
    public readonly cor: CorCategoria | null,
    public readonly totalItens: number,
    public readonly somaPesos: number,
    public readonly concluidosCount: number,
    public readonly descartadosCount: number,
    public readonly itens: readonly ItemBacklog[],
    public readonly concluidos: readonly ItemBacklog[],
    public readonly descartados: readonly ItemBacklog[],
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({
    id,
    nome,
    cor,
    totalItens,
    somaPesos,
    concluidosCount,
    descartadosCount,
    itens,
    concluidos,
    descartados,
  }: any): ColunaBacklog {
    return new ColunaBacklog(
      Number(id),
      String(nome),
      ehCorDaPaleta(cor) ? cor : null,
      Number(totalItens),
      Number(somaPesos),
      Number(concluidosCount),
      Number(descartadosCount),
      itensDe(itens),
      itensDe(concluidos),
      itensDe(descartados),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
