# analise

A tela de Análise (design §5.11): os controles do período no cabeçalho, o Personalizado (a calculadora de
período que saiu do painel da Agenda), o alternador Pontos | Horas, os gráficos (as pizzas do planejado e
do concluído e as barras do concluído pelo período, com o detalhe por categoria) e a tabela das
categorias e subcategorias com o planejado, o "Até agora" (em períodos ainda em aberto), o concluído e o cumprimento. E a pizza do planejado da gaveta
da Agenda. Os números são os da API (`@/entities/analise`); aqui se formatam, sem somar nada. As únicas
contas são de apresentação (design §5.11): a parte de cada fatia na pizza (`parteDoTotal`: o valor sobre o
total que a API dá para aquela pizza, arredondado) e, nas barras em Horas, a altura em horas (os minutos
da API sobre 60, para as marcas do eixo caírem em horas cheias).

## Interface pública (`@/features/analise`)

- `<ControlesDaAnalise periodo hoje produtividade?>`: "Hoje", ‹ ›, o título do período, o indicador
  (`produtividade`) e o seletor Semana / Mês / Ano / Personalizado (`button` "Período: Semana"). No
  Personalizado, sem "Hoje" e sem ‹ ›. A navegação empilha no histórico (`caminhoDaAnalise`). Vai no
  `NoCabecalho`.
- `<TelaAnalise periodo hoje>`: o painel principal. No topo, os campos do Personalizado (só nele; grupo
  "Período personalizado", campos "De" e "Até", o seletor de data de cada um e o erro em `alert`) e o
  alternador (`radiogroup` "Pontos ou horas"); embaixo, os gráficos (`figure` "Planejado · 4–10 out.",
  "Concluído · 4–10 out." e "Concluído por dia · 4–10 out."; no detalhe, o `button` "Todas as
  categorias") e a tabela (`table` "Análise por categoria"). Precisa do `ProvedorAnalise` acima. A
  unidade e a categoria aberta no detalhe são estado dela.
- `<PlanejadoNaGaveta visao data>`: a pizza do planejado do período da agenda, por categoria, em pontos
  (`figure` "Planejado · 4–10 out."), com a legenda. Vai no `NaGaveta` da Agenda, abaixo do painel
  Produtividade, dentro de um `ProvedorAnalise` com o período da visão e a `versao` das ocorrências.

O período (`PeriodoAnalise`), a URL, o título e o rótulo curto moram em `@/entities/visao`: a rota e a
gaveta também os usam.

## Segmentos

- `model/`: o período escolhido no Personalizado (`periodoEscolhido`, `camposDizem`; a data digitada, a
  validação dos dois campos e o `CampoData` com o seletor estão em `@/entities/visao` desde a fase 59,
  que os divide com a meta de período fixo), a unidade (`Unidade`,
  `numerosNa`), a parte da fatia na pizza (`parteDoTotal`), se o período ainda está em aberto (`periodoEmAberto`,
  para decidir a coluna "Até agora") e a categoria que fica aberta quando o período
  muda (`categoriaQueFica`).
- `ui/`: os componentes. Os privados têm `_` e ficam fora do `index.ts`. Os textos (rótulos, detalhes)
  ficam em `_textosDaAnalise.ts`, com a duração "12 h 30" de `@/shared/lib/duracao` (a mesma da carga
  dos dias na Agenda, fase 36) e os pontos com uma casa, para baixo, de `@/shared/lib/pontos` ("4,1",
  "4" sem o ",0"; fase 58: o concluído proporcional ao tempo realizado), e, os dos gráficos (os nomes das fatias e dos
  segmentos, os rótulos das colunas, os vazios), em `_textosDosGraficos.ts`. O que os gráficos mostram
  (as linhas do nível, as cores e os tons, as fatias e as colunas) sai de `_dadosDosGraficos.ts`, sobre os
  componentes puros de `shared/ui` (`GraficoPizza`, `GraficoBarras`, `LegendaDoGrafico`).
