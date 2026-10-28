# Handoff 42 — As janelas da tarefa no compacto

Estado: **completa**, com o conserto do achado da revisão (o aviso escondia os botões da base das folhas).
Verificação no fim deste arquivo, depois da última mudança no código.

## O que ficou pronto

Abaixo de 1024 px, a criação, os detalhes e o popover do bloco agrupado abrem como uma folha modal pela base da
tela, na largura toda, até 90 % da altura e com rolagem própria, com o mesmo conteúdo e os mesmos nomes; quem
escolhe entre popover e folha é um componente só, o `PopoverOuFolha` de `shared/ui`. O aviso de desfazer fica na
base, de lado a lado, por cima das folhas, sem esconder nada delas: a folha aberta abre espaço na base para
ele, e tocar nele não a fecha. A página de edição e os diálogos já cabiam a 412 px (medido): não
precisaram mudar. No largo, nada mudou: nenhum spec mudou de afirmação, e a suíte completa passa.

## Contratos para a próxima fase

### `PopoverOuFolha` (`@/shared/ui/PopoverOuFolha`)

```tsx
<PopoverOuFolha
  aberto={boolean}
  aoMudarAberto={(aberto: boolean) => void}   // o onOpenChange do Radix, nos dois layouts
  rotulo="Nova tarefa"                         // o aria-label do dialog (o nome que os page objects usam)
  largura="w-104"                              // a largura do popover no largo; a folha tem a da tela
  aoAbrirFoco={(evento) => void}               // opcional: o onOpenAutoFocus (o título na criação)
  ancora={DOMRect}                             // OU gatilho={<button …/>} (um dos dois)
>
  {conteúdo}
</PopoverOuFolha>
```

- **Largo:** o `Popover` de sempre: `side="right"`, `align="start"`, `sideOffset={8}`, `collisionPadding={16}`,
  com as classes comuns (`gap-0 p-0 shadow-popover ring-0 rounded-2xl`) e a `largura`. A âncora é a
  `AncoraFixa` (com `ancora`) ou o `PopoverTrigger` do próprio elemento (com `gatilho`): a criação e os detalhes
  passam o retângulo, o bloco agrupado passa o botão, como antes.
- **Compacto (`useLayoutCompacto()`):** `Sheet` `side="bottom"`, modal, sem o × do shadcn, com o mesmo
  `aria-label` e sem `SheetTitle` (o Radix 1.2 não reclama sem título, e um título seria um segundo `heading`
  nos detalhes); `max-h-[90svh] overflow-y-auto rounded-t-2xl`. Com `gatilho`, ele vira `SheetTrigger`.
- **Fecham nos dois:** Esc, o toque fora (o fundo escurecido, no compacto) e o que o conteúdo fechar. **A folha
  também fecha quando o foco vai para outra janela**, como o popover não modal: é o que faz a folha do grupo
  sair quando os detalhes de uma linha abrem. O modal do Radix impede isso; o `onFocusOutside` da folha chama
  `aoMudarAberto(false)`, **só se `aberto`** (a folha que está saindo, na animação, já pediu para fechar; sem a
  guarda, abrir o diálogo de escopo a partir dos detalhes chamava o `fechar()` de novo e desmontava o diálogo).
- **O que fica por cima das folhas não conta como fora** (o aviso de desfazer, ver abaixo): o
  `onInteractOutside` da folha impede o fechamento quando o toque cai nele, e o `onFocusOutside` não fecha
  quando o foco vai para ele. A folha leva `style={ESTILO_DA_FOLHA}`: `padding-bottom` com a variável que o
  aviso publica (0 sem aviso).
- **Como o compacto é modal**, o resto da página sai da árvore de acessibilidade com uma folha aberta. Um
  `toHaveCount(0)` de algo atrás dela passa no vazio: use `includeHidden` (ver Surpresas).
- Toque fora com o relógio parado: `await page.clock.runFor(1)` **logo depois de a folha abrir, antes de
  qualquer toque nela** (o Radix arma o ouvinte num `setTimeout`, como na gaveta da 39). Um toque dentro da
  folha antes disso marca a camada como "toque dentro" (`onPointerDownCapture`), e quem desmarca é o ouvinte
  que ainda não existe: o primeiro toque fora depois do `runFor` cai no ramo "dentro" e é ignorado.
- "A folha continua aberta" se confere pelo `data-state="open"` (`conferirAberta`, no spec), e não pelo
  `toBeVisible`: a folha que fecha continua visível na animação de saída.

### As três janelas

- `PopoverCriacao` e o `_DetalhesAbertos` trocaram `Popover` + `AncoraFixa` + `PopoverContent` pelo
  `PopoverOuFolha` (mesmas props de antes). O fantasma da criação continua na grade atrás da folha (ele sai do
  `rascunho`, não da janela).
- `_BlocoDoGrupo.tsx`: `Popover`/`PopoverTrigger` viraram `<PopoverOuFolha … gatilho={<button …/>}>`; o botão não
  mudou de linha nem de recuo. `_ConteudoDoGrupo.tsx` devolve um `div` (`flex flex-col gap-2 p-3`) no lugar do
  `PopoverContent`; o nome do `dialog` (`nomeDoGrupo`) passou para o `rotulo`, no bloco.

### O aviso do canto (`AvisoDoCanto.tsx`)

Só classes `max-largo:`, por cima das do largo (que ficaram literais): `right-4 bottom-4 left-4` (16 px das
bordas, de lado a lado), `z-60` (acima do `z-50` das folhas e dos diálogos, mesmo quando o aviso já estava na
tela antes de a folha abrir) e `pointer-events-auto` (a folha modal põe `pointer-events: none` no `body`). O
primeiro botão (Desfazer, ou o × no aviso de falha) vai para a direita (`[&>button:first-of-type]:ml-auto`).
O aviso chama `usePorCimaDasFolhas(ref)` (abaixo): enquanto está na tela, a folha aberta deixa livre na base o
espaço dele, e tocar nele ("Desfazer" ou "×") faz o que o botão faz sem fechar a folha. No largo, o clique no
aviso continua fechando o popover (o clique fora do popover não modal), como antes.

### `porCimaDasFolhas` (`@/shared/ui/porCimaDasFolhas`)

A peça única do que fica por cima das folhas do compacto; o nome da variável CSS e o do atributo moram só aqui.

- `usePorCimaDasFolhas(ref)`: marca o elemento (`data-por-cima-das-folhas`) e publica no `<html>` a variável
  `--espaco-por-cima-das-folhas`, com a altura real que ele ocupa na base (da borda de baixo da janela ao topo
  dele, mais 8 px de respiro), medida de novo num `ResizeObserver` e no `resize` da janela (o texto de uma
  falha pode quebrar a linha). Ao desmontar, tira a variável.
- `ESTILO_DA_FOLHA`: `{ paddingBottom: "var(--espaco-por-cima-das-folhas, 0px)" }`, que o `PopoverOuFolha` põe
  na folha.
- `porCimaDasFolhas(alvo)`: se o alvo de um evento está dentro de um elemento marcado.
- Medido no Pixel 7: o aviso de uma linha ocupa y 779–823, e o espaço reservado é de 68 px (44 de altura, 16 de
  margem e 8 de respiro).

### Page objects

- **`PopoverCriacao.maisOpcoes`** (novo): o botão "Mais opções" do `dialog` "Nova tarefa". O spec novo usa; os
  quatro specs antigos que acham o botão direto **não** foram trocados (era opcional).
- Nenhum outro page object mudou: `PopoverCriacao`, `PopoverDetalhes`, `GradeHorarios.popoverDoGrupo`,
  `PaginaEdicao`, `DialogoEscopo`, `CampoCategoria` e `AvisoDesfazer` valem nos dois layouts como estão.
- No spec novo, ajudas locais (para não colidir com a 41, que possui o `GradeHorarios.ts` e mexe no
  `celular.ts`): `tocarNoHorario(grade, dia, minutos)` (`tap` na coluna), `tocarAcimaDaFolha(page, folha)`,
  `conferirFolhaNaBase`, `conferirQueCabe` (caixa entre as bordas e `scrollWidth` do próprio elemento: a página
  de edição rola dentro do `main`, então o `semRolagemHorizontal` do documento não basta), `conferirAvisoNaBase`,
  `porCima` (`elementFromPoint`), `fantasmaAtras` e `folhaDoGrupoAtras` (com `includeHidden`). Se a 41 der ao
  `GradeHorarios` um "tocar no horário", o `tocarNoHorario` daqui pode passar a usá-lo.

### O que a 44 precisa saber da folha do grupo

- No compacto, as linhas do grupo moram numa folha **modal**: com ela aberta, o `body` tem `pointer-events:
  none` (a folha e o fundo, não) e a grade está fora da árvore de acessibilidade. O `aoComecarArraste` continua
  fechando a janela (`setAberto(false)`); a folha sai com uma animação de 200 ms, e até ela desmontar o fundo
  continua lá e o `body` sem eventos de ponteiro. O arraste que começa numa linha precisa seguir o dedo por
  ouvintes no documento (ou captura de ponteiro), não por eventos na grade.
- O toque longo numa linha não pode virar "toque no resto da linha" (abre os detalhes, e a folha do grupo sai
  pelo foco fora) nem "toque fora".
- A linha tem 22 px de altura (`h-5.5`), herdada do popover.
- Com o aviso na tela, a folha do grupo tem `padding-bottom` do espaço dele (68 px), e o toque no aviso não é
  "toque fora". Um arraste que alterne a situação de uma linha e mostre o aviso não fecha a folha por isso.

## TDD (etapa vermelha, por comportamento)

O `tarefa-celular.spec.ts` foi escrito antes do código. Primeira rodada, sem nada da fase, 8 de 8 vermelhos, todos
na conferência da folha (o popover de 416 px, ou de 400 px, não cabe e o Radix o empurra para fora da tela):

- criação pelo toque, "Mais opções" e Esc/toque fora: "a folha começa na borda esquerda", `Received: -352`;
- detalhes + concluir + aviso, Editar → página, excluir uma ocorrência de série: `Received: -334.86`;
- a página de uma série cabe: `locator.tap` esgotou o tempo no "Editar tarefa" (o popover fora da tela);
- o bloco agrupado: `Received: 244.57` (o popover ao lado do bloco).

Cenários escritos depois da primeira implementação, e a etapa vermelha de cada comportamento por mutação (cada
uma desfeita):

| Comportamento | Mutação | Falhou |
|---|---|---|
| a folha do grupo sai quando os detalhes abrem | sem o `onFocusOutside` | `folhaDoGrupoAtras` `toHaveCount(0)`: `Received: 1` |
| abrir o escopo pelos detalhes não fecha tudo | sem a guarda `if (aberto)` | escopo: `toBeVisible`, `element(s) not found` |
| o aviso por cima da folha que abre depois | sem `max-largo:z-60` | "o aviso fica por cima da folha": `Received: false` |
| o aviso tocável por cima da folha | sem `max-largo:pointer-events-auto` | o mesmo, nos dois cenários do aviso |
| o aviso de lado a lado | sem `max-largo:right-4` | "as duas margens são iguais": `Received: 128.6` |
| a folha até 90 % da altura | sem `max-h-[90svh]` | tela baixa: `Expected: <= 371.8`, `Received: 429` |
| a folha rola por dentro | sem `overflow-y-auto` | tela baixa: `locator.tap` no Salvar esgotou o tempo |
| o foco no título da criação | sem o `aoAbrirFoco` | `toBeFocused`: `Received: inactive` |

### O conserto da revisão (o aviso escondia a base das folhas)

As afirmações novas foram escritas antes do conserto e rodadas contra o código entregue para a revisão:

| Cenário | Afirmação | Falhou |
|---|---|---|
| grupo: alternar Alongar e, com o aviso na tela, o ícone de Meditar (a última linha) | `porCima(alternador(Meditar))` | "o ícone da última linha, acima do aviso": `Received: false` |
| detalhes de D abertos com o aviso de C na tela | `porCima(concluir)` e `porCima(naoFiz)` | "a conclusão, acima do aviso": `Received: false` |
| criação aberta com o aviso de D na tela | `porCima(maisOpcoes)` (a linha do Salvar) | "a linha do Salvar, acima do aviso": `Received: false` |

Depois do espaço na base (o `ESTILO_DA_FOLHA` e o `usePorCimaDasFolhas`), sem a mudança no toque:

| Cenário | Afirmação | Falhou |
|---|---|---|
| detalhes: o × do aviso, com o relógio andado | a folha continua aberta | `toBeVisible`: `element(s) not found` |
| criação: "Desfazer" do aviso, com o relógio andado | a folha continua aberta | `toBeVisible`: `element(s) not found` |

Pedido da segunda revisão, depois do conserto, com a mutação "sem o `preventDefault` do `onInteractOutside`"
(desfeita):

| Cenário | Afirmação | Falhou |
|---|---|---|
| grupo: o × do aviso, com o relógio andado logo depois de a folha abrir | `conferirAberta(folha)` | `toHaveAttribute("data-state", "open")`: `element(s) not found` |
| detalhes: o × do aviso | `conferirAberta(detalhes.dialogo)` | o mesmo |
| criação: "Desfazer" do aviso | `conferirAberta(criacao.dialogo)` | o mesmo |

No cenário do grupo, o "× não fecha a folha" **passava no vazio**, e o revisor achou a causa. O cenário andava o
relógio (`runFor(1)`) só antes do ×, depois de tocar nos ícones de Alongar e de Meditar dentro da folha. Cada um
desses toques marca a camada do Radix como "toque dentro" (`isPointerInsideReactTreeRef`, pelo
`onPointerDownCapture`), e quem desmarca é o ouvinte de `pointerdown` do documento, que o Radix só registra num
`setTimeout(0)`, parado com o relógio. Quando o `runFor(1)` o registrava, o primeiro toque fora (o ×) caía no
ramo "dentro" e era ignorado. O `runFor(1)` agora vem logo depois de a folha abrir, antes de qualquer toque nela,
e o vermelho está na tabela acima. Na mesma rodada, o `toBeVisible` das três conferências de "a folha continua
aberta" virou `conferirAberta` (`data-state="open"`): com a mutação, o `toBeVisible` do grupo ainda passava na
animação de saída, e o cenário só falhava depois, no toque em Meditar, por tempo esgotado. O `toBeVisible` do
fim do cenário do grupo (os detalhes abertos depois de o relógio andar) também virou `conferirAberta`. Mutações depois do conserto, cada uma desfeita: sem o
`style={ESTILO_DA_FOLHA}`, os três `porCima` falham como na primeira tabela; sem o `preventDefault` do
`onInteractOutside`, os dois da segunda. Tirar o `!porCimaDasFolhas` do `onFocusOutside` **não** derruba nada: o
toque fora adiado do Radix já ignora o foco que vai para o aviso no meio de um toque. A condição ficou, por
decisão do subcoordenador (o foco no aviso não fecha a folha por nenhum caminho). O fim do cenário do grupo
ganhou `page.clock.runFor(1)` e os detalhes visíveis, pedido do revisor: com o relógio parado, o `setTimeout`
do `FocusScope`, que devolve o foco ao bloco quando a folha do grupo sai, nunca rodava.

Uma mutação **não** falhou e saiu do código: prevenir o `onCloseAutoFocus` da folha (para o foco não voltar ao
bloco e fechar os detalhes). Uma sonda mostrou o foco parado nos detalhes mesmo sem ela, com o relógio andado.

## Decisões que o contrato não determinava

1. **`ancora` ou `gatilho`.** O contrato fala na `AncoraFixa`, mas o bloco agrupado se ancora no próprio botão
   (`PopoverTrigger`). Trocar para a `AncoraFixa` mudaria o largo (o popover deixaria de seguir o bloco na
   rolagem, e o clique no bloco com ele aberto o reabriria em vez de fechar). O `PopoverOuFolha` aceita os dois.
2. **A folha fecha com o foco fora, como o popover** (ver Contratos). A alternativa era o bloco fechar a própria
   janela antes de abrir os detalhes, mas no largo isso devolve o foco ao `PopoverTrigger` e fecha os detalhes
   recém-abertos.
3. **Sem `SheetTitle`:** o nome vem do `aria-label`, como no popover (o contrato pede "o mesmo `aria-label`").
4. **O visual comum mora no `PopoverOuFolha`** (`gap-0 p-0 shadow-popover ring-0`), e quem usa só dá a largura do
   largo. Por isso o `p-3 gap-2` do grupo entrou num `div` do `_ConteudoDoGrupo` (o mesmo desenho no largo).
5. **90 % é `90svh`** (a menor altura visível do celular, com a barra do navegador), escrito na classe: é medida
   de tela, não número de comportamento.
6. **O aviso fica por cima das folhas sem esconder nada delas** (decisão do subcoordenador, depois da revisão):
   a folha aberta reserva na base a altura real dele, com a margem e um respiro, e tocar nele não a fecha. A
   primeira entrega deixava o aviso cobrir a base da folha por 8 s, com os botões e as últimas linhas embaixo
   dele, e o toque nele fechava a folha. O design §5.9 diz o comportamento novo.
7. **A página de edição e os diálogos não mudaram:** a 412 px, nada passa da largura (ver Números), nem com
   "(dia seguinte)". O contrato pedia ajustes "se não couberem".

## Arquivos fora do "Você possui" (mudança mínima)

- `app/src/shared/ui/porCimaDasFolhas.ts` (novo), no conserto da revisão, pela decisão do subcoordenador.
- `app/src/features/criar-tarefa/README.md`, `detalhes-tarefa/README.md` e `desfazer-tarefa/README.md`: uma
  frase cada (a folha no compacto; o aviso na base).
- Li além do "Leia": o contrato da 41 (o que ela possui e o toque), o `_TarefaDoGrupo.tsx`, o `dialog.tsx` e o
  `native-select.tsx` do shadcn, a massa `api/sql/teste/010` (o dia 06/10), o `detalhes-tarefa.spec.ts` (os
  nomes da massa) e o código do Radix instalado (`react-dialog`, `react-dismissable-layer`, `react-focus-scope`),
  para o foco fora, o toque fora adiado e o título.

## O que ficou pendente

- **A 360 px, a página de edição rola na horizontal quando o término mostra "(dia seguinte)"** (o `main` com
  398 px numa janela de 360). O par de horas (`entities/tarefa/ui/CamposHorario.tsx`, fora do que a fase possui)
  não quebra a linha: um `flex-wrap` na linha dele resolveria. A 412 px cabe.
- Os quatro specs antigos que acham "Mais opções" direto continuam assim (troca opcional).

## Números medidos

- Página de edição a 412 px, com "(dia seguinte)": Data 72–226 px; Início 72–176 e Término 201–305 (a linha
  das horas vai até 398, com o "(dia seguinte)"); Repetição 72–388 (o seletor corta o texto longo, "Semanal:
  cada segunda-feira, quarta-feira e sexta-feira, até 30 de outubro de 2026"). O `main` com 412 de 412.
- A 360 px: o `main` com 398 de 360 só com "(dia seguinte)"; sem ele, cabe (Repetição 72–336).
- A folha da criação tem 428 px de conteúdo: no Pixel 7 deitado (412 px de altura), ela para em 371 (90 %) e rola.
- O aviso no compacto: 16 px das bordas e da base. A lista da categoria: 320 px (`w-80`), dentro da tela.
- `tarefa-celular.spec.ts`: 11 cenários em ~40 s, sozinho.

## Verificação (depois da última mudança no código, nesta vaga)

Rodada do conserto da revisão, depois da última mudança no código (o `porCimaDasFolhas.ts`, o `PopoverOuFolha`,
o `AvisoDoCanto` e o spec; depois dela, só o `docs/design.md` §5.9 e este handoff), um comando por vez e nunca as
duas suítes juntas. Os arquivos novos estão no índice (`git add`, sem commit).

- `pnpm -C api check:static`: passou (deps sem violação, 98 módulos; Semgrep 8 de 8 testes das regras e 0
  achados em 85 arquivos).
- `pnpm -C api test`: passou, 37 arquivos, 881 testes.
- `pnpm -C app typecheck`: passou.
- `pnpm -C app lint`: passou.
- `pnpm -C app test:e2e`: passou, **332 de 332** em 15,5 min (com o `preparar-banco`; o `tarefa-celular.spec.ts`
  com os 11 cenários), **nenhum `flaky`**.

Depois do pedido da segunda revisão, só o spec e este handoff mudaram (o código do app e da API é o mesmo dos
332 de 332, e a suíte completa não rodou de novo):

- `pnpm -C app typecheck`: passou.
- `pnpm -C app lint`: passou.
- `pnpm -C app exec playwright test spec/e2e/tarefa-celular.spec.ts --project=chromium`: passou, 12 de 12 (os 11 cenários e o `preparar-banco`) em 59,9 s.

Antes da revisão, na primeira entrega: os quatro comandos baratos passaram, e os specs tocados passaram
(`tarefa-celular`, `bloco-agrupado`, `criar-tarefa`, `detalhes-tarefa`, `editar-tarefa` e `desfazer`, 67 em
7,0 min; `categoria-tarefa`, `termino` e `nao-fiz`, 38 em 3,6 min).

## Surpresas

- **O `toHaveCount(0)` da folha do grupo passou no vazio.** Sem o fechamento pelo foco fora, a folha do grupo
  ficava aberta sob a dos detalhes, mas fora da árvore de acessibilidade (o `hideOthers` da folha nova), e o
  locator por papel não a achava. Achado porque a mutação "sem o `onFocusOutside`" passou; o cenário procura
  agora com `includeHidden`. É o mesmo tropeço do handoff 12, agora entre duas folhas.
- **O aviso cobria a última linha da folha do grupo**, e o toque nela esgotava o tempo ("intercepts pointer
  events"). Na primeira entrega, o cenário esperava o aviso sair (8 s de relógio), o que escondia o defeito;
  o revisor achou, e o conserto está acima.
- **Um botão desabilitado não serve para o `porCima`:** o `Button` do shadcn tem `disabled:pointer-events-none`,
  e o `elementFromPoint` passa por ele. O Salvar da criação vazia não tem título; a conferência usa o "Mais
  opções", na mesma linha.
- **O toque a 11:00 em ponto caiu às 10:30** uma vez (o arredondamento do ponto); os cenários tocam às 11:10.
- **O handoff 39 dizia que o Radix reclama sem título**; o `react-dialog` 1.2 instalado não reclama: o
  `aria-labelledby` só aparece com um `Title`.
- O `semRolagemHorizontal` não vê a página de edição: ela rola dentro do `main` (`h-svh overflow-y-auto`).
- Os arquivos editados por script ficaram com LF no disco; o git normaliza (só avisa).

## Depois do rebase sobre a 41 e a 43

A vaga foi rebaseada sobre a `main` com a 43 (`04df9b2`) e a 41 (`f1c9490`); a fase 42 é o `ada162b`. A suíte
completa nele deu 355 aprovados e 1 reprovado nas duas tentativas: `grade-celular.spec.ts:380` (da 41), "o
clique ao lado do ícone, já no título, abre os detalhes e não alterna a situação", em `expect(d).toHaveAccessibleName("D,
14:00")`, com `element(s) not found`.

- **A causa:** a janela estreita (900 px) é o compacto, onde os detalhes passaram a ser a folha modal desta fase,
  que tira a grade da árvore de acessibilidade. Os detalhes abriam certos; o bloco `d` é que não era achado
  (o mesmo tropeço do `includeHidden` das Surpresas).
- **A correção (decisão do subcoordenador), mínima, no arquivo da 41:** depois de conferir o título dos
  detalhes, o cenário aperta Esc e espera a folha sair (`toHaveCount(0)`), e só então faz a mesma afirmação
  do bloco, "D, 14:00". A afirmação não mudou, e o `GradeHorarios` também não.
- **O vermelho, por mutação (cada uma desfeita):** com a guarda da 41 desfeita (a área de toque do ícone,
  `pointer-coarse:`, valendo também para o mouse), o clique cai no ícone e os detalhes não abrem: falha antes,
  no título ("D", `element(s) not found`). Uma mutação que deixa os detalhes abrirem e alterna a situação
  junto (o `onClick` do `_BlocoTarefa` chamando também o `aoAlternar`) falha na afirmação do bloco:
  `Expected: "D, 14:00"`, `Received: "D, 14:00, concluída"`.
- **O `tocarNoHorario`:** o local do `tarefa-celular.spec.ts` fazia o mesmo que o `GradeHorarios.tocarNoHorario`
  da 41 (o `tap` na coluna, no meio da largura, na altura do minuto). Troquei os cinco usos pelo do page
  object e tirei o local e a constante `MINUTOS_NO_DIA` que só ele usava.

### Verificação depois do rebase

Depois da última mudança (os dois specs e este handoff; o código do app e da API é o do `ada162b`), um comando
por vez e nunca as duas suítes juntas:

- `pnpm -C api check:static`: passou (type-coverage 100 %, 11828 de 11828; deps sem violação; Semgrep 8 de 8 testes das regras e 0 achados em 85 arquivos).
- `pnpm -C api test`: passou, 37 arquivos, 881 testes.
- `pnpm -C app typecheck`: passou.
- `pnpm -C app lint`: passou.
- `pnpm -C app test:e2e`: passou, **356 de 356** em 13,2 min (com o `preparar-banco`), **nenhum `flaky`**; antes dela, nenhum `playwright` de outra vaga rodando.
