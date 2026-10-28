# Handoff 44 — Arrastar no toque

Estado: **completa**, com a rodada da revisão (o segundo dedo não toma o arraste; a rolagem automática
com o aviso de desfazer na tela; a documentação do toque). Verificação no fim deste arquivo: os cinco
comandos, com a suíte E2E completa, depois da última mudança no código.

## O que ficou pronto

Com o dedo, pressionar e segurar uma tarefa por `TOQUE_LONGO_MS` (500 ms) começa o arraste: o fantasma
aparece sob o dedo, a página não rola enquanto ele anda, e soltar move como no mouse (passos de 15 min, a
faixa "dia inteiro", o escopo na repetida, soltar fora cancela). Perto da borda de cima ou de baixo da grade
ela rola sozinha, com o dedo e também com o mouse. O toque simples continua abrindo os detalhes, o dedo que
anda antes do tempo continua rolando a grade, e o arraste do mouse não mudou (`arrastar-tarefa.spec.ts`
passa igual).

## Item 0: o risco (antes de qualquer código de produto)

Uma sonda temporária (`spec/e2e/sonda-toque.spec.ts`, fora da entrega e já apagada; cópia no scratchpad,
`vaga1-sonda-toque.spec.ts`, e a saída em `vaga1-sonda1.log` e `vaga1-sonda2.log`), com `test.use(CELULAR)`,
o relógio fixo e o Dia de 06/10/2026, ouvintes postos com `page.evaluate` na `window` (captura) e o dedo
pelo `Input.dispatchTouchEvent` do CDP (o `Dedo` da fase 41). Os três resultados:

1. **O app recebe `pointerdown` com `pointerType === "touch"`: sim.** Um `touchStart` e um `touchEnd` sobre
   D dão, na ordem, `pointerdown:touch`, `touchstart`, `pointerup:touch`, `touchend` e `click` (o toque
   simples vira clique).
2. **O `setTimeout` da página anda com o `page.clock.runFor`: sim.** Um `setTimeout` de 500 ms, com o relógio
   parado: `false` logo depois; `false` com `runFor(499)`; `true` com mais `runFor(1)`.
3. **Um `touchmove` não passivo com `preventDefault` impede a rolagem sob o mesmo dedo: sim**, também posto
   **depois** de o dedo pousar. O dedo pousa em D, o relógio anda 500 ms e o dedo sobe 150 px:
   - sem ouvinte (controle): o `scrollTop` da grade vai de 432 a 525; chegam 4 `pointermove`, o primeiro
     `touchmove` (cancelável), o `pointercancel` e os `touchmove` seguintes já não canceláveis;
   - com o ouvinte `{ passive: false }` na `window`, posto antes do toque, dentro de um `pointerdown`, depois
     do pouso, depois de um tremor de 2 px ou depois de segurar 700 ms de tempo real: o `scrollTop` fica em
     432 nas cinco variantes, todo `touchmove` chega cancelável, os `pointermove` continuam e o gesto acaba
     em `pointerup` (sem `pointercancel`);
   - os `pointermove` dentro da folga do navegador (uns 15 px) chegam sem `touchmove`; o primeiro
     `touchmove` é o que decide a rolagem, e ele é cancelável;
   - segurar 700 ms (e, numa segunda sonda, 1 s) de tempo real não trouxe `contextmenu` nem `pointercancel`
     neste Chromium emulado; com 1 s parado e levantar, o `click` ainda vem.

O risco fechou, e a fase seguiu. O desenho escolhido a partir disso: o `touchmove` só é ligado quando o
arraste começa (o temporizador vence), e desligado no fim, como pede o contrato.

## Contratos para a próxima fase

### Constantes (`app/src/shared/config/constantes.ts`, design §9, só no app)

| Nome | Valor | Uso |
|---|---|---|
| `TOQUE_LONGO_MS` | 500 | o tempo do dedo parado para o arraste começar |
| `BORDA_ROLAGEM_ARRASTE_PX` | 48 | a faixa, junto da borda de cima e da de baixo da grade, onde o ponteiro a faz rolar |
| `ROLAGEM_ARRASTE_PX_POR_S` | 480 | a velocidade da rolagem automática (10 h da grade por segundo) |

### Como o toque longo e o `touchmove` se ligam ao arraste do mouse (`@/features/mover-tarefa`)

- **A interface pública não mudou:** `ArrastarTarefas` e `EncaixeArraste` têm a mesma forma (só as
  docstrings). As grades continuam chamando `aoPressionar` no `pointerdown` das tarefas que se arrastam e
  `aoPressionarSemArrastar` nas que não.
- **O motor de uma pressão saiu do `useArraste` para `ui/_pressao.ts`**, `acompanharPressao(contexto,
  ocorrencia, evento, aoComecar?)`, com os ajudantes da pega e do fantasma (`pegaDe`, `destinoEm`,
  `destinoSob`, `alturaSob`, `fantasmaEm`, sem mudança). O `useArraste` ficou com o `useEngolirClique`, o
  estado `arrastada` e a guarda de entrada (`button !== 0` ou `bloqueado`). É **um caminho só** para o mouse
  e para o dedo; o que muda é o começar:
  - mouse: o `pointermove` que passa de `LIMIAR_ARRASTE_PX` chama `comecar()`, como antes;
  - dedo (`ehToque`, em `_usePressionarSemArrastar.ts`, o ponto único da pergunta dentro desta feature;
    a grade pergunta `pointerType === "touch"` direto no `_TarefaDoGrupo.tsx`, porque uma feature não
    importa a outra): o `pointerdown`
    arma `window.setTimeout(comecar, TOQUE_LONGO_MS)`; o `pointermove` que passa do limiar antes disso
    chama `encerrar()` (desarma: `clearTimeout` e tira os ouvintes), e o `pointercancel` e o `pointerup` já
    encerravam. Sem arraste começado, nada é engolido, e o `click` do toque simples passa;
  - `comecar()` é o mesmo nos dois: `ativo`, `aoComecar`, a tarefa esmaecida, o fantasma no ponto atual. No
    dedo, liga também o `touchmove` `{ passive: false }` na `window`, que chama `preventDefault`, com o
    mesmo `AbortController` dos outros ouvintes (sai junto, no fim);
  - o fim de um arraste começado (soltar, Esc, `pointercancel`, `blur`, `pointermove` sem o botão) arma o
    `engolirClique`, também no dedo: segurar sem andar e soltar não abre os detalhes;
  - o `pointermove` de toque tem `buttons` 1 enquanto o dedo encosta: a guarda do `pointerup` perdido vale
    para o dedo sem mudança;
  - **um dedo de cada vez** (revisão): com o dedo, os `pointermove`, `pointerup` e `pointercancel` passam por
    `soDoPonteiro(toque, pointerId, …)` e só contam os do `pointerId` do `pointerdown` (outro dedo não move,
    solta nem cancela). E o `useArraste` guarda num `ref` (`dedoPressionando`, no `ContextoDaPressao`) se há
    uma pressão de dedo viva, armada ou arrastando: o `pressionar` de outro ponteiro de toque volta logo, e
    dois dedos em duas tarefas não abrem duas pressões. Com o mouse nada muda (o filtro não vale para ele,
    e os `pointercancel` e `pointermove` sintéticos do `arrastar-tarefa.spec.ts`, de `pointerId` 0,
    continuam cancelando);
  - o ouvinte de `scroll`, que refaz o fantasma, passou a ser ligado no `comecar()` (antes, desde o
    `pointerdown`, com uma guarda `ativo`): o mesmo efeito, e a função cabe nas 80 linhas do lint.
- **O que não se arrasta no toque:** a manhã e o bloco agrupado já chamavam `aoPressionarSemArrastar`,
  cuja vigia volta logo com o toque (não mudou). **A linha da janela do grupo** (`_TarefaDoGrupo.tsx`)
  passou a chamar `aoPressionarSemArrastar` quando `evento.pointerType === "touch"`, e `aoPressionar` no
  resto: com o mouse, no largo, continua se arrastando. Por isso a 44 não precisou do que o handoff 42
  avisava sobre a folha modal (o arraste que começa numa linha): ele não começa no toque.

### A rolagem automática: onde mora e o que vale para o mouse

- **A decisão é pura**, em `model/rolagem.ts`: `sentidoDaRolagem(y, { top, bottom }): -1 | 0 | 1` (para
  cima a menos de `BORDA_ROLAGEM_ARRASTE_PX` da borda de cima, para baixo perto da de baixo, 0 no resto e
  fora do contêiner) e `pxDaRolagem(ms)` (`ROLAGEM_ARRASTE_PX_POR_S × ms / 1000`).
- **O laço** é a classe `RolagemAutomatica` (`ui/_rolagemAutomatica.ts`): `seguir(x, y)` guarda o ponto e,
  se ele está numa das faixas, pede um `requestAnimationFrame`; cada quadro acha de novo o contêiner sob o
  ponto (na pilha inteira do ponto, `elementsFromPoint`, como o `alvoSob`: o primeiro elemento com um
  ancestral, ou ele mesmo, que rola na vertical, `overflow-y` `auto` ou `scroll` com o que rolar; na Agenda,
  o das horas da `GradeHorarios`). A pilha, e não só o elemento de cima, porque no compacto o aviso de
  desfazer fica na base da tela, por cima da faixa de baixo da grade (achado da revisão). Mede o sentido e soma `pxDaRolagem(Δt)` ao
  `scrollTop` (o Δt é o do `requestAnimationFrame`; a fração que não rolou fica para o quadro seguinte).
  Para sozinho quando o ponto sai da faixa; `parar()` no fim do arraste.
- **Quem chama é a pressão**, depois de começada: `comecar()` e cada `pointermove` chamam `seguir`, e
  `encerrar()` chama `parar`. O ouvinte de `scroll` (captura) que já existia refaz o fantasma e a hora de
  destino a cada quadro rolado.
- **Vale para o mouse**, porque o código é do arraste: o mouse parado perto da borda também faz a grade
  rolar (cenário próprio, no largo a 1440 × 900). Isso fecha a parte "rolagem automática" da pendência da
  fase 14.
- **No E2E, o relógio parado segura o `requestAnimationFrame`**: nada rola sozinho sem `page.clock.runFor`.
  Os specs do mouse de hoje nunca andam o relógio no meio de um arraste, e por isso não mudaram.
- Não rola sobre a faixa "dia inteiro" nem sobre o cabeçalho (estão fora do contêiner que rola): soltar na
  faixa continua possível com o dedo logo acima da grade.

### E2E: `app/spec/e2e/suporte/toque.ts` (novo)

- `TOQUE_LONGO_MS` (500, o do app, repetido como os specs repetem os números).
- `tocarESegurar(page, ponto: PontoDeArraste): Promise<Dedo>`: confere o ponto como o `arrastar` (na janela e
  sobre o próprio elemento), pousa o `Dedo` e anda o relógio da página `TOQUE_LONGO_MS`, com o dedo parado.
  Devolve o dedo pousado (`andar`, `levantar`). Precisa do `fixarRelogio`.
- `segurarEArrastar(page, origem, destino, { antesDeSoltar? })`: os dois pontos medidos antes; segura a
  origem, anda até o destino em passos de 4 px (o `Dedo`), roda `antesDeSoltar` com o dedo ainda pousado e
  levanta. Os pontos da grade são os do mouse: `grade.noHorario(dia, minutos)` e `grade.diaInteiro(dia)`.
- `DoisDedos` (revisão): `DoisDedos.segurar(page, ponto)` pousa o primeiro dedo e anda o relógio
  `TOQUE_LONGO_MS`; `pousarOSegundo(x, y)`, `andar(qual, dx, dy)` (`qual` é `"primeiro"` ou `"segundo"`; em
  passos de 4 px, com o outro parado) e `levantar()`. O CDP não levanta um dedo só, e o `touchEnd` levanta
  todos em ordem crescente de id do toque (ver Surpresas): o segundo dedo tem o id 0 e o primeiro, o id 1
  (`ID_NO_CDP`), e por isso, no `levantar`, o segundo levanta antes do primeiro (medido: o `pointerup` do
  segundo dedo, em y 669, chega antes do do primeiro, em y 505).
- Reaproveita o `Dedo` da 41 (`suporte/dedo.ts`, sem mudança) e o `resolver` do `arrastar.ts`, que passou a
  ser exportado (uma palavra; arquivo fora do "Você possui").
- **Onde o dedo pega um bloco do Dia:** o spec usa `{ x: 60, y: 4 }` (`pegaNoTitulo`), longe da área de
  toque do ícone (até uns 31 px da borda esquerda). Pegar sobre o ícone também arrasta (o `pointerdown`
  sobe do ícone para o bloco), mas aí um clique não engolido alternaria a situação em vez de abrir os
  detalhes, e o cenário "segurar sem andar" veria menos. Na Semana compacta (sem ícone), `grade.pega`.

## Os cenários novos

`app/spec/e2e/arrastar-celular.spec.ts`: 16 cenários (13 da primeira rodada e 3 da revisão) (`test.use(CELULAR)`, o relógio fixo em 06/10/2026
10:00, o usuário 1, a massa restaurada antes de cada um e no fim), 48 s sozinho.

| Cenário | O que afirma |
|---|---|
| segurar e arrastar um bloco do Dia para outra hora | D (14:00) para 16:30: o fantasma "Movendo: D, 16:30" e D esmaecida antes de soltar; depois, "D, 16:30" com o topo em 990 min, nenhum fantasma, nenhum `dialog`; recarregar mostra "D, 16:30" |
| para a faixa "dia inteiro" | D solta na faixa de 06/10: "D" na faixa, nenhuma D na coluna |
| soltar no cabeçalho cancela | o fantasma visível sobre o título; depois, nenhum fantasma, "D, 14:00", nenhum `dialog`, nenhum `PATCH` |
| a série pergunta o escopo, "Esta tarefa" move só ela | Semana compacta de 27/09 a 03/10: a Caminhada de sáb 03/10 para as 09:00; o diálogo com 3 opções; "Caminhada, 09:00" no sábado; a sexta continua com as duas das 07:00 (a movida de 30/09 e a concluída) |
| segurar sem andar e soltar | depois do tempo, o fantasma "Movendo: D, 14:00"; levantar: nenhum fantasma, "D, 14:00", nenhum `dialog`, nenhum `PATCH`; o toque simples seguinte abre os detalhes de D |
| o dedo que anda antes do toque longo (a pendência da 41) | o dedo anda 8 px, **o relógio anda `TOQUE_LONGO_MS` depois**: nenhum fantasma; anda mais 112 px: a grade rola (o 12:00 desce mais de 50 px), nenhum fantasma; D "D, 14:00", sem esmaecer, nenhum `dialog`, nenhum `PATCH` |
| um `pointercancel` antes do toque longo | um `pointercancel` do próprio dedo (posto pela página, com o `pointerId` do `pointerdown`) logo depois do pouso e o relógio andado: nenhum fantasma, D "D, 14:00" sem esmaecer; o dedo levanta e o navegador, que não cancelou nada, faz dele um toque (os detalhes abrem); nenhum `PATCH` |
| a grade não rola com o dedo enquanto o fantasma anda | o dedo anda 144 px para baixo depois do toque longo: o fantasma "Movendo: D, 17:00" e o `scrollTop` da grade igual ao de antes; depois de soltar, "D, 17:00" e o `scrollTop` ainda igual |
| a rolagem automática com o dedo | o dedo parado 20 px acima da borda de baixo da grade e o relógio andado 1 s: o `scrollTop` cresce, o fantasma "Movendo: D, 23:30"; soltar dá "D, 23:30", com o topo depois da última hora visível no começo; recarregar mostra "D, 23:30" |
| a rolagem automática com o aviso na tela (revisão) | D movida para as 15:00 (o aviso de desfazer aparece na base); C, da faixa, segura e parada 20 px acima da borda de baixo, o relógio andado 1 s: o aviso continua na tela, o `scrollTop` cresce, o fantasma "Movendo: C, 23:30"; soltar dá "C, 23:30, concluída" |
| um segundo dedo não toma o arraste (revisão) | o primeiro dedo segura D; o segundo pousa 4 h abaixo e anda 20 px: o fantasma continua "Movendo: D, 14:00"; o primeiro anda 48 px: "Movendo: D, 15:00"; os dois levantam, o segundo antes (o `pointerup` dele chega primeiro e não solta a tarefa): "D, 15:00" e um `PATCH` só |
| segurar outra tarefa com o segundo dedo (revisão) | o primeiro segura D; o segundo pousa em C e o relógio anda `TOQUE_LONGO_MS`: o fantasma continua "Movendo: D, 14:00", C sem esmaecer; os dois levantam: "D, 14:00", "C, concluída", nenhum `PATCH` |
| a rolagem automática com o mouse | a 1440 × 900, sem toque: o mesmo, pelo `arrastar` do mouse, com o relógio andado no `antesDeSoltar` |
| a manhã não se arrasta no toque | o Plantao no Dia de 25/06: depois do tempo e de andar 40 px, nenhum fantasma; "Plantao, 23:00" com o topo em 0 min; nenhum `PATCH` |
| o bloco agrupado não se arrasta no toque | a rotina de 19/05: depois do tempo e de andar 40 px, nenhum fantasma; nenhum `PATCH` |
| as linhas da folha do grupo não se arrastam no toque | a folha aberta por um toque, o relógio andado 1 ms (handoff 42), o dedo na direita da linha de Vitaminas: depois do tempo e de andar 40 px, nenhum fantasma e a folha com `data-state="open"`; "Vitaminas, 06:15"; nenhum `PATCH` |

Os cenários da 41 sobre o dedo (`grade-celular.spec.ts`: "o dedo rola", "o toque que anda um pouco", o
toque simples) não mudaram de afirmação e passam.

## TDD (a etapa vermelha, por comportamento)

O spec e o `toque.ts` foram escritos antes do código de produto. Primeira rodada, sem nada da fase: 9 de 13
vermelhos, 8 pelo comportamento e 1 por erro do próprio cenário (o do `pointercancel`, corrigido antes de
qualquer código; ver Surpresas). Os outros 4 passavam (nada se arrastava no toque): são regressão, e o
vermelho deles veio depois, pela implementação ou por mutação.

| Comportamento | Vermelho visto |
|---|---|
| o toque longo começa o arraste (segurar sem andar) | `fantasmaDoArraste`: `Expected: "Movendo: D, 14:00"`, `element(s) not found` |
| arrastar para outra hora | `Expected: "Movendo: D, 16:30"`, `element(s) not found` |
| para a faixa | `Expected: "D"` na faixa, `element(s) not found` |
| soltar no cabeçalho | o fantasma `toBeVisible`, `element(s) not found` |
| o escopo da série | `escopo.opcoes`: `Expected: 3`, `Received: 0` |
| a grade não rola enquanto o fantasma anda | `Expected: "Movendo: D, 17:00"`, `element(s) not found` |
| a rolagem automática com o dedo | o `scrollTop`: `Expected: > 432`, `Received: 85` (o dedo rolou a grade para cima) |
| a rolagem automática com o mouse | o `scrollTop`: `Expected: > 432`, `Received: 432` |

Na ordem da implementação:

- **Passo 1 (o temporizador, sem o `touchmove`):** "segurar sem andar" ficou verde; os arrastes caíram
  pelo navegador (o dedo que anda rola e manda `pointercancel`, e o fantasma some: `Expected: "Movendo: D,
  16:30"`, `element(s) not found`; o da rolagem com o dedo, `Received: 83`); e **as linhas da folha do grupo
  ficaram vermelhas pelo comportamento** (`fantasmaDoArraste`: `Expected: 0`, `Received: 1`), o vermelho
  do item 4.
- **Passo 2 (o `touchmove`):** os quatro arrastes e "a grade não rola" ficaram verdes.
- **Passo 3 (a rolagem automática):** os dois da rolagem (dedo e mouse) ficaram verdes.
- **Passo 4 (a linha da folha no toque):** a linha ficou verde; 13 de 13.

Mutações (cada uma aplicada e desfeita por um script no scratchpad, `vaga1-mutacoes.py`; os arquivos
conferidos por `md5sum` antes e depois):

| Mutação | Falhou |
|---|---|
| M1 o dedo que anda o limiar antes do tempo não desarma (só volta) | "o dedo que anda antes": `fantasmaDoArraste` `Expected: 0`, `Received: 1` |
| M2 sem o ouvinte de `pointercancel` | "um `pointercancel` antes": `Expected: 0`, `Received: 1` |
| M3 a manhã arrastável (`arrastavel = true`) | "a manhã não se arrasta": `Expected: 0`, `Received: 1` |
| M4 o bloco agrupado chama `aoPressionar` | "o bloco agrupado não se arrasta": `Expected: 0`, `Received: 1` |
| M8 o fim do arraste do dedo não arma o `engolirClique` | "segurar sem andar": "D, 14:00" `element(s) not found` (os detalhes abriram, e a folha modal tirou a grade da árvore) |
| M9 sem o `clearTimeout` no `encerrar` | "o dedo que anda antes" e "um `pointercancel` antes": `Expected: 0`, `Received: 1` |

O vermelho do `touchmove` (passo 2), da rolagem (passo 3) e da linha (passo 4) é o da própria
implementação, acima.

### Na rodada da revisão

Os três cenários novos foram escritos antes dos consertos e rodados contra o código entregue para a
revisão; os três falharam pelo comportamento:

| Achado | Vermelho visto |
|---|---|
| o segundo dedo toma o arraste | `fantasmaDoArraste`: `Expected: "Movendo: D, 14:00"`, `Received: "Movendo: D, 18:30"` (o fantasma pulou para o segundo dedo) |
| o segundo dedo numa outra tarefa | `Expected: "Movendo: D, 14:00"`, `Received: "Movendo: C"` (começou uma segunda pressão) |
| a rolagem com o aviso na tela | o `scrollTop`: `Expected: > 432`, `Received: 432` |

Verdes depois dos consertos, 16 de 16. Mutações dos consertos (o mesmo script; os arquivos conferidos por
`md5sum` antes e depois):

| Mutação | Falhou |
|---|---|
| R1 o filtro do `pointerId` deixa tudo passar | "um segundo dedo": `Received: "Movendo: D, 18:30"` (pelo `pointermove`) |
| R1b o `pointerup` sem o filtro (os outros com ele; segunda rodada da revisão) | "um segundo dedo": `Expected: "D, 15:00"`, `Received: "D, 18:30"` (a tarefa caiu na hora do segundo dedo, que levantou antes) |
| R2 sem a guarda do `dedoPressionando` no `useArraste` | "segurar outra tarefa": `Received: "Movendo: C"` |
| R5 o `encerrar` não limpa o `dedoPressionando` | "a rolagem com o aviso na tela" (o segundo toque longo, em C, não começa): `Received: 432` |
| M2b sem o ouvinte de `pointercancel` (refeita com o filtro) | "um `pointercancel` antes": `fantasmaDoArraste` `Expected: 0`, `Received: 1` |

O cenário "um `pointercancel` antes do toque longo", desta fase, mandava um `pointercancel` sintético sem
`pointerId` (0); com o filtro, ele passaria a ser de "outro dedo". O cenário passou a mandá-lo com o
`pointerId` do `pointerdown` do dedo, como o navegador manda; a afirmação não mudou.

**Segunda rodada da revisão.** O revisor mostrou que o cenário dos dois dedos não provava o filtro do
`pointerup`: o `DoisDedos` dava ao primeiro dedo o id 0 e ao segundo o id 1, e o `touchEnd` levanta em
ordem crescente de id, então o primeiro levantava antes, e o R1 falhava só pelo `pointermove`. Os ids
passaram a ser 1 (o primeiro) e 0 (o segundo), conferidos numa sonda (apagada depois,
`vaga1-sonda-ordem.log`): `pointerdown:2@457`, `pointerdown:3@649`, `pointerup:3@669`, `pointerup:2@505` (o
segundo dedo levanta primeiro). Com isso, a mutação R1b, que tira o filtro só do `pointerup`, falha com a
tarefa na hora do segundo dedo, e o cenário verde não mudou de afirmação.

## Decisões que tomei

- **O `touchmove` é ligado quando o arraste começa, não no `pointerdown`.** O item 0 mostrou que ele vale
  posto depois do pouso; ligado só durante o arraste, o dedo que rola a grade nunca passa por um ouvinte não
  passivo (a rolagem do celular não espera o JavaScript).
- **Um motor só para o mouse e o dedo** (`acompanharPressao`), com a diferença no começar. Separar em dois
  repetiria a pega, o fantasma, o fim e o `engolir`.
- **O motor saiu do `useArraste` para `_pressao.ts`:** com o temporizador, o `touchmove` e a rolagem, a
  função passaria das 80 linhas e da complexidade 10 do lint. Os ajudantes da pega e do fantasma foram
  junto, sem mudar o que fazem.
- **A rolagem automática acha o contêiner pelo ponto, não por marca nas grades:** o ancestral do elemento
  sob o ponteiro que rola na vertical. Assim ela não precisou de atributo novo no `GradeHorarios.tsx` nem
  no `AreaDaAgenda.tsx` (fora do contrato), e só vale dentro do contêiner. Ela continua pedindo quadros
  enquanto o ponteiro está na faixa, também no fim da grade (o `scrollTop` não passa do máximo); o laço só
  para quando o ponteiro sai da faixa ou o arraste acaba.
- **A linha da janela do grupo, no toque, chama `aoPressionarSemArrastar`** (a vigia, que com o toque não
  faz nada), em vez de não chamar nada: fica dito no código que ela é, no toque, uma tarefa que não se
  arrasta, como a manhã. A regra vale em qualquer largura (o tipo do ponteiro, como decidido na montagem):
  num tablet largo com o dedo, as linhas do popover também não se arrastam.
- **Um cenário da rolagem com o mouse** no spec do celular (`test.use` com 1440 × 900 e sem toque, como a
  41 fez a 900 px): o contrato diz que a rolagem vale também para o mouse, e o `arrastar-tarefa.spec.ts`
  não devia mudar.
- **Um cenário a mais que a lista do contrato:** o `pointercancel` antes do toque longo (a regra o cita, e
  sem ele a M2 não falharia em nenhum cenário do toque).
- **(Revisão) O filtro do `pointerId` vale só para o dedo.** "Com o mouse nada muda": o mouse é um ponteiro
  só, e os specs do mouse disparam `pointercancel` e `pointermove` sintéticos sem `pointerId`.
- **O `contextmenu` do toque longo não foi tratado.** Neste Chromium emulado, segurar não dispara
  `contextmenu` nem `pointercancel` (item 0), e um tratamento sem teste que o veja seria código sem etapa
  vermelha. Ver "O que ficou pendente".

## Pendências recebidas

- **"A prova de 'o dedo não arrasta' é instantânea" (41): fechada.** O cenário "o dedo que anda antes do
  toque longo" anda o relógio `TOQUE_LONGO_MS` depois de o dedo andar 8 px e confere que nenhum fantasma
  aparece; a M1 e a M9 provam que ele falha se o temporizador não for desarmado.
- **"A folha do grupo é modal" (42): sem efeito.** As linhas da folha não se arrastam no toque, então nenhum
  arraste começa dentro dela. O cenário das linhas segue o que o handoff 42 pede: o `runFor(1)` logo depois
  de a folha abrir, e "aberta" pelo `data-state`.
- **"Vigia da manhã sem o guarda do botão" (24): não feita** (opcional). O `_usePressionarSemArrastar.ts`
  mudou só na docstring do `ehToque`; o guarda pede um cenário de mouse na manhã com o `pointerup` perdido,
  no `arrastar-tarefa.spec.ts`, que esta fase não devia mudar.
- **"Arraste … toque e rolagem automática" (14): fechada.** O toque é o toque longo desta fase, e a rolagem
  automática perto das bordas vale para o mouse e para o dedo.

## O que ficou pendente

- **Num celular de verdade, o toque longo não foi visto.** O E2E é o Chromium emulado com o dedo do CDP.
  Ali, segurar 700 ms ou 1 s de tempo real não trouxe `contextmenu` nem `pointercancel`, e o `click` veio
  depois. Um Chrome de Android pode mandar `contextmenu` no toque longo (sobre um botão sem texto
  selecionável e sem menu para mostrar, o esperado é nada acontecer). Se o arraste cair sozinho perto dos
  500 ms num aparelho, o conserto é um `contextmenu` com `preventDefault` enquanto a pressão do dedo está
  armada, no `acompanharPressao`. Vale uma conferência à mão na fase 45.
- O guarda do botão na vigia da manhã (acima).
- **O tremor do dedo contra o limiar** (anotação do revisor): o dedo que anda `LIMIAR_ARRASTE_PX` (5 px)
  antes do tempo desarma o toque longo, e a folga de toque do Android é de 8 dp (uns 21 px no Pixel 7). Um
  dedo que treme mais de 5 px nos 500 ms não arrasta; se isso acontecer no aparelho, a saída é um limiar
  próprio do dedo, no §9.
- **O laço do `requestAnimationFrame` não para na desmontagem** (anotação do revisor): se a grade sair da
  tela no meio de um arraste com a rolagem automática ligada, o laço continua pedindo quadros (sobre um
  contêiner que já não está no documento, sem efeito) até o arraste acabar (`pointerup`, `blur`).

## Números medidos

- O item 0 (acima): o `scrollTop` da grade no Dia de 06/10, no Pixel 7, abre em 432 (09:00 no topo, 48 px
  por hora); o dedo que sobe 150 px sem o `touchmove` o leva a 525; com ele, fica em 432.
- A rolagem automática chega ao fim do dia em menos de 1 s de relógio: do D das 14:00, com o dedo 20 px
  acima da borda de baixo, o fantasma termina em "D, 23:30" (24 px acima da meia-noite) com o relógio andado
  1 s.
- `arrastar-celular.spec.ts`: 13 cenários e o `preparar-banco` em 48 s, sozinho; com os 3 da revisão, 16 em
  1,0 min.

## Arquivos fora do "Você possui"

- `app/spec/e2e/suporte/arrastar.ts`: o `resolver` passou a ser exportado (uma palavra e uma frase na
  docstring), para o `toque.ts` conferir os pontos do dedo como o mouse confere, sem repetir o código.
- `docs/design.md` §5.3: uma frase da fase 41 ("O dedo não arrasta (o toque longo é da fase 44)") passou a
  apontar para o §5.8; o resto do §5.3 não mudou.
- `app/src/features/grade-horarios/README.md` (revisão): os dois trechos que diziam que o toque não arrasta e
  que a linha da janela do grupo se arrasta sempre.
- `app/src/features/grade-horarios/ui/_interacoes.ts`: só as docstrings do `aoPressionar` e do
  `aoPressionarSemArrastar` (a linha do grupo no toque), a mesma mudança da cópia em
  `mover-tarefa/ui/EncaixeArraste.ts`.
- Li além do "Leia": o `CLAUDE.md` da raiz (igual ao da principal); `app/spec/e2e/suporte/dedo.ts` (citado no
  pedido), `GradeHorarios.ts`, `DialogoEscopo.ts`, `Cabecalho.ts`, `relogio.ts`, `sessao.ts` e `massa.ts`;
  o `grade-celular.spec.ts` (os cenários do dedo) e o cenário do grupo do `tarefa-celular.spec.ts` (a
  massa da rotina e o `runFor(1)`); o `playwright.config.ts`, o `eslint.config.js` e o `spec/tsconfig.json`;
  o `GradeHorarios.tsx` (o contêiner que rola) e o `AlternadorDaSituacao.tsx` (a área de toque do ícone).

## Verificação (depois da revisão e da última mudança no código)

Segunda rodada da revisão. O código de produto não mudou desde a primeira; a última mudança foi no E2E (os
ids do `DoisDedos` e o comentário do cenário dos dois dedos); depois dela, só este handoff. Os arquivos da
fase no índice (`git add`, sem commit; o `decisoes.md`, do subcoordenador, fora dele) antes do
`check:static`. Um comando por vez, nunca as duas suítes juntas. Logs no scratchpad (`vaga1-r2-*.log` e
`vaga1-e2e-44b.log`).

| Comando | Resultado |
|---|---|
| `pnpm -C api check:static` | passou: type-coverage 100 % (11828 de 11828), deps sem violação (98 módulos, 304 dependências), Semgrep 8/8 testes das regras e 0 achados em 85 arquivos |
| `pnpm -C api test` | 37 arquivos, 881 testes passaram |
| `pnpm -C app typecheck` | passou (com o `typecheck:e2e`) |
| `pnpm -C app lint` | passou, 0 avisos |
| `pnpm -C app test:e2e` | **372 passaram** em 13,7 min (das 13:17 às 13:30, com o `preparar-banco`; o `arrastar-celular.spec.ts` com os 16 cenários), **nenhum `flaky`** |

### Primeira rodada da revisão

Depois dos três consertos (o código de produto é o de agora): os quatro comandos baratos passaram (881
testes na API), e o `pnpm -C app test:e2e` deu 370 aprovados em 15,2 min (das 12:49 às 13:05) e 2 `flaky`,
os dois no carregamento da página, não no arraste, aprovados na repetição: `arrastar-tarefa.spec.ts:634` ("a
parte da manhã não se arrasta"), com o tempo esgotado no `fill` do e-mail do login (a página de login em
branco, a falha de infraestrutura conhecida); e `tarefa-celular.spec.ts:264` ("o toque num bloco abre
'Detalhes da tarefa' pela base…"), com o título da casca (`banner` › `h1`) que não apareceu em 5 s depois do
login (`vaga1-e2e-44.log`).

### Antes da revisão

Os quatro comandos baratos passaram (881 testes na API), e os specs tocados passaram um por vez:
`arrastar-celular` (14, com o setup), `arrastar-tarefa` (25), `grade-celular` (12), `tarefa-celular` (12),
`bloco-agrupado` (6), `cores-agenda` (12), `desfazer` (15), `jornada` (2), `nao-fiz` (17) e
`repeticao-gravada` (11).

## Surpresas

- **O toque que segue um `pointercancel` posto pela página é um toque para o navegador.** A primeira versão
  do cenário do `pointercancel` procurava D depois de o dedo levantar e falhou com `element(s) not found`:
  o navegador mandou o `click`, os detalhes abriram como folha modal e tiraram a grade da árvore de
  acessibilidade (o mesmo tropeço dos handoffs 12 e 42). O cenário passou a conferir D antes de levantar e
  os detalhes depois. Foi corrigido antes do código de produto.
- **Neste Chromium emulado não há toque longo do navegador:** segurar 1 s de tempo real sem andar e levantar
  dá `pointerdown`, `pointerup` e `click`, sem `contextmenu`. Por isso o "segurar sem andar e soltar"
  depende do `engolirClique` (a M8 prova).
- **Os `pointermove` de toque dentro da folga chegam sem `touchmove`:** o primeiro `touchmove` é o que passa
  da folga e decide a rolagem, e ele é cancelável. Por isso o limiar do dedo (5 px) desarma o temporizador
  antes de o navegador decidir.
- **(Revisão) O CDP não levanta um dedo só.** Um `touchMove` sem um dos dedos na lista não o levanta (nenhum
  `pointerup` chega), e o `touchEnd` não aceita pontos e levanta todos, **em ordem crescente de id do
  toque**, e não na ordem da lista (`vaga1-sonda-dois.log`, a sonda do revisor `vaga1-rev2-sonda.log` e
  `vaga1-sonda-ordem.log`). Na primeira rodada da revisão eu li a ordem da lista, e o cenário dos dois
  dedos passava no vazio para o `pointerup` (achado da segunda rodada; ver TDD). O `DoisDedos` dá ao
  segundo dedo o id menor.
- **O contrato não citava o `Dedo` (`suporte/dedo.ts`) nem o `GradeHorarios.ts`**, que o `toque.ts` e o spec
  usam; o pedido da fase citava o `Dedo`.
- Os arquivos editados por script ficaram com LF; o git avisa e normaliza no commit, como nas fases
  anteriores.
