# casca

A moldura comum da Agenda, do Backlog, da Análise e de Categorias (design §5.2): cabeçalho, gaveta de navegação e o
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
- `<NaGaveta>`: o mesmo, na gaveta, abaixo dos links (na Agenda, o painel Produtividade). No compacto, só
  monta quando a folha abre.
- `<TituloDaTela>`: o `h1` de uma tela no cabeçalho, no tamanho do título do período (vai no `NoCabecalho`).
- `<ControlesDaAgenda visao data hoje produtividade?>`: Hoje, ‹ ›, o título do período, o indicador
  (`produtividade`) e o seletor Dia / Semana. A navegação empilha no histórico com
  `navigate(caminhoDaVisao(...))`. No compacto, o título é o curto.
- `<AreaDaAgenda visao data hoje>{grade}</AreaDaAgenda>`: a região da visão ("Semana", "Dia"), com o
  cabeçalho das colunas e o corpo. No Dia e na Semana, o canto de cada coluna desenha, de
  `@/entities/produtividade`, o `PercentualDoDia` nos dias antes de hoje e o `PlanejadoDoDia` (a carga) de
  hoje em diante, por isso precisa do `ProvedorProdutividade` acima (com a carga, no Dia e na Semana). Na
  Semana compacta (fase 41), o número é menor e o canto desce para baixo dele, só com o % ou os pontos.
- `TELAS` (`["agenda", "backlog", "metas", "analise", "categorias"]`, a ordem dos links da gaveta; as Metas,
  com o ícone `Target`, desde a fase 59), `Tela`, `DestinosDaGaveta`.

## Os dois layouts (fase 39)

De `LARGURA_LAYOUT_LARGO_PX` (1024 px) em diante, o largo, como sempre foi. Abaixo, o compacto (o celular):
o comportamento vem do `useLayoutCompacto()` (`@/shared/hooks`), e a arrumação, dos variantes `largo:` e
`max-largo:` do Tailwind (`--breakpoint-largo`, no `index.css`), que olham a mesma largura.

- **Cabeçalho em duas linhas.** O ícone e o nome "Agenda" saem; o espaço do `NoCabecalho` some
  (`max-largo:contents`) e cada controle da tela vira um item do próprio cabeçalho, que quebra em duas
  linhas (`flex-wrap`). Cada controle diz a linha pelo `order`: **`max-largo:order-1`** na primeira (com o ≡
  e o avatar, que fica à direita), **`max-largo:order-3`** na segunda; um item de largura inteira
  (`order-2`, `basis-full`) força a quebra. Sem `order`, o controle fica na primeira linha, logo depois do
  ≡. Um grupo (um `div` com vários controles) usa `max-largo:contents` para os filhos dizerem a linha um a
  um; um componente que não recebe `className` vai num `div` com `contents max-largo:order-3
  max-largo:flex`. O `TituloDaTela` já fica na primeira linha, menor (`text-lg`), e é quem cede quando
  ela não cabe: a primeira linha nunca quebra. A quebra do `flex-wrap` usa a largura natural de cada item,
  então o título entra com `basis-0` (a largura do texto não conta para a quebra), cresce só até o texto
  (`grow`, `max-w-max`) e, se não couber, corta com reticências; o ≡, o indicador e o avatar ficam
  nela, e o texto inteiro continua no DOM. O `h1` da Análise (`_NavegacaoDaAnalise`) tem as mesmas
  classes. Sem nada na segunda linha (Categorias), o cabeçalho tem uma só.
- **O título curto:** o `ControlesDaAgenda` usa o `tituloCurtoDoPeriodo` (`@/entities/visao`) no
  compacto.
- **A gaveta é uma folha** (`_GavetaCompacta.tsx`, o `Sheet` do shadcn pela esquerda, modal, com o fundo
  escurecido): `dialog` "Agenda", fechada por padrão, e fora do DOM quando fechada. No topo, o ≡ e a marca,
  no mesmo lugar dos do cabeçalho; o ≡ dela (também "Menu principal", `aria-expanded="true"`,
  `aria-controls="gaveta-navegacao"`) a fecha. Tocar num link, no fundo ou Esc também. Dentro, a mesma
  `Gaveta` (o `navigation` com o mesmo `id` e o mesmo nome). Aberta, a folha esconde o resto da página da
  árvore de acessibilidade (o Radix põe `aria-hidden` nele).
- **Os dois estados são separados:** a gaveta do largo começa aberta, a folha começa fechada, e cruzar a
  largura não leva um para o outro; sair do compacto fecha a folha.
- **O painel** ocupa a largura toda, sem margens nem cantos (as margens e o `rounded-painel` são `largo:`).

## Nomes acessíveis

- Gaveta: `navigation` "Gaveta de navegação" (`id="gaveta-navegacao"`, alvo do `aria-controls` do ≡, que é o
  `button` "Menu principal" com `aria-expanded`). Links "Agenda", "Backlog", "Análise" e "Categorias".
- O resto (cabeçalho das colunas, região da visão, seletor) é o mesmo da fase 08.

## Segmentos

- `model/`: as telas (`TELAS`, `Tela`, `DestinosDaGaveta`).
- `ui/`: os componentes. Os privados têm `_` e ficam fora do `index.ts`.
