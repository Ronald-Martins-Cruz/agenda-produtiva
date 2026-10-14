# Handoff 28 — A cor da categoria na agenda

Estado: **completa**. Verificação no fim deste arquivo.

## O que ficou pronto

Cada tarefa aparece na agenda com a cor da categoria dela (a subcategoria, com a do pai): o bloco com hora, as
duas partes da meia-noite e a faixa "dia inteiro" no Dia e na Semana; no Mês e no "+N mais", a sem hora com o
fundo da cor e a com hora com um ponto da cor antes da hora; o fantasma do arraste; e os detalhes, que ganharam
a linha da categoria (o quadradinho da cor e o caminho). A concluída fica riscada, com a cor esmaecida, nos dois
temas. O número de hoje no popover do "+N mais" ganhou `aria-current="date"` (pendência da fase 17).

## Contratos para a próxima fase

### Como um bloco acha a cor (do `categoriaId` até o token)

1. `GET /ocorrencias` → `Ocorrencia.deObjeto` lê o **`categoriaId: number | null`**, que entrou no construtor
   **logo depois de `peso`**, como na API (o construtor tem 11 argumentos; só o `comMovimento` de `mover-tarefa`
   e o `deObjeto` o chamam, e o `comMovimento` passa `atual.categoriaId`).
2. O componente chama **`useCorDaTarefa(ocorrencia)`** (`@/entities/categoria`). Ele aceita qualquer
   `{ categoriaId, concluida }` (tipo `TarefaPintada`), e uma `Ocorrencia` serve.
3. `useCorDaTarefa` → **`useCategoriaDaTarefa(categoriaId)`** → `useCategorias().buscar(id)` →
   `ResumoCategoria.cor` (na subcategoria, a da categoria, pelo `resumirCategorias` da fase 26).
4. `corDaTarefa(cor, concluida)` (`entities/categoria/ui/paleta.ts`; **não** sai pela fachada, para ninguém pintar
   por fora do hook) → `tokensDaCor(cor)` → `{ fundo: "var(--categoria-<cor>)", texto:
   "var(--categoria-<cor>-foreground)" }`.
5. O componente põe em `style` (`backgroundColor` e `color`); o ponto do Mês e o quadradinho do título dos
   detalhes usam só o `fundo`.

É o **ponto único**: nenhuma feature tem tabela de cores nem lê `buscar(...).cor`. Quem usa:
`grade-horarios` (`_BlocoTarefa`, `_TarefaDiaInteiro`), `grade-mensal` (`_TarefaMes`, na célula e no popover),
`mover-tarefa` (`_CaixaDoFantasma`) e `detalhes-tarefa` (`_ConteudoDetalhes`). O quadradinho da linha da
categoria nos detalhes é o `AmostraCor` da entidade (a cor da categoria, cheia).

### A concluída e a sem categoria: que tokens usam

| Caso | Fundo | Texto |
|---|---|---|
| Com categoria | `var(--categoria-<cor>)` | `var(--categoria-<cor>-foreground)` |
| Concluída, com categoria | `color-mix(in srgb, var(--categoria-<cor>) 25%, var(--background))` | `var(--tarefa-concluida-foreground)` |
| Sem cor (o `categoriaId` nulo, ou o id que `buscar` não acha: as categorias ainda não chegaram) | `var(--tarefa)` | `var(--tarefa-foreground)` |
| Concluída, sem cor | `var(--tarefa-concluida)` | `var(--tarefa-concluida-foreground)` |

O risco (`line-through`) continua por classe, no componente. A porcentagem (25) é a constante
`PORCENTAGEM_DA_COR_NA_CONCLUIDA` de `paleta.ts`. O `index.css` não mudou.

### Para a fase 27 (o `categoriaId` obrigatório)

- `Ocorrencia.categoriaId` e `TarefaPintada.categoriaId` viram `number`; no `deObjeto`, sai o ramo do nulo.
- **O ramo do nulo mora num lugar só:** a linha `categoriaId === null ? null : buscar(categoriaId)` de
  `useCategoriaDaTarefa.ts`. A cor neutra (`COR_NEUTRA` em `corDaTarefa`) fica: é também a cor enquanto a árvore
  da sessão não chegou (`buscar` dá `null`).
- Não mexi em `criar-tarefa`, `editar-tarefa`, `entities/tarefa`, no `categorias.spec.ts` nem no
  `PaginaCategorias.ts`.

### Page objects e suporte (`app/spec/e2e/suporte/`)

- `cor.ts`: **`lerCor(page, valor)`** (a cor computada de qualquer valor CSS, por sonda),
  **`lerTokenDaCategoria(page, cor)`** → `{ fundo, texto }` no tema em vigor, **`coresDe(locator)`** → o
  `backgroundColor` e o `color` computados, e o tipo `Cores`. O `luminancia` (e o `contraste`) passaram a aceitar
  `color(srgb r g b)`, que é como o Chromium computa um `color-mix(in srgb, ...)` (a concluída).
- `GradeMensal`: **`hojeEm(onde)`** (o que tem `aria-current="date"` dentro de `onde`: a célula de hoje na grade,
  o número no popover) e **`pontoDaCor(tarefa)`** (`data-testid="ponto-da-cor"`, dentro do botão da tarefa com
  hora).
- `PopoverDetalhes`: **`amostraDaCategoria`** (o `AmostraCor` da linha da categoria, `data-testid="amostra-cor"`);
  o caminho se acha pelo `texto("FAR › Habilidades sociais")` de sempre.

### Na tela

- Detalhes: a linha da categoria vem logo depois do bloco do título (antes do peso), com o quadradinho de 12 px
  (`AmostraCor` com `rounded-sm`) e o `caminho` ("Saúde › Sono"; "Saúde" direto na categoria; a arquivada com o
  nome dela, sem marca). Sem categoria (só até a 27) ou antes de a árvore chegar, a linha não aparece.
- Mês: o ponto (8 px, com 3 px de cada lado, a mesma largura do ícone que ele substitui) fica no lugar do
  `CircleCheck` na tarefa com hora; a sem hora mantém o ícone, na cor do texto.

## Os cenários novos

`cores-agenda.spec.ts` (novo, 13 testes; restaura a massa antes de cada um e no fim do arquivo). Cinco rodam
**nos dois temas** (`test.use({ colorScheme })`, pelo auxiliar `nosDoisTemas`), comparando com o token do tema
pelo `cor.ts`:

- Dia e Semana: D (bloco, FAR › Habilidades sociais) rosa e B (faixa, Saúde › Atividade física) verde; no Dia
  12/10, Água nas plantas (bloco, Saúde direto) verde e Zeta (faixa, FAR › Aparência) rosa;
- o Plantao (Saúde › Tratamento da dor) verde na noite da quarta 24/06 e na manhã da quinta;
- Mês: B e Fechar o mes (FAR direto) com o fundo da cor; o ponto rosa de D, antes da hora; no "+N mais" de
  12/10, Zeta com o fundo e Água nas plantas com o ponto;
- o fantasma do arraste de D rosa (e Esc devolve o bloco);
- a concluída: A, C e E riscadas, com o fundo igual à cor esmaecida da fórmula do design §6 (a espera é por
  ela), diferente do token, mais perto do fundo da página que ele, e texto com 4,5:1 ou mais; A igual a E (subcategoria e categoria de Saúde) e diferente de C (FAR); Entregar o
  relatorio (bloco com hora, 20/10) igual a C; o ponto dela no Mês, com a mesma cor esmaecida.

E três num tema só: os detalhes de D ("FAR › Habilidades sociais", quadradinho rosa) e de E ("Saúde",
verde); trocar a cor de Saúde para Roxo e renomear Habilidades sociais para "Amizades" na tela Categorias e
voltar pela gaveta (B fica roxo, D continua rosa, os detalhes dizem "FAR › Amizades"); arquivar FAR e voltar (D
continua rosa, os detalhes dizem "FAR › Habilidades sociais").

`virada-do-dia.spec.ts` (+1): no Mês, com o popover do "+2 mais" de 12/10 aberto às 23:59:30 de 11/10, o
número não tem marca; um minuto depois, a célula de hoje é 12/10 e o número do popover tem
`aria-current="date"`.

Nenhuma massa mudou. Os cenários que mudam categorias só trocam a cor, renomeiam e arquivam (nada é excluído).

## TDD (etapa vermelha, por comportamento)

Os specs e os page objects foram escritos antes do código; rodados contra a `main`, **os 14 novos falharam
pelo comportamento** (o setup passou):

- Dia e Semana, meia-noite, Mês, arraste, as duas da tela Categorias (nos dois temas, quando há): `toEqual`
  com o fundo e o texto neutros (`--tarefa`) no lugar dos tokens da categoria;
- a concluída: os fundos de A e de C iguais (o `--tarefa-concluida`, `rgb(179, 225, 247)` no claro e
  `rgb(35, 70, 91)` no escuro), quando deviam ser verde e rosa esmaecidos;
- os detalhes: o texto "FAR › Habilidades sociais" não existia;
- o popover do "+N mais": a célula de hoje passou para 12/10, mas o número do popover não tinha
  `aria-current` (`element(s) not found`).

Depois do verde, **mutações** (uma por vez, por script, cada uma desfeita; o `git diff` e os arquivos novos
conferidos por `md5sum` antes e depois, iguais):

| Mutação | Cenários que falharam |
|---|---|
| M1 a concluída com a cor cheia | a concluída, nos dois temas (`not "rgb(11, 128, 67)"`) |
| M2 o bloco da grade sem o risco | a concluída (`Expected "line-through"`, `Received "none"`) |
| M3 a manhã da meia-noite neutra | a meia-noite, nos dois temas (na manhã) |
| M4 o ponto depois da hora | o Mês (`<= 599.7`, `Received 644.6`) |
| M5 o ponto neutro | o Mês (`rgb(194, 24, 91)` × `rgb(3, 155, 229)`) |
| M6 o fantasma do arraste neutro | o arraste, nos dois temas |
| M7 a categoria guardada na primeira leitura (sem recarga) | trocar a cor e renomear |
| M8 a arquivada tratada como sem categoria | a arquivada |
| M9 a arquivada com "(arquivada)" no caminho | a arquivada |
| M10 os detalhes só com o nome | os detalhes e a arquivada |
| M11 o quadradinho dos detalhes em outra cor | os detalhes (`rgb(194, 24, 91)` × `rgb(97, 97, 97)`) |
| M12 a faixa "dia inteiro" neutra | Dia e Semana, nos dois temas |
| M13 a linha sem hora do Mês neutra | o Mês, nos dois temas |
| M14 (depois da revisão) a concluída com a cor neutra | a concluída, nos dois temas (`Expected "color(srgb 0.760784 0.87549 0.815686)"`, `Received "rgb(179, 225, 247)"`) |

**Conserto da revisão:** o `conferirEsmaecida` esperava só `not.toBe(token)`, que a concluída neutra também
satisfaz; agora espera a cor exata `color-mix(in srgb, var(--categoria-<cor>) 25%, var(--background))` (lida
pelo `lerCor`), e só o spec mudou.

## Decisões que o contrato não determinava

- **O hook da cor mora em `entities/categoria`, e não em `entities/ocorrencia`.** Ele precisa da busca por id;
  em `ocorrencia`, uma entidade importaria a outra. Com o tipo estrutural `TarefaPintada`, a categoria não
  conhece a `Ocorrencia`, e o contrato pede que a cor saia da entidade de categorias.
- **A concluída esmaece por `color-mix` com o `--background`, a 25 %, com o texto da concluída de antes.** Segue
  o tema sozinho (no claro, um pastel; no escuro, um tom apagado), como o `--tarefa-concluida`, sem token novo no
  `index.css` (que não é desta fase). Medi o contraste do texto nas dez cores e nos dois temas: de 4,95
  (amarelo, escuro) a 9,15 (amarelo, claro); com 30 %, a conta à mão (sem medir) dava cerca de 4,3 no amarelo
  escuro. A porcentagem
  é medida visual, como o `MINUTOS_PARA_DUAS_LINHAS`, e fica em `paleta.ts`, não no design §9.
- **No Mês, o ponto substitui o ícone na tarefa com hora** ("um ponto da cor antes da hora, como o Google").
- **Nos detalhes, o quadradinho do título também pinta**, com a cor da tarefa (esmaecida na concluída), como o
  do Google; o da linha da categoria é a cor da categoria, cheia. A linha fica logo depois do título.
- **O fantasma do arraste virou dois arquivos** (`_FantasmaArraste` assina a loja e abre o portal;
  `_CaixaDoFantasma` desenha o bloco): o hook da cor não pode vir depois do `return null`.
- **O número do popover do "+N mais" saiu para `_NumeroDoPopover.tsx`**: com o `aria-current`, o
  `PopoverDia` passava das 80 linhas do ESLint.
- **`lerTokenDaCategoria` em `cor.ts`, e não o `PaginaCategorias.lerToken`.** O contrato manda pelo `cor.ts`, e
  não mexi no `PaginaCategorias.ts`, que a fase 27 pode tocar. São dez linhas parecidas.
- **Um cenário para a arquivada** (a tarefa 2 pede o nome sem marca; a tarefa 5 não o lista).

## Pendências recebidas

- **Popover do "+N mais" sem marca de hoje (fase 17):** feito (tarefa 4).
- **O texto do fantasma repete o do bloco (fase 25):** o texto do bloco não mudou; o fantasma da criação
  continua neutro.
- **As duas partes da meia-noite com o mesmo nome:** os cenários procuram o Plantao dentro da coluna.
- **A massa do usuário 1:** usada como está; nenhuma categoria excluída.
- **`nomeDaTarefa` duplicada:** nenhum terceiro lugar precisou dela; não mudou.
- **Semgrep:** os arquivos novos estão no índice (`git add`, sem commit).

## O que ficou pendente

Nada da fase.

## Arquivos fora do "Você possui"

Nenhum. Em `entities/categoria` (que a fase possui "só se faltar algo") entraram o que faltava: `useCorDaTarefa`,
`useCategoriaDaTarefa`, `corDaTarefa` e os tipos `CorDaTarefa` e `TarefaPintada`, com o README.

## Números medidos

O contrato não pediu. O contraste do texto da concluída sobre a cor esmaecida, medido no Chromium:

| Cor | Claro | Escuro |
|---|---|---|
| vermelho | 6,87 | 6,04 |
| laranja | 7,33 | 5,52 |
| amarelo | 9,15 | 4,95 |
| verde | 7,37 | 5,61 |
| turquesa | 7,29 | 5,31 |
| azul | 7,28 | 5,75 |
| anil | 7,10 | 5,73 |
| roxo | 6,84 | 5,49 |
| rosa | 6,82 | 5,83 |
| cinza | 7,31 | 5,43 |
| (neutra, `--tarefa-concluida`) | 7,49 | 5,12 |

## Verificação

### Rodada 2 (a que vale: depois do conserto da revisão no `cores-agenda.spec.ts`)

Os cinco comandos rodaram na vaga 3, um de cada vez, depois da última mudança (só o spec mudou desde a rodada
1; depois deles, só este handoff). Os arquivos novos estavam no índice (`git add`, sem commit).

- `pnpm -C api check:static`: código 0; type-coverage 100 % (10099 / 10099); dependency-cruiser sem violação;
  Semgrep com 0 achados (8 regras, 78 arquivos).
- `pnpm -C api test`: código 0; 27 arquivos, **741 testes**, todos verdes (70 s).
- `pnpm -C app typecheck`: código 0 (e `typecheck:e2e` também).
- `pnpm -C app lint`: código 0, 0 erros e 0 avisos.
- `pnpm -C app test:e2e`: código 0; **237 passaram** (236 cenários e o setup) em 24,2 min, numa rodada só.

### Rodada 1 (a da primeira entrega)

- `pnpm -C api check:static`: código 0; type-coverage 100 %; Semgrep com 0 achados.
- `pnpm -C api test`: 741 testes verdes (63 s).
- `pnpm -C app typecheck` e `pnpm -C app lint`: código 0.
- `pnpm -C app test:e2e`: 237 testes; 236 passaram em 19,5 min e 1 falhou na página de login em branco
  ("a cada 2 semanas, seg e qua, termina após 5", `repeticao.spec.ts`), a falha intermitente conhecida; com
  `--last-failed`, passou (2 de 2, com o setup).

## Surpresas

- **O Chromium computa `color-mix(in srgb, ...)` como `color(srgb 0.76 0.88 0.82)`**, e não `rgb(...)`: o
  `luminancia` do `cor.ts` lançava "cor fora do formato". Ele aprendeu o formato (de 0 a 1).
- **O contrato não listava o que os testes precisam ler:** li os page objects e specs de apoio
  (`GradeHorarios`, `GradeMensal`, `PopoverDetalhes`, `PaginaCategorias`, `Casca`, `Gaveta`, `arrastar`,
  `massa`, `relogio`, `sessao`, `tema.spec`, `virada-do-dia.spec`, trechos de `arrastar-tarefa.spec` e
  `grade-mensal.spec`), a massa (`007`, `010`, `020`, `030`), os tokens do `index.css` (só leitura), o
  `eslint.config.js`, o interior de `entities/categoria`, o `mover-tarefa/model/movimento.ts` e o
  `routes/tarefa/_estadoDaNavegacao.ts` (para conferir que a `Ocorrencia` levada à página de edição passa pelo
  `deObjeto` e não perde o `categoriaId`).
