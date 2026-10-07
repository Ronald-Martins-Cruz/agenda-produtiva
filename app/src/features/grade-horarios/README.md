# grade-horarios

O corpo das visões Dia e Semana (design §5.3): a faixa "dia inteiro" com as
tarefas sem hora e a grade de 00:00 a 24:00 com as tarefas com hora, lado a
lado quando se sobrepõem, a linha da hora atual e a rolagem inicial perto
dela. A grade só desenha o que vem de `GET /ocorrencias` (pelo
`useOcorrencias` de `@/entities/ocorrencia`): não expande repetição nem decide
regra.

## Interface pública

- `GradeHorarios({ dias })`: um dia no Dia, sete na Semana. Precisa estar
  dentro de um `ProvedorOcorrencias` (a rota o põe em volta da casca).

## Alvos para o arraste (fase 14)

- Coluna de um dia: `role="group"`, nome "Horários de <data por extenso>",
  `data-data="AAAA-MM-DD"`. A altura dela é 24 × `--altura-hora`.
- Célula da faixa: `role="group"`, nome "Dia inteiro, <data por extenso>",
  `data-data="AAAA-MM-DD"`.
- Tarefa: `<button>` com o nome "título[, hora][, concluída]". A fase 12 liga o
  clique.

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
