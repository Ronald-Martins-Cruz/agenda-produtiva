# casca

A moldura das telas da agenda (design §5.2): cabeçalho, barra lateral e área principal. Não conhece
sessão nem tarefas: o que vem dessas features entra por props, compostas pela rota
(`routes/agenda/RotaAgenda.tsx`). As colunas do Dia e da Semana desenham o `PercentualDoDia` de
`@/entities/produtividade` (fase 11), por isso a casca precisa estar dentro do `ProvedorProdutividade`.

## Interface pública (`@/features/casca`)

`<Casca visao data hoje menuUsuario produtividade? painelProdutividade? aoCriar?>{corpo}</Casca>`

- `visao` (`"dia" | "semana" | "mes"`), `data` (a da URL) e `hoje` (do relógio do navegador).
- `menuUsuario`: o avatar (`MenuUsuario` da feature de sessão).
- `produtividade`: o indicador do cabeçalho, logo depois do título do período (fase 11).
- `painelProdutividade`: o painel da barra lateral, abaixo do minicalendário (fase 11).
- `aoCriar(ancora: DOMRect)`: a ação do botão Criar (fase 12), com o retângulo do
  botão na tela, onde o popover de criação se ancora. Sem ela, o botão não faz nada.
- `children`: o corpo da visão, abaixo do cabeçalho das colunas (fases 09 e 10).

A navegação (Hoje, ‹ ›, seletor, minicalendário) empilha no histórico com `navigate(caminhoDaVisao(...))`;
o ≡ recolhe a barra (`hidden`) e o estado dura enquanto a casca estiver montada.
