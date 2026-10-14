# analise (entidade)

A Análise de um período, como `GET /analise?de&ate&hoje` a devolve (handoff 29): `Analise` (as
`categorias` e o `total`), `CategoriaDaAnalise`, `SubcategoriaDaAnalise` (a "geral" é uma delas, com
`geral: true` e o id e o nome da própria categoria), `TotalDaAnalise` e `NumerosDaAnalise` (`planejado`,
`concluido`, `contam` e `cumprimento`, este `null` quando nada conta), cada linha em `pontos` e em
`minutos`, com `diaInteiro`. Todas são classes com `deObjeto`. O app não soma nem divide nada.

- `analiseService.doPeriodo(de, ate, hoje, signal?)`.
- `ProvedorAnalise({ de, ate, hoje, versao?, children })` + `useAnalise()` → `{ analise, carregando, falhou,
  de, ate, hoje }`. Carrega quando o período, o `hoje` ou a `versao` mudam; depois de trocar de período,
  nada do anterior aparece. A tela de Análise o monta na rota (`routes/analise`); a pizza do planejado da
  Agenda (fase 31) pode montá-lo na `RotaAgenda`, com a `versao` das ocorrências.
- `cor` vem como texto (o nome da paleta): quem pinta o confere com `ehCorDaPaleta` de
  `@/entities/categoria` (uma entidade não importa outra).
