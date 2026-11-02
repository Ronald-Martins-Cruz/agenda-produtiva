# grade-horarios

O corpo das visões Dia e Semana (design §5.3): a faixa "dia inteiro" com as
tarefas sem hora (a com duração a mostra depois do título, "Estudar · 2 h",
`textoNaFaixa`, fase 56; o nome acessível continua o título) e a grade de 00:00 a 24:00 com as tarefas com hora, cada uma
do início ao término, lado a lado quando os blocos se cruzam, a linha da hora
atual e a rolagem inicial perto dela. A grade só desenha o que vem de
`GET /ocorrencias` (pelo `useOcorrencias` de `@/entities/ocorrencia`): não
expande repetição nem decide regra, e não calcula término para gravar.

## O bloco e a duração (fase 24)

- O bloco vai da hora ao término (`hora` e `horaFim` da ocorrência), no
  mínimo `MINUTOS_MINIMOS_BLOCO` (30 min), para caber o título, e cortado à
  meia-noite: a altura mínima não atravessa (a noite de 23:50 – 00:20 tem
  10 min desenhados). O lado a lado conta esse trecho desenhado: 14:00 – 14:10 é
  desenhada até 14:30 e fica ao lado da das 14:15 de outra categoria (da
  mesma, as duas viram o bloco agrupado).
- O texto: com pelo menos `MINUTOS_PARA_DUAS_LINHAS` (45 min, `ui/_medidas.ts`)
  desenhados, o título e o intervalo ("14:00 – 16:30") em duas linhas; abaixo,
  "título, 14:00" numa linha. O nome acessível continua "título[, hora][,
  concluída | não feita]".
- A que atravessa a meia-noite (o término menor que a hora, e diferente de
  00:00) vira dois blocos: a noite, da hora às 24:00, na coluna do dia dela, e
  a manhã, de 00:00 ao término, na coluna do dia seguinte, cada um se a
  coluna está na tela. A manhã do primeiro dia da tela vem da ocorrência da
  véspera, que a API traz antes das outras (handoff 21). As duas mostram o
  intervalo inteiro ("23:00 – 07:00") e entram no lado a lado da coluna
  delas. A manhã não se arrasta (o ponteiro é o de clique); o clique, nas
  duas, abre os detalhes.

## O bloco agrupado (ajuste da v2.1)

- `separarPorDia(ocorrencias, buscar)` junta num bloco só as tarefas da mesma
  categoria de topo (`buscar(categoriaId)?.paiId ?? categoriaId`, com o
  `buscar` de `useCategorias`) cujos trechos desenhados se cruzam sem que os
  horários coincidam: no horário, uma termina antes de a outra começar, ou
  quando ela começa (`gruposQueSeJuntam`, em `model/grupos.ts`, em cadeia).
  As partes da que atravessa a meia-noite não se juntam. O `Bloco` passa a
  ser `BlocoDeTarefa` (`tipo: "tarefa"`) ou `BlocoAgrupado` (`tipo:
  "grupo"`, com as `ocorrencias` na ordem do início, a `hora` da primeira e
  o `horaFim` da que termina por último), e o grupo entra no lado a lado
  como um bloco, do início da primeira ao fim do desenho que vai mais longe.
- O bloco (`ui/_BlocoDoGrupo.tsx`): `<button>` com o nome "Alongar +
  Vitaminas, 06:00" (`nomeDoGrupo`), sem ícone e sem arraste (o `pointerdown`
  vai a `arraste.aoPressionarSemArrastar`, como na manhã). O texto
  (`_TextoDoGrupo.tsx`) liga os títulos por " + ", cada um riscado na
  concluída, com o ✕ antes na "Não fiz" e esmaecido enquanto é arrastado; e
  segue a regra das duas linhas, com o intervalo do grupo. A cor: esmaecida
  quando todas estão concluídas, em contorno quando todas são "Não fiz".
- O clique abre o popover (`_ConteudoDoGrupo.tsx`), um `dialog` com o mesmo
  nome do bloco, à direita dele: o intervalo, o "Fechar" e uma linha por
  tarefa (`_TarefaDoGrupo.tsx`, o botão "título, hora" com o ícone). O ícone
  alterna a situação com o popover aberto; o clique abre os detalhes, com
  `ancora` = o retângulo do bloco agrupado (o popover do grupo fecha quando
  eles abrem); e, com o mouse, o arraste move a tarefa, fechando o popover
  quando começa (`aoComecar`). Com o dedo, a linha não se arrasta (fase 44):
  o `_TarefaDoGrupo.tsx` manda o `pointerdown` de toque ao
  `aoPressionarSemArrastar`, como a manhã. No compacto, a janela é uma folha pela base: quem escolhe é
  o `PopoverOuFolha` de `shared/ui` (fase 42), com o botão do bloco como
  `gatilho`.

## A cor (fase 28)

O bloco com hora (as duas partes da que atravessa a meia-noite) e a tarefa da
faixa "dia inteiro" têm o fundo e o texto da categoria da tarefa, por
`useCorDaTarefa(ocorrencia)` de `@/entities/categoria`, em `style` (a cor vem
da API; não há classe por cor). A concluída fica riscada, com a cor
esmaecida. A "Não fiz" (fase 34) fica em contorno, sem riscado
(`ui/_contorno.ts`): a borda na cor da categoria (`borderColor`, o `fundo`
de `useCorDaTarefa`), o fundo da grade (`bg-background`, que cobre as linhas
das horas) e o texto do tema (`text-foreground`), com o ✕ (`MarcaNaoFiz` de
`@/entities/ocorrencia`, `data-testid="marca-nao-fiz"`) como ícone. O
fantasma da criação continua na cor neutra (`bg-tarefa`): ele não
espera a escolha da categoria.

## O ícone (ajuste da v2.1)

O ícone antes do título, no bloco (nas duas partes da meia-noite) e na
faixa, é o `AlternadorDaSituacao` de `@/entities/ocorrencia`: o círculo vazio
na pendente (`data-testid="icone-pendente"`), o círculo com o ✓ na concluída
(`icone-concluida`) e o ✕ na "Não fiz". Com `aoAlternarSituacao`, ele é um
botão dentro do da tarefa ("Concluir", "Marcar como não feita" ou "Marcar
como pendente"): o clique chama `aoAlternarSituacao(ocorrencia)` e não sobe,
e o `pointerdown` sobe (arrastar pelo ícone move a tarefa).

## O compacto (fase 41)

- A calha das horas (`w-calha`) encolhe sozinha abaixo de 1024 px: o
  `--largura-calha` do `index.css` muda no `@variant max-largo`.
- Na Semana compacta (`useLayoutCompacto()` e mais de um dia), os blocos e as
  tarefas da faixa ficam sem o ícone (`semIcone`, da `GradeHorarios` até o
  `BlocoTarefa` e a `TarefaDiaInteiro`); o bloco agrupado já não tinha.
- Com o dedo (`pointer-coarse:`, o tipo do ponteiro, não a largura), o ícone
  tem a área de toque maior que o desenho (o `AlternadorDaSituacao`); a
  `TarefaDiaInteiro` e a `TarefaDoGrupo` a cortam com
  `pointer-coarse:overflow-hidden` (o bloco já cortava), para ela não cobrir a
  tarefa vizinha.
- O toque arrasta pelo toque longo (fase 44), e quem decide é a feature de
  mover (`pointerType` "touch"): a grade manda o `pointerdown` dos blocos e
  das tarefas da faixa ao `aoPressionar`, e o da manhã e do bloco agrupado ao
  `aoPressionarSemArrastar`, com o mouse e com o dedo. A exceção é a linha da
  janela do grupo: com o dedo, ela vai ao `aoPressionarSemArrastar` (não se
  arrasta no toque). A grade pergunta `pointerType === "touch"` direto ali,
  porque uma feature não importa o `ehToque` da outra.

## Interface pública

- `GradeHorarios({ dias, rascunho?, aoAbrirTarefa?, aoAlternarSituacao?, aoClicarHorario?, arraste? })`: um
  dia no Dia, sete na Semana. Precisa estar dentro de um `ProvedorOcorrencias`
  (a rota o põe em volta da casca) e de um `ProvedorCategorias` (o
  `App.tsx`), que dá a cor e a categoria de topo do bloco agrupado.
- Encaixes da fase 12 (a rota liga às features de criação e de detalhes):
  - `aoAbrirTarefa(ocorrencia, ancora: DOMRect)`: o clique numa tarefa (faixa
    ou bloco); `ancora` é o retângulo dela na hora do clique;
  - `aoAlternarSituacao(ocorrencia)` (ajuste da v2.1, a rota liga à feature
    `alternar-situacao`): o clique no ícone de uma tarefa;
  - `aoClicarHorario({ data, hora }, ancora)`: o clique num horário vazio da
    coluna, com `hora` no começo do trecho de `MINUTOS_TRECHO_CLIQUE` (30 min)
    clicado (`minutoNaColuna` + `inicioDoTrecho`, em `model/horario.ts`) e
    `ancora` = esse trecho na tela (de `MINUTOS_TRECHO_CLIQUE`; o popover se
    ancora pelo topo); ou no espaço livre da célula da faixa, com
    `hora: null` e `ancora` = a célula;
  - `rascunho` (`Rascunho` de `@/entities/tarefa`): a tarefa sendo criada. Com
    hora, o bloco fantasma na coluna do dia, por cima das tarefas e na largura
    toda, da hora até o término digitado (`rascunho.horaFim`; com ele
    incompleto, `DURACAO_PADRAO_MINUTOS` depois), continuando na manhã do dia
    seguinte se passa da meia-noite (`trechoDoFantasma`, em
    `model/fantasma.ts`), com o texto do bloco de verdade (título e intervalo
    em duas linhas a partir de `MINUTOS_PARA_DUAS_LINHAS`); sem hora, uma
    linha na célula da faixa. Os dois são
    `img` "Nova tarefa: <título ou (Sem título)>[, hora]" e não recebem
    clique.

## Arraste (fase 14)

- `arraste` (`EncaixeArraste`, a mesma forma do de `@/features/mover-tarefa`;
  a rota liga): o `pointerdown` das tarefas vai a `arraste.aoPressionar`, a
  tarefa `arraste.arrastada` fica esmaecida, e a grade desenha
  `arraste.exibir(ocorrencias)` (a solta já no destino, enquanto a API
  responde).
- Zonas de soltar:
  - coluna de um dia: `role="group"`, nome "Horários de <data por extenso>",
    `data-alvo-arraste="grade"`, `data-data="AAAA-MM-DD"`. A altura dela é 24
    × `--altura-hora`;
  - célula da faixa: `role="group"`, nome "Dia inteiro, <data por extenso>",
    `data-alvo-arraste="faixa"`, `data-data="AAAA-MM-DD"`.
- Tarefa: `<button>` com o nome "título[, hora][, concluída | não feita]". O clique abre
  os detalhes (fase 12); depois de um arraste, o clique é engolido pela
  feature de mover. A manhã de uma tarefa que atravessa a meia-noite chama
  `arraste.aoPressionarSemArrastar` no lugar de `arraste.aoPressionar`: não
  arrasta, e andar e soltar não abre a criação (o clique é engolido). Enquanto a tarefa é arrastada, as duas partes ficam
  esmaecidas (mesma chave).

## Medidas

- `--altura-hora` (3rem, em `index.css`): tudo o que é vertical deriva dela,
  por `alturaDosMinutos` (`ui/_medidas.ts`).
- `MINUTOS_MINIMOS_BLOCO`, `DURACAO_PADRAO_MINUTOS`, `LINHAS_FAIXA_RECOLHIDA`
  e `MINUTOS_ACIMA_NA_ROLAGEM` em `@/shared/config/constantes`;
  `MINUTOS_PARA_DUAS_LINHAS` em `ui/_medidas.ts` (é medida do texto, não
  regra).

## Segmentos

- `model/`: puro, sem React. `disporLadoALado` (o algoritmo de colunas),
  `gruposQueSeJuntam` (o bloco agrupado),
  `divisaoDaFaixa` e `faixaTransborda` (o "+N mais"), `separarPorDia`,
  `partesDoHorario` (a noite e a manhã), `intervaloDesenhado` (a altura
  mínima), `trechoDoFantasma` e `rolagemInicial`.
- `ui/`: os componentes e `useRolagemInicial`. A hora da linha vem do
  `useAgora` de `@/shared/hooks` (fase 17), o mesmo relógio do "hoje" da rota.
