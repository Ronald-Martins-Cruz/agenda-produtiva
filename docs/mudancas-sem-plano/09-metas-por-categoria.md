# Metas por categoria

> **Ideia, ainda não decidida** (14/10/2026). Funcionalidade nova, fora do
> plano de fases.

A Análise ([design §4.4](../design.md#44-por-categoria) e
[§5.11](../design.md#511-análise)) mostra no que você se empenhou, mas não diz
se foi o suficiente. Uma meta por categoria responde a isso: "Atividade
física: 4 h por semana", "Faculdade: 30 pontos por semana".

## Como seria

- A meta se define na tela Categorias
  ([design §5.10](../design.md#510-categorias)), no ⋮ da linha: um valor, em
  pontos ou em horas, por semana.
- Na tabela da Análise entra uma coluna **Meta**, com o concluído ao lado
  ("3 h 30 de 4 h"). Nas barras, quando a fatia é a semana (o Mês), uma linha
  marca a meta.
- O planejado contra a meta também diz algo: se nem o planejado chega à
  meta, o problema é de planejamento, não de execução.
- A regra (a meta do período, o quanto falta) fica na API, como o resto da
  Análise ([design §8.1](../design.md#81-onde-mora-cada-regra)).

## Em aberto

- **O período da meta:** só semanal, ou também mensal. No Mês, no Ano e no
  Personalizado, a meta semanal se proporcionaliza (pelos dias? arredondada
  como?) ou não aparece.
- **O que se compara com a meta:** o concluído, o planejado ou os dois.
- **Subcategorias:** têm meta própria, ou só a categoria.
- **Mudar a meta:** vale para os períodos passados também, ou cada meta
  guarda desde quando vale. Sem histórico, a meta de hoje reavalia o passado.
- **Categoria arquivada** com meta.

## Custo

Grande: tabela nova, rotas, a tela Categorias e a Análise. Talvez a maior
das ideias.
