# produtividade

O indicador do cabeçalho (na Agenda e na Análise) e o painel "Produtividade" da gaveta da Agenda (o período
exibido). Os números são os da API (`@/entities/produtividade`); nada se calcula aqui.

## Interface pública (`@/features/produtividade`)

- `<IndicadorProdutividade />`: "78%" compacto (`role="status"`, nome "Produtividade do período", dica no `title`).
- `<PainelProdutividade />`: seção recolhível com o percentual, a barra e "18 de 23 pontos" do período exibido.

Ambos precisam estar dentro do `ProvedorProdutividade` (composto pela rota). A calculadora de período
personalizado saiu do painel na fase 30: é o Personalizado da Análise (`@/features/analise`), com as mesmas
validações.
