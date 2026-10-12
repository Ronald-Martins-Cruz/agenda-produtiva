# Handoff 10: Visão Mês

Estado: **completa**. Os cinco comandos passam na vaga 3: api `check:static` (Semgrep, 0 achados, com os
arquivos novos no índice) e `test`, app `typecheck`, `typecheck:e2e`, `lint` (0 erros; os 2 avisos de
antes, nos vendorizados do shadcn) e `test:e2e` (46: os 38 de antes, 7 novos e o setup). A API e a massa não
mudaram nesta fase. Depois da revisão, o subcoordenador trouxe o branch para a `main` com a fase 06
(`48b6fbd`, fast-forward), e a API passou a ter 20 arquivos e 497 testes. O spec novo e o
`area-principal.spec.ts` rodaram três vezes seguidas (`--repeat-each=3`): 31 de 31. Depois do ajuste da
revisão (ver "Ajuste da revisão"), o `grade-mensal.spec.ts` rodou de novo com `--repeat-each=3`.

## O que ficou pronto

A visão Mês mostra 5 ou 6 semanas de domingo a sábado, com os dias dos meses vizinhos esmaecidos, hoje
destacado e o número do dia levando ao Dia. Cada dia lista as tarefas na ordem da API, uma por linha: as com
hora mostram a hora antes do título, e as concluídas aparecem riscadas. Quando não cabem, a última linha
vira "+N mais", com o N calculado ao vivo pela altura real da célula. O "+N mais" abre um popover com o dia
inteiro, que fecha com Esc, com clique fora e com o Fechar. No Mês, o período carregado é a grade inteira.

## Contratos para as próximas fases

### `@/features/grade-mensal`

- `GradeMensal({ data, hoje })`: o corpo do Mês. Precisa estar dentro do `ProvedorOcorrencias`.
- `periodoDaGrade(data): Periodo`: do primeiro ao último dia da grade, contando os dos meses vizinhos.

### Rota (`routes/agenda/RotaAgenda.tsx`)

```tsx
const periodo = visao === "mes" ? periodoDaGrade(data) : periodoDaVisao(visao, data);
<ProvedorOcorrencias de={periodo.inicio} ate={periodo.fim}>
  <Casca …>
    {visao === "mes" ? <GradeMensal data={data} hoje={dataDeHoje} /> : <GradeHorarios … />}
  </Casca>
</ProvedorOcorrencias>
```

- **Para a fase 11:** no Mês, o provedor carrega a **grade** (outubro de 2026 vai de 2026-09-27 a
  2026-10-31). A produtividade do mês tem de usar `periodoDaVisao("mes", data)`, que continua devolvendo o
  dia 1 até o último dia, e não o `de`/`ate` do provedor. O destaque do minicalendário também segue com
  `periodoDaVisao`.
- O `recarregar` não mudou: é o mesmo ponto único, e no Mês recarrega a grade inteira.

### Estrutura e nomes acessíveis (alvos das fases 12 e 14)

| Elemento | Papel e nome | Atributos |
|---|---|---|
| Grade | `group` "Dias do mês" | `grid-cols-7`, linhas `repeat(5 ou 6, minmax(0, 1fr))`, altura toda da área |
| Célula | `group` "segunda-feira, 12 de outubro de 2026" | `data-data="2026-10-12"`; a de hoje tem `aria-current="date"`; `relative` |
| Número do dia | `button` "Abrir o dia <data por extenso>" | navega para `/dia/…` (empilha) |
| Tarefa | `button` "título[, hora][, concluída]" (o mesmo formato do Dia e da Semana) | sem `onClick`: **a fase 12 liga o clique** |
| "+N mais" | `button` com o texto "+2 mais" | gatilho do popover (`aria-haspopup="dialog"`, `aria-expanded`) |
| Popover do dia | `dialog` "segunda-feira, 12 de outubro de 2026" | portal no `body`; dia da semana, número ("Abrir o dia …"), `button` "Fechar" e todas as tarefas |

- **Fase 12 (clicar num dia para criar):** a célula não tem clique. O lugar livre é a própria célula,
  fora do número, das tarefas e do "+N mais".
- **Fase 14 (arrastar no Mês):** o alvo é a célula (`data-data`). As tarefas do popover também são
  `TarefaMes` e ficam no portal, fora da grade.
- O cabeçalho DOM … SÁB continua sendo o da casca (`_CabecalhoColunas`, `role="columnheader"` "domingo"
  etc.). O `area-principal.spec.ts` passa sem alteração.

### Como o N do "+N mais" é calculado

1. Cada célula mede, com um `ResizeObserver` (`ui/_useAltura.ts`), a altura do conteúdo da **lista**, a
   área abaixo do número (`flex-1 min-h-0 overflow-hidden`). Ela muda com a janela e com o número de
   semanas. Até a primeira medida, a lista mostra todas as tarefas (cortadas pelo `overflow`).
2. `linhasQueCabem(altura, 22, 2) = max(0, floor((altura + 2) / (22 + 2)))`, com a linha de 22 px e o
   espaço de 2 px entre linhas (`ui/_medidas.ts`: `ALTURA_DA_LINHA_PX`, `ESPACO_ENTRE_LINHAS_PX`). Os
   componentes aplicam essas medidas por `style`, em px, e por isso a conta e a tela não se desencontram
   nem com outro tamanho de fonte.
3. `divisaoDaCelula(total, linhas)`: se `total <= linhas`, aparecem todas. Senão aparecem `linhas − 1`, e
   a última linha é "+N mais", com `N = total − (linhas − 1)`. Se não cabe nenhuma linha, sobra só o "+N
   mais" (cortado).

As duas funções são puras e ficam em `model/celula.ts`.

### Medidas da célula

Na vertical, a célula tem a borda de baixo (1 px), o `pt-1` (4 px), o número (24 px, `size-6`), 2 px de
espaço, a lista e o `pb-1` (4 px). Logo, **lista = célula − 35 px** (na última semana, sem a borda de baixo,
−34 px). Na horizontal, a última coluna não tem borda à direita.

Medido com 1440 px de largura (a célula tem 166,9 px de largura):

| Janela | Semanas | Célula | Lista | Linhas | 12/10/2026 (6 tarefas) | 11/08/2026 (4 tarefas) |
|---|---|---|---|---|---|---|
| 1440 × 900 | 5 | 157,30 | 122,30 | 5 | 4 tarefas + "+2 mais" | |
| 1440 × 900 | 6 | 131,08 | 96,08 | 4 | | as 4 |
| 1440 × 700 | 5 | 117,30 | 82,30 | 3 | 2 tarefas + "+4 mais" | |
| 1440 × 700 | 6 | 97,75 | 62,75 | 2 | | 1 tarefa + "+3 mais" |
| 1440 × 1100 | 5 | 197,30 | 162,30 | 6 | as 6 | |
| 1440 × 1100 | 6 | 164,42 | 129,42 | 5 | | as 4 |

Altura da área (a 900 px): 900 − 64 (cabeçalho) − 16 (margem de baixo da `main`) − 33,5 (linha DOM … SÁB) =
786,5 px, dividida pelas semanas.

### Visual

- O número do dia fica num círculo de 24 px. Hoje usa `bg-hoje text-hoje-foreground`; os vizinhos usam
  `text-muted-foreground`, como no minicalendário.
- A tarefa sem hora é um bloco preenchido, como na faixa da fase 09 (`bg-tarefa`; concluída,
  `bg-tarefa-concluida`), com o `CircleCheck`. A com hora fica sem fundo: o `CircleCheck` em `text-tarefa`,
  a hora e o título (concluída, em `text-muted-foreground`). As concluídas levam `line-through`. O título
  longo é cortado com reticências.
- O popover usa `w-56`, `rounded-2xl` e `shadow-popover`, e a altura máxima é a disponível
  (`--radix-popover-content-available-height`), com rolagem. Ele se ancora num `span` de altura zero no
  topo da célula (`side="bottom"`, `align="center"`, `sideOffset={0}`) e por isso cobre a célula, como no
  Google. Perto do fim da tela, o Radix o vira para cima.
- Não há tokens novos, e `index.css` não mudou.

### Page object e suporte (`app/spec/e2e/suporte/`)

- `GradeMensal`: `main`, `grade` (grupo "Dias do mês"), `celulas`, `celulaDeHoje`, `popover` (qualquer
  `dialog`), `celula(dia)`, `numeroDoDia(onde, dia)` (na célula ou no popover), `tarefa(onde, titulo)`
  (nome que começa pelo título), `tarefasEm(onde)` (sem o "+N mais", o número e o Fechar), `mais(onde)`,
  `popoverDoDia(dia)`, `fechar(popover)`, `caixa(locator)`, `traco(locator)` e `contrasteDoNumero(dia)`
  (contraste WCAG entre o número e o fundo da `main`; o vizinho esmaecido tem contraste menor, nos dois
  temas). Os dias vão por extenso.
- `cor.ts` ganhou `contraste(corA, corB)`.
- No spec, `esperarNomes(lista, nomes)` confere os nomes acessíveis em ordem (o `toHaveAccessibleName` não
  aceita lista) e `esperarNCerto(grade, celula, total)` confere o "+N mais" pela geometria: tudo cabe na
  **lista** da célula, e mais um passo de linha depois do "+N mais" já passaria do fim dela.
- `GradeMensal.listaDoDia(celula)`: a lista de tarefas da célula, a área medida pelo "+N mais". Como não
  tem papel semântico, é encontrada por `data-testid="tarefas-do-dia"` (no `_CelulaDia.tsx`), o mesmo
  recurso do `data-testid="casca"`. A lista termina 5 px antes da célula (o `pb-1` e a borda).

## TDD (etapa vermelha por comportamento)

Antes do código, os 7 cenários falharam porque a grade não existia: a contagem de células deu
`Expected: 35/42, Received: 0` (`waiting for … group 'Dias do mês' … group`), as tarefas de 30/09 não
apareceram, o "+N mais" deu `Expected: 1, Received: 0` e o clique em "Abrir o dia quinta-feira, 15 de
outubro de 2026" estourou o tempo. Os 7 passaram no primeiro incremento. Confirmei cada um com uma mutação,
desfeita depois:

- **Vizinhos esmaecidos:** com o número dos vizinhos em `text-foreground`, `Expected: < 16.48, Received:
  16.48` (outubro e agosto).
- **Hoje destacado:** sem o `bg-hoje`, `Expected: not "rgba(0, 0, 0, 0)"`.
- **5 semanas, mínimo de 5:** com `gradeDoMes(data, 6)`, `Expected: 35, Received: 42` (outubro e
  fevereiro). Com `gradeDoMes(data, 4)`, fevereiro deu `Received: 28`.
- **Carregar a grade inteira:** com `periodoDaVisao` no Mês, a célula de 30/09 ficou sem "Ultima de
  setembro".
- **Hora antes do título:** com a hora depois, `Expected: "14:00 D", Received: "D 14:00"`.
- **Riscadas:** sem o `line-through`, `Received string: "none"`.
- **N certo:** sem o `− 1` (o "+N mais" numa linha a mais), `Expected: <= 569.39, Received: 584.09`
  (passou do fim da célula). Com 6 semanas, `Expected: 2, Received: 3`. Depois do ajuste da revisão, a
  mesma mutação falhou contra a lista: `Expected: <= 564.39, Received: 584.09`.
- **N ao vivo:** com o `ResizeObserver` desligado depois da primeira medida, `Expected: not "+2 mais"`
  depois de mudar a janela.
- **Esc, clique fora e Fechar:** com `onEscapeKeyDown`, `onPointerDownOutside` ou o Fechar anulados, o
  `dialog` continuou aberto (`Expected: 0, Received: 1`). Cada mutação rodou separada.
- **Número do dia leva ao Dia:** sem o `onClick`, na célula e no popover, a URL ficou em
  `/mes/2026/10/6`.

## Ajuste da revisão

- **`esperarNCerto` media contra o fim da célula.** A régua certa é o fim da lista, que fica 5 px antes
  (o `pb-1` e a borda de baixo). Com a altura da lista em `[24L + 17, 24L + 22)`, o teste falharia mesmo
  com a implementação certa. Isso não acontece com as janelas de hoje, mas pode acontecer se a fase 11
  mexer na célula. Agora as duas condições (o "+N mais" cabe e mais uma linha não caberia) usam o fim da
  lista (`listaDoDia`). Os N fixos ficaram iguais (2 a 900 px, 4 a 700 px, nenhum a 1100 px). A mutação
  "sem o `− 1`" continua sendo pega (ver TDD).
- **Código de produção:** só o `data-testid="tarefas-do-dia"` na lista, em `_CelulaDia.tsx`.

## Decisões que tomei

- **Massa sem mudança:** a segunda 12/10/2026 já é um dia cheio (Zeta, Água nas plantas 08:00, Alfa 08:00,
  Beta 08:00, Repetido 08:30 ×2). Com 1440 × 900 e 5 semanas, cabem 5 linhas, então o dia mostra "+2 mais".
- **O mês de 6 semanas é agosto de 2026** (26/07 a 05/09), que já tem a massa 030 e tem vizinhos dos dois
  lados. Também testei fevereiro de 2026, que cabe em 4 semanas e mostra 5 (até 07/03).
- **`periodoDaGrade` mora na feature**, exportado pela fachada, e a rota escolhe o período carregado.
  `periodoDaVisao` (de `entities/visao`, da fase 08) não mudou, porque o minicalendário e a fase 11 precisam
  do mês.
- **Medidas da linha em px, em JS** (`ui/_medidas.ts`), aplicadas por `style`. Diferente da fase 09, que
  usa o token `--altura-hora`: aqui a conta precisa do número, e com `rem` a conta e a tela se
  desencontrariam se a fonte raiz mudasse.
- **Um `ResizeObserver` por célula** (35 ou 42), medindo a lista e não a célula. As células têm a mesma
  altura, mas cada uma medir a própria lista é o que o contrato pede ("altura real da célula") e não supõe
  nada sobre o resto do layout.
- **O nome acessível da tarefa repete o da fase 09** ("título[, hora][, concluída]"). A função
  `nomeDaTarefa` foi **duplicada** em `ui/_textos.ts`, porque uma feature não importa outra. Se a fase 12
  precisar dela num terceiro lugar, vale descê-la para `entities/ocorrencia`.
- **Esmaecido testado por contraste** (WCAG, entre o número e o fundo), e não por cor escrita à mão: vale
  nos dois temas.
- **O número do dia no popover** também abre o Dia, como no Google, e o popover tem o botão Fechar (X),
  além do Esc e do clique fora.
- **Fora do contrato e não feito:** o "1 de nov." que o Google escreve no dia 1, e o hover na célula.

## Desvios do contrato ou do design

- **Contrato, tarefa 5:** "outubro de 2026 com 5 semanas (27/09 a 07/11)". De 27/09 a 07/11 são **6**
  semanas. Outubro de 2026 começa numa quinta e acaba num sábado (31/10), então pela regra do design §5.4 e
  de `SEMANAS_MINIMAS_MES` a grade vai de **27/09 a 31/10**, sem vizinhos de novembro. O spec confere 27/09
  a 31/10, com os dias de setembro esmaecidos. Os vizinhos dos dois lados estão no cenário de agosto.
- Nenhum desvio do design.

## Arquivos fora do "Você possui"

- `app/src/shared/shadcn/popover.tsx` (novo, vendorizado): veio do `shadcn add popover`. Troquei o import
  de `cn` para `@/shared/lib/tailwind` e tirei o pacote `cn` (`pnpm remove cn`). Depois disso,
  `package.json` e `pnpm-lock.yaml` só diferiam no fim de linha, e por isso voltaram ao conteúdo do `HEAD`.
  Nada de dependência mudou.

## Pendente

- Nada da fase.
- As pendências de antes **não mudaram**: a falha de carga do `GET /ocorrencias` continua sem aviso na tela
  (no Mês, a grade fica vazia), o "Sair" com a rede fora, e a virada da meia-noite (no Mês, o destaque de
  hoje vem do `hoje` da rota, como no cabeçalho do Dia e da Semana).

## Números

- E2E completo: 46 em 1,2 min. O spec novo: 7 cenários em ~34 s. Com `--repeat-each=3` (mês e área
  principal): 31 de 31 em 57 s.
- API: 20 arquivos e 497 testes, depois de o branch ser trazido para a `main` com a fase 06. Antes, eram 17
  arquivos e 443 testes. Esta fase não tocou a API.
- Medidas da célula: ver a tabela em "Medidas da célula".

## Surpresas

- **Erro no contrato:** o fim da grade de outubro (ver Desvios).
- **O `toHaveAccessibleName` do Playwright 1.63 não aceita lista**, ao contrário do `toHaveText`. Daí o
  `esperarNomes` no spec.
- **O `shadcn add` de novo instalou o pacote `cn`** e importou dele. Também terminou com "O sistema não
  pode encontrar o caminho especificado.", mas sem efeito: o arquivo foi criado. O `popover.tsx` do estilo
  `radix-nova` traz `PopoverHeader`, `PopoverTitle` e `PopoverDescription`, que não usei.
- **O contrato estava incompleto na seção "Leia".** Além dela, li o código que a fase usa ou imita: a
  rota, `Casca`, `_AreaPrincipal`, `_CabecalhoColunas`, `_DiaMiniCalendario`, `_useIrPara`,
  `entities/ocorrencia` (entidade, provedor, fachada), `entities/visao` (fachada, `periodo.ts`), a feature
  `grade-horarios` (README, `model`, componentes da faixa, `_textos`, `_medidas`), `gradeDoMes` e a fachada
  do `data-civil`, `constantes.ts`, `index.css`, `components.json` e `dropdown-menu.tsx` (para o estilo).
  Li também os page objects e specs da casca e da grade (`GradeHorarios`, `AreaPrincipal`, `Casca`,
  `MiniCalendario`, `relogio`, `sessao`, `cor`, `grade-horarios.spec`, `area-principal.spec`),
  `playwright.config.ts` e a massa (`010`, `020`, `030`, o README), para achar o dia cheio e os meses.
