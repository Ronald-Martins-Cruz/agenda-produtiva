# produtividade

O indicador do cabeçalho (na Agenda e na Análise) e o painel "Produtividade" da gaveta da Agenda (o período
exibido). Os números são os da API (`@/entities/produtividade`); nada se calcula aqui.

## Interface pública (`@/features/produtividade`)

- `<IndicadorProdutividade />`: "78%" compacto (`role="status"`, nome "Produtividade do período", dica no `title`).
- `<PainelProdutividade>{abaixo}</PainelProdutividade>`: seção recolhível (`SecaoRecolhivel`, de
  `@/shared/ui`) com o percentual, a barra e "18 de 23 pontos" do período exibido e, abaixo deles, os
  `children`, na largura da gaveta: na Agenda, a rota põe ali o "Planejado" e a pizza do planejado
  (`PlanejadoNaGaveta`, de `@/features/analise`). Recolher esconde tudo junto (escopo v3.2 §4.3).

Ambos precisam estar dentro do `ProvedorProdutividade` (composto pela rota). A calculadora de período
personalizado saiu do painel na fase 30: é o Personalizado da Análise (`@/features/analise`), com as mesmas
validações.
