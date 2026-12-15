# Metas por categoria

> **Feita na v3.2** (fases 54, 57, 59 e 60), com o desenho do
> [escopo](../../plano/v3.2/escopo.md) e o que o
> [design.md](../../design.md#45-as-metas-v32) descreve (§4.5 e §5.14). O que da
> ideia ficou de fora (as metas na Análise, as três leituras e o planejado
> contra a meta) está em "Para depois" ([§12](../../design.md#12-para-depois)).
>
> **Decidida em 02/11/2026, com outro desenho:** as metas têm uma tela
> própria e um painel na gaveta da Agenda, combinam alvo (todas, categoria ou
> subcategoria), medida (produtividade, vezes ou horas) e período (toda semana
> ou um período fixo), e não entram na Análise. A referência é o
> [escopo da v3.2](../../plano/v3.2/escopo.md). O texto abaixo fica como o
> registro da ideia de partida.
>
> **Ideia, ainda não decidida** (14/10/2026). Funcionalidade nova, fora do
> plano de fases.

A Análise ([design §4.4](../../design.md#44-por-categoria) e
[§5.11](../../design.md#511-análise)) mostra no que você se empenhou, mas não diz
se foi o suficiente. Uma meta por categoria responde a isso: "Atividade
física: 4 h por semana", "Faculdade: 30 pontos por semana".

## Como seria

- A meta se define na tela Categorias
  ([design §5.10](../../design.md#510-categorias)), no ⋮ da linha: um valor, em
  pontos ou em horas, por semana.
- Na tabela da Análise entra uma coluna **Meta**, com o concluído ao lado
  ("3 h 30 de 4 h"). Nas barras, quando a fatia é a semana (o Mês), uma linha
  marca a meta.
- O planejado contra a meta também diz algo: se nem o planejado chega à
  meta, o problema é de planejamento, não de execução.
- A regra (a meta do período, o quanto falta) fica na API, como o resto da
  Análise ([design §8.1](../../design.md#81-onde-mora-cada-regra)).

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

## Complemento (27/10/2026)

Da comparação com outros apps. Nenhum tem meta por categoria com peso: o
Todoist tem meta diária e semanal de tarefas concluídas, com sequência de
dias; o Week Plan tem as tarefas de alto impacto da semana e metas
trimestrais ligadas às tarefas. A meta em pontos ou em horas por categoria é
só sua.

- **Três leituras, não duas:** com a meta ao lado do planejado e do
  concluído, cada categoria cai num de três casos: não planejou o
  suficiente (planejado < meta), planejou e não fez (planejado ≥ meta >
  concluído) ou fez (concluído ≥ meta). A tabela pode dizer qual.
- **Meta do Total** além das metas por categoria: "60 pontos por semana",
  que o painel Produtividade da gaveta mostraria ao lado do "18 de 23".
- **Com o backlog por categoria** ([04](04-backlog-por-categoria.md)),
  a fila diz se há o que puxar para bater a meta da semana.
