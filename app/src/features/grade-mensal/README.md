# grade-mensal

O corpo da visão Mês (design §5.4): 5 ou 6 semanas, de domingo a sábado, com
os dias dos meses vizinhos esmaecidos e hoje destacado. Em cada dia, as
tarefas numa linha cada, na ordem da API (primeiro as sem hora, depois por
hora); as sem hora num bloco com o fundo e o texto da categoria, e as com
hora sem fundo, com um ponto da cor e a hora antes do título, como no Google
(a cor por `useCorDaTarefa` de `@/entities/categoria`). As concluídas ficam
riscadas, com a cor esmaecida. A "Não fiz" (fase 34) fica sem riscado, com o
✕ (`MarcaNaoFiz` de `@/entities/ocorrencia`) antes do título: a sem hora em
contorno (a borda na cor, sem fundo, com o texto do tema), e a com hora com o
ponto vazado (só a borda na cor) e o ✕ entre a hora e o título
(`_MarcadorDaLinha`). O ícone da sem hora é o `AlternadorDaSituacao` de
`@/entities/ocorrencia` (ajuste da v2.1): o círculo vazio na pendente, o
círculo com o ✓ na concluída e o ✕ na "Não fiz"; com `aoAlternarSituacao`,
o clique nele alterna a situação, também no popover do "+N mais", que
continua aberto. A com hora fica com o ponto, sem o ícone. Quando não cabem todas, a última linha é "+N mais", que abre um
popover com o dia inteiro. O número do dia abre a visão Dia. A grade só
desenha o que vem de `GET /ocorrencias` (pelo `useOcorrencias` de
`@/entities/ocorrencia`).

## Interface pública

- `GradeMensal({ data, hoje, rascunho?, aoAbrirTarefa?, aoAlternarSituacao?, aoClicarDia?, arraste? })`: precisa estar dentro de um
  `ProvedorOcorrencias` **e** de um `ProvedorProdutividade` (`@/entities/produtividade`): cada
  célula desenha o `PercentualDoDia`, em `absolute` no canto da faixa do número (fora do fluxo, para
  não mudar o N do "+N mais").
- Encaixes da fase 12 (a rota liga às features de criação e de detalhes):
  - `aoAbrirTarefa(ocorrencia, ancora: DOMRect)`: o clique numa tarefa, na célula ou no popover
    do dia; `ancora` é o retângulo da tarefa na hora do clique;
  - `aoAlternarSituacao(ocorrencia)` (ajuste da v2.1, a rota liga à feature
    `alternar-situacao`): o clique no ícone de uma tarefa sem hora, na célula
    ou no popover do dia (um botão dentro do da tarefa, "Concluir", "Marcar
    como não feita" ou "Marcar como pendente");
  - `aoClicarDia({ data, hora: null }, ancora)`: o clique no espaço livre da célula (fora do
    número, das tarefas e do "+N mais"; o que vem do popover do dia, por portal, não conta);
    `ancora` é a célula;
  - `rascunho` (`Rascunho` de `@/entities/tarefa`): a tarefa sendo criada, desenhada como a
    linha fantasma no topo da célula do dia dela (`img` "Nova tarefa: <título>[, hora]"). Ela
    conta como uma linha no "+N mais".
- `periodoDaGrade(data)`: o `Periodo` que a grade mostra (o primeiro e o
  último dia, inclusive os dos meses vizinhos). É o que a rota carrega no Mês.

## Arraste (fase 14)

- `arraste` (`EncaixeArraste`, a mesma forma do de `@/features/mover-tarefa`;
  a rota liga): o `pointerdown` das tarefas (na célula e no popover do dia)
  vai a `arraste.aoPressionar`, a tarefa `arraste.arrastada` fica esmaecida,
  e a grade desenha `arraste.exibir(ocorrencias)`. Uma tarefa do popover do
  "+N mais" passa `aoComecar`, que fecha o popover quando o arraste começa
  (aberto, ele cobriria as células).
- Zona de soltar: a célula de um dia, `role="group"`, nome "<data por
  extenso>" (ex.: "segunda-feira, 12 de outubro de 2026"),
  `data-alvo-arraste="mes"`, `data-data="AAAA-MM-DD"`; a de hoje tem
  `aria-current="date"`. As células ficam dentro do grupo "Dias do mês".
  No popover do "+N mais", o número do dia de hoje também tem
  `aria-current="date"` (fase 28).
- O ponto da cor da tarefa com hora: `data-testid="ponto-da-cor"`, dentro do
  botão da tarefa (é decorativo, sem papel). O ✕ da "Não fiz":
  `data-testid="marca-nao-fiz"`.
- Tarefa: `<button>` com o nome "título[, hora][, concluída | não feita]". O clique abre os
  detalhes (fase 12, `aoAbrirTarefa`); depois de um arraste, o clique é
  engolido pela feature de mover.

## O "+N mais"

Cada célula mede a altura real da lista (abaixo do número) com um
`ResizeObserver` (`ui/_useAltura.ts`). Cabem `linhasQueCabem(altura, 22, 2)`
linhas (`floor((altura + 2) / (22 + 2))`, com as medidas de `ui/_medidas.ts`);
se o dia tem mais tarefas do que isso, aparecem `linhas − 1` e "+N mais" na
última linha (`divisaoDaCelula`). O popover (`ui/_PopoverDia.tsx`) é um
`dialog` com o nome da data por extenso, ancorado no topo da célula.

## Segmentos

- `model/`: puro, sem React. `semanasDaGrade`, `periodoDaGrade`,
  `agruparPorDia`, `linhasQueCabem` e `divisaoDaCelula`.
- `ui/`: os componentes, `useAltura` (o `ResizeObserver`) e `useAbrirDia`.
