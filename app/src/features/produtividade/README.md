# produtividade

O indicador do cabeçalho, o painel "Produtividade" da barra lateral (período exibido e calculadora de
período personalizado). Os números são os da API (`@/entities/produtividade`); nada se calcula aqui.

## Interface pública (`@/features/produtividade`)

- `<IndicadorProdutividade />`: "78%" compacto (`role="status"`, nome "Produtividade do período", dica no `title`).
- `<PainelProdutividade />`: seção recolhível com o período exibido e a calculadora.

Ambos precisam estar dentro do `ProvedorProdutividade` (composto pela rota). A calculadora valida no app
(formato dd/mm/aaaa, `de <= ate`, `PERIODO_MAXIMO_DIAS`) antes de chamar a API.
