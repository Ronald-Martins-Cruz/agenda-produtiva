import { PALETA_CATEGORIAS } from "../../config/constantes.js";

/** Um dos nomes da paleta fixa (escopo v2 1). */
export type CorCategoria = (typeof PALETA_CATEGORIAS)[number];

export function ehCorCategoria(valor: string): valor is CorCategoria {
  return (PALETA_CATEGORIAS as readonly string[]).includes(valor);
}

type DadosCategoria = {
  id: number;
  usuarioId: number;
  nome: string;
  cor: CorCategoria | null;
  paiId: number | null;
  arquivadaEm: Date | null;
};

/**
 * Categoria como existe no banco, nos dois niveis: a categoria tem `paiId`
 * nulo e uma cor; a subcategoria tem o `paiId` de uma categoria e a cor nula
 * (a tela usa a do pai). `arquivadaEm` e o instante do arquivamento; arquivar
 * uma categoria arquiva, no mesmo instante, as subcategorias ativas dela.
 */
export class Categoria {
  readonly id: number;
  readonly usuarioId: number;
  readonly nome: string;
  readonly cor: CorCategoria | null;
  readonly paiId: number | null;
  readonly arquivadaEm: Date | null;

  constructor(dados: DadosCategoria) {
    this.id = dados.id;
    this.usuarioId = dados.usuarioId;
    this.nome = dados.nome;
    this.cor = dados.cor;
    this.paiId = dados.paiId;
    this.arquivadaEm = dados.arquivadaEm;
  }

  get ehSubcategoria(): boolean {
    return this.paiId !== null;
  }

  get arquivada(): boolean {
    return this.arquivadaEm !== null;
  }
}

// A ordem e a de quem le em pt-BR ("Alimentacao" antes de "Atividade fisica",
// sem diferenca de maiusculas), e nao a colacao do banco. O id desempata.
const colador = new Intl.Collator("pt-BR");

export function ordenarPorNome(categorias: readonly Categoria[]): Categoria[] {
  return [...categorias].sort(
    (a, b) => colador.compare(a.nome, b.nome) || a.id - b.id,
  );
}
