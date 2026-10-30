# Comparação com o período anterior

> **Ideia, ainda não decidida** (14/10/2026). Funcionalidade nova, fora do
> plano de fases.

Um 78% sozinho diz pouco; a tendência diz mais. É uma versão leve do
"Histórico da produtividade em gráfico" de "Para depois"
([design §12](../design.md#12-para-depois)).

## Como seria

- Na Análise ([design §5.11](../design.md#511-análise)), ao lado do
  cumprimento do Total: "▲ 6 vs. semana anterior" ("mês anterior", "ano
  anterior"). No Personalizado, o período anterior tem o mesmo tamanho e
  termina na véspera do `de`.
- A diferença é entre os dois percentuais inteiros. Se um deles é "—", não
  há comparação.
- A Análise não soma nem divide na tela (design §5.11), então a API devolve
  o período anterior, ou a diferença, junto com o `/analise`.
- O período anterior também muda quando você conclui pendências dele
  ([design §4.1](../design.md#41-a-regra)); a comparação é sempre a de agora.

## Em aberto

- **Só o Total,** ou também cada categoria da tabela.
- **O indicador do cabeçalho** da Agenda, que fica mais carregado.

## Custo

Pequeno: um campo a mais na resposta da Análise, com testes, e o texto na
tabela.
