const CEM = 100;

/**
 * A parte de uma fatia na pizza, em pontos percentuais inteiros (design
 * §5.11): o valor dela sobre o total que a API já deu para aquela pizza (o
 * `total` da Análise no nível de todas as categorias; os números da própria
 * categoria no detalhe), arredondada ao inteiro mais próximo. Não soma nada:
 * o total vem pronto. Sem total, zero.
 */
export function parteDoTotal(valor: number, total: number): number {
  return total > 0 ? Math.round((CEM * valor) / total) : 0;
}
