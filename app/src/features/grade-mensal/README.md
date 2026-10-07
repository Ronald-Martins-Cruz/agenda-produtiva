# grade-mensal

O corpo da visão Mês (design §5.4): 5 ou 6 semanas, de domingo a sábado, com
os dias dos meses vizinhos esmaecidos e hoje destacado. Em cada dia, as
tarefas numa linha cada, na ordem da API (primeiro as sem hora, depois por
hora); as com hora mostram a hora antes do título, e as concluídas ficam
riscadas. Quando não cabem todas, a última linha é "+N mais", que abre um
popover com o dia inteiro. O número do dia abre a visão Dia. A grade só
desenha o que vem de `GET /ocorrencias` (pelo `useOcorrencias` de
`@/entities/ocorrencia`).

## Interface pública

- `GradeMensal({ data, hoje, rascunho?, aoAbrirTarefa?, aoClicarDia? })`: precisa estar dentro de um
  `ProvedorOcorrencias` **e** de um `ProvedorProdutividade` (`@/entities/produtividade`): cada
  célula desenha o `PercentualDoDia`, em `absolute` no canto da faixa do número (fora do fluxo, para
  não mudar o N do "+N mais").
- Encaixes da fase 12 (a rota liga às features de criação e de detalhes):
  - `aoAbrirTarefa(ocorrencia, ancora: DOMRect)`: o clique numa tarefa, na célula ou no popover
    do dia; `ancora` é o retângulo da tarefa na hora do clique;
  - `aoClicarDia({ data, hora: null }, ancora)`: o clique no espaço livre da célula (fora do
    número, das tarefas e do "+N mais"; o que vem do popover do dia, por portal, não conta);
    `ancora` é a célula;
  - `rascunho` (`Rascunho` de `@/entities/tarefa`): a tarefa sendo criada, desenhada como a
    linha fantasma no topo da célula do dia dela (`img` "Nova tarefa: <título>[, hora]"). Ela
    conta como uma linha no "+N mais".
- `periodoDaGrade(data)`: o `Periodo` que a grade mostra (o primeiro e o
  último dia, inclusive os dos meses vizinhos). É o que a rota carrega no Mês.

## Alvos para o arraste (fase 14)

- Célula de um dia: `role="group"`, nome "<data por extenso>" (ex.: "segunda-feira,
  12 de outubro de 2026"), `data-data="AAAA-MM-DD"`; a de hoje tem
  `aria-current="date"`. As células ficam dentro do grupo "Dias do mês".
- Tarefa: `<button>` com o nome "título[, hora][, concluída]". O clique abre os
  detalhes (fase 12, `aoAbrirTarefa`).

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
