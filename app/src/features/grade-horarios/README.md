# grade-horarios

O corpo das visões Dia e Semana (design §5.3): a faixa "dia inteiro" com as
tarefas sem hora e a grade de 00:00 a 24:00 com as tarefas com hora, lado a
lado quando se sobrepõem, a linha da hora atual e a rolagem inicial perto
dela. A grade só desenha o que vem de `GET /ocorrencias` (pelo
`useOcorrencias` de `@/entities/ocorrencia`): não expande repetição nem decide
regra.

## Interface pública

- `GradeHorarios({ dias, rascunho?, aoAbrirTarefa?, aoClicarHorario? })`: um
  dia no Dia, sete na Semana. Precisa estar dentro de um `ProvedorOcorrencias`
  (a rota o põe em volta da casca).
- Encaixes da fase 12 (a rota liga às features de criação e de detalhes):
  - `aoAbrirTarefa(ocorrencia, ancora: DOMRect)`: o clique numa tarefa (faixa
    ou bloco); `ancora` é o retângulo dela na hora do clique;
  - `aoClicarHorario({ data, hora }, ancora)`: o clique num horário vazio da
    coluna, com `hora` no começo do trecho de `MINUTOS_TRECHO_CLIQUE` (30 min)
    clicado (`minutoNaColuna` + `inicioDoTrecho`, em `model/horario.ts`) e
    `ancora` = esse trecho na tela; ou no espaço livre da célula da faixa, com
    `hora: null` e `ancora` = a célula;
  - `rascunho` (`Rascunho` de `@/entities/tarefa`): a tarefa sendo criada. Com
    hora, o bloco fantasma na coluna do dia, por cima das tarefas e na largura
    toda; sem hora, uma linha na célula da faixa. Os dois são `img` "Nova
    tarefa: <título ou (Sem título)>[, hora]" e não recebem clique.

## Alvos para o arraste (fase 14)

- Coluna de um dia: `role="group"`, nome "Horários de <data por extenso>",
  `data-data="AAAA-MM-DD"`. A altura dela é 24 × `--altura-hora`.
- Célula da faixa: `role="group"`, nome "Dia inteiro, <data por extenso>",
  `data-data="AAAA-MM-DD"`.
- Tarefa: `<button>` com o nome "título[, hora][, concluída]". O clique abre
  os detalhes (fase 12).

## Medidas

- `--altura-hora` (3rem, em `index.css`): tudo o que é vertical deriva dela,
  por `alturaDosMinutos` (`ui/_medidas.ts`).
- `MINUTOS_BLOCO_TAREFA`, `LINHAS_FAIXA_RECOLHIDA` e
  `MINUTOS_ACIMA_NA_ROLAGEM` em `@/shared/config/constantes`.

## Segmentos

- `model/`: puro, sem React. `disporLadoALado` (o algoritmo de colunas),
  `divisaoDaFaixa` e `faixaTransborda` (o "+N mais"), `separarPorDia`,
  `intervaloDoBloco` e `rolagemInicial`.
- `ui/`: os componentes, `useAgora` (relê a hora a cada minuto, por
  `setInterval`) e `useRolagemInicial`.
