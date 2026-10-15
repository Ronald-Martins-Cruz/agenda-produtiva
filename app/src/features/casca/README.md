# casca

A moldura comum da Agenda, da Análise e de Categorias (design §5.2): cabeçalho, gaveta de navegação e o
painel principal. Não conhece sessão, tarefas nem a URL das telas: o avatar e os destinos dos links entram
por props, montados pela rota de layout (`routes/casca/RotaCasca.tsx`), e cada tela põe na casca o que é
dela pelo `NoCabecalho` e pelo `NaGaveta`.

## Interface pública (`@/features/casca`)

- `<Casca telaAtual destinos menuUsuario>{conteúdo}</Casca>`: a moldura. `telaAtual` (`Tela`) marca o link da
  gaveta (`aria-current="page"`); `destinos` (`DestinosDaGaveta`, um caminho por tela) diz para onde cada link
  leva; `menuUsuario` é o avatar; `children` vai no painel principal (`<main>`). O ≡ recolhe e mostra a gaveta
  (`hidden`); o estado dura enquanto a casca estiver montada (trocar de tela, de visão ou de data não o perde).
- `<NoCabecalho>`: desenha os filhos no cabeçalho, entre o nome "Agenda" e o avatar, numa linha `flex` que
  ocupa a largura livre (um `<div className="flex-1" />` empurra o resto para a direita). É um portal: no DOM
  fica no cabeçalho, mas na árvore do React fica onde a tela o declarou, então os provedores dela valem.
- `<NaGaveta>`: o mesmo, na gaveta, abaixo dos links (na Agenda, o painel Produtividade).
- `<TituloDaTela>`: o `h1` de uma tela no cabeçalho, no tamanho do título do período (vai no `NoCabecalho`).
- `<ControlesDaAgenda visao data hoje produtividade?>`: Hoje, ‹ ›, o título do período, o indicador
  (`produtividade`) e o seletor Dia / Semana / Mês. A navegação empilha no histórico com
  `navigate(caminhoDaVisao(...))`.
- `<AreaDaAgenda visao data hoje>{grade}</AreaDaAgenda>`: a região da visão ("Semana", "Dia", "Mês"), com o
  cabeçalho das colunas e o corpo. No Dia e na Semana, o canto de cada coluna desenha, de
  `@/entities/produtividade`, o `PercentualDoDia` nos dias antes de hoje e o `PlanejadoDoDia` (a carga) de
  hoje em diante, por isso precisa do `ProvedorProdutividade` acima (com a carga, no Dia e na Semana).
- `TELAS` (`["agenda", "analise", "categorias"]`), `Tela`, `DestinosDaGaveta`.

## Nomes acessíveis

- Gaveta: `navigation` "Gaveta de navegação" (`id="gaveta-navegacao"`, alvo do `aria-controls` do ≡, que é o
  `button` "Menu principal" com `aria-expanded`). Links "Agenda", "Análise" e "Categorias".
- O resto (cabeçalho das colunas, região da visão, seletor) é o mesmo da fase 08.

## Segmentos

- `model/`: as telas (`TELAS`, `Tela`, `DestinosDaGaveta`).
- `ui/`: os componentes. Os privados têm `_` e ficam fora do `index.ts`.
