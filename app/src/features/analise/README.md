# analise

A tela de Análise (design §5.11): os controles do período no cabeçalho, o Personalizado (a calculadora de
período que saiu do painel da Agenda), o alternador Pontos | Horas e a tabela das categorias e
subcategorias com o planejado, o concluído e o cumprimento. Os números são os da API
(`@/entities/analise`); aqui só se formatam.

## Interface pública (`@/features/analise`)

- `<ControlesDaAnalise periodo hoje produtividade?>`: "Hoje", ‹ ›, o título do período, o indicador
  (`produtividade`) e o seletor Semana / Mês / Ano / Personalizado (`button` "Período: Semana"). No
  Personalizado, sem "Hoje" e sem ‹ ›. A navegação empilha no histórico (`caminhoDaAnalise`). Vai no
  `NoCabecalho`.
- `<TelaAnalise periodo hoje>`: o painel principal. No topo, os campos do Personalizado (só nele; grupo
  "Período personalizado", campos "De" e "Até", o seletor de data de cada um e o erro em `alert`) e o
  alternador (`radiogroup` "Pontos ou horas"); embaixo, a tabela (`table` "Análise por categoria"). Precisa
  do `ProvedorAnalise` acima.

O período (`PeriodoAnalise`), a URL, o título e o rótulo curto moram em `@/entities/visao`: a rota e a
gaveta também os usam.

## Segmentos

- `model/`: a data digitada (`lerDataDigitada`, `formatarDataDigitada`), a validação do Personalizado
  (`validarPeriodo`, `periodoEscolhido`, `camposDizem`, `camposDoPeriodo`) e a unidade (`Unidade`,
  `numerosNa`).
- `ui/`: os componentes. Os privados têm `_` e ficam fora do `index.ts`. Os textos (rótulos, detalhes, a
  duração "12 h 30") ficam em `_textosDaAnalise.ts`.
