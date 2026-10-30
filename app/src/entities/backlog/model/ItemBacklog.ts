import { SubcategoriaDoItem } from "./SubcategoriaDoItem";

/** Onde o item está: no quadro, concluído ou descartado (escopo v3.1 §1). */
export type SituacaoItemBacklog = "quadro" | "concluido" | "descartado";

const SITUACOES: readonly SituacaoItemBacklog[] = [
  "quadro",
  "concluido",
  "descartado",
];

function ehSituacao(valor: unknown): valor is SituacaoItemBacklog {
  return (SITUACOES as readonly unknown[]).includes(valor);
}

function instanteOuNulo(valor: unknown): string | null {
  return typeof valor === "string" ? valor : null;
}

/**
 * Um item do backlog, como a API o devolve (handoff 46): o título, a
 * descrição, o peso, a categoria (`categoriaId`, a raiz da lista ou uma
 * subcategoria dela, com a `subcategoria` para a etiqueta), a posição na
 * lista (`ordem`), a situação e os instantes (ISO). `criadoEm` é a entrada,
 * carimbada pela API, e não se edita.
 */
export class ItemBacklog {
  constructor(
    public readonly id: number,
    public readonly titulo: string,
    public readonly descricao: string,
    public readonly peso: number,
    public readonly categoriaId: number,
    public readonly subcategoria: SubcategoriaDoItem | null,
    public readonly ordem: number,
    public readonly situacao: SituacaoItemBacklog,
    public readonly descartadoEm: string | null,
    public readonly concluidoEm: string | null,
    public readonly criadoEm: string,
    public readonly atualizadoEm: string,
  ) {}

  /* eslint-disable @typescript-eslint/no-explicit-any */
  static deObjeto({
    id,
    titulo,
    descricao,
    peso,
    categoriaId,
    subcategoria,
    ordem,
    situacao,
    descartadoEm,
    concluidoEm,
    criadoEm,
    atualizadoEm,
  }: any): ItemBacklog {
    return new ItemBacklog(
      Number(id),
      String(titulo),
      typeof descricao === "string" ? descricao : "",
      Number(peso),
      Number(categoriaId),
      subcategoria === null || subcategoria === undefined
        ? null
        : SubcategoriaDoItem.deObjeto(subcategoria),
      Number(ordem),
      ehSituacao(situacao) ? situacao : "quadro",
      instanteOuNulo(descartadoEm),
      instanteOuNulo(concluidoEm),
      String(criadoEm),
      String(atualizadoEm),
    );
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
