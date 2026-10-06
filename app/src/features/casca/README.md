# casca

A moldura das telas da agenda (design §5.2): cabeçalho, barra lateral e área principal. Não conhece
sessão, tarefas nem produtividade: o que vem dessas features entra por props, compostas pela rota
(`routes/agenda/RotaAgenda.tsx`).

## Interface pública (`@/features/casca`)

`<Casca visao data hoje menuUsuario produtividade? painelProdutividade? aoCriar?>{corpo}</Casca>`

- `visao` (`"dia" | "semana" | "mes"`), `data` (a da URL) e `hoje` (do relógio do navegador).
- `menuUsuario`: o avatar (`MenuUsuario` da feature de sessão).
- `produtividade`: o indicador do cabeçalho, entre o título e o seletor de visão (fase 11).
- `painelProdutividade`: o painel da barra lateral, abaixo do minicalendário (fase 11).
- `aoCriar`: a ação do botão Criar (fase 12). Sem ela, o botão não faz nada.
- `children`: o corpo da visão, abaixo do cabeçalho das colunas (fases 09 e 10).

A navegação (Hoje, ‹ ›, seletor, minicalendário) empilha no histórico com `navigate(caminhoDaVisao(...))`;
o ≡ recolhe a barra (`hidden`) e o estado dura enquanto a casca estiver montada.
