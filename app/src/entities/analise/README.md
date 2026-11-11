# analise (entidade)

A Análise de um período, como `GET /analise?de&ate&hoje&hora` a devolve (handoff 29): `Analise` (as
`categorias` e o `total`), `CategoriaDaAnalise`, `SubcategoriaDaAnalise` (a "geral" é uma delas, com
`geral: true` e o id e o nome da própria categoria), `TotalDaAnalise` e `NumerosDaAnalise` (`planejado`,
`concluido`, `contam` e `cumprimento`, este `null` quando nada conta), cada linha em `pontos` e em
`minutos`, com `diaInteiro`. Todas são classes com `deObjeto`. O app não soma nada; as únicas contas dele
são de apresentação, nos gráficos (`@/features/analise`, design §5.11): a parte de cada fatia na pizza (o
valor sobre o total que a API dá para ela, arredondado) e, nas barras em Horas, a altura em horas (os
minutos da API sobre 60).

- `analiseService.doPeriodo(de, ate, hoje, hora, signal?)` e `analiseService.fatias(de, ate, hoje, hora,
  categoria, signal?)` (`GET /analise/fatias`, `categoria` nula para as categorias; a `hora` é "HH:mm", e a
  API só conta o que já terminou no agora): `FatiasDaAnalise` (`tipo`: `"dia" |
  "semana" | "mes"`, e as `fatias`), `FatiaDaAnalise` (`de`, `ate`, `concluido`) e `ConcluidoDaFatia`
  (`id`, `pontos`, `minutos`), esparsas como a API as manda.
- `ProvedorAnalise({ de, ate, hoje, versao?, children })` + `useAnalise()` → `{ analise, carregando, falhou,
  de, ate, hoje }`. Carrega quando o período, o `hoje` ou a `versao` mudam, e a cada minuto do relógio da
  tela (`useAgora`), com a análise de antes na tela até a nova chegar; depois de trocar de período, nada do
  anterior aparece. A tela de Análise o monta na rota (`routes/analise`); a pizza do planejado da
  Agenda, na `RotaAgenda` (`_ProvedorAnaliseDaRota`), com a `versao` das ocorrências. O valor traz também
  a `versao`.
- `useFatiasDaAnalise(categoria)` → `{ fatias, falhou }`: as fatias do mesmo período e do mesmo agora do
  provedor (e de novo quando a `versao` dele muda, o dia vira ou o minuto anda), por categoria ou pelas
  subcategorias de uma. Como o provedor, nunca as de
  outro período ou de outra categoria (`null` até chegarem).
- `cor` vem como texto (o nome da paleta): quem pinta o confere com `ehCorDaPaleta` de
  `@/entities/categoria` (uma entidade não importa outra).
