# Handoff: Fase 51 — O Backlog no celular: compacto e toque longo

Estado: **completa**, com a rodada 1 de correções (um dedo de cada vez; a borda só rola na direção do
ponteiro; um comentário velho). Só app e documento; a API, a massa e o setup do E2E não mudaram.

## O que ficou pronto

Abaixo de 1024 px, cada lista do quadro tem quase a largura da tela, com um pedaço da seguinte à vista, e a
rolagem do quadro para no começo de cada lista (`scroll-snap`); só o quadro rola para o lado. Os detalhes, o
Agendar e a confirmação de excluir abrem numa folha pela base. O dedo arrasta um cartão pelo toque longo
(500 ms), e perto das bordas o quadro rola para o lado e a lista rola na vertical; essa rolagem das bordas vale
também para o arraste do mouse no largo, nas bordas do quadro.

## Contratos para a próxima fase

### `@/features/quadro-backlog` (por dentro; a fachada não mudou)

- **O compacto é só CSS** (`max-largo:`, sem `sm:`/`md:`/`lg:` nas mesmas propriedades):
  - o quadro (`QuadroBacklog`): `max-largo:snap-x max-largo:snap-mandatory max-largo:scroll-pl-4`;
  - a lista (`_ColunaDoQuadro`): `max-largo:w-[calc(100vw-3rem)] max-largo:min-w-75 max-largo:snap-start`.
    No Pixel 7, 364 px; a 360 px, 312 px. A lista em que a rolagem para começa a 16 px da borda do quadro.
- **O dedo arrasta pelo mesmo motor do mouse** (`acompanharPressao`, `_pressaoDoCartao.ts`), como em
  `mover-tarefa`:
  - `_useArrasteCartao` aceita o botão principal do mouse ou o dedo (`arrasta(evento)`: `button === 0` e
    `pointerType` "mouse" ou "touch"; a caneta, não);
  - no dedo, o `pointerdown` arma `setTimeout(comecar, TOQUE_LONGO_MS)`. O `pointermove` que passa de
    `LIMIAR_ARRASTE_PX` antes disso desarma, e o `pointercancel` e o `pointerup` também;
  - começado, liga um `touchmove` `{ passive: false }` com `preventDefault`, no mesmo `AbortController`;
  - o fim de um arraste começado arma o `engolirClique` também no dedo: o toque simples abre os detalhes pelo
    `onClick` de sempre, e segurar sem andar e soltar não abre;
  - **um dedo de cada vez** (rodada 1, a cópia do da 44): com o dedo, os `pointermove`, `pointerup` e
    `pointercancel` só contam se são do `pointerId` do `pointerdown` (`soDoPonteiro`). O `ContextoDaPressao`
    ganhou `dedoPressionando` (um `ref` do `_useArrasteCartao`), ligado no começo de uma pressão de dedo e
    desligado no `encerrar`; com ele ligado, o `aoPressionar` de outro dedo volta logo. Com o mouse nada muda.
  - Helpers novos no arquivo, para a função caber nas 80 linhas do lint: `pegaDe(evento)`, `limparATela`,
    `soDoPonteiro` e `escutarAJanela(signal, { mover, soltar, cancelar, teclar }, toque, pointerId)`.
- **`RolagemDoQuadro`** (`ui/_rolagemDoQuadro.ts`, novo) é a rolagem das bordas, para o mouse e para o dedo:
  - `seguir(x, y)` a cada movimento: com o ponteiro a menos de `BORDA_ROLAGEM_ARRASTE_PX` da borda esquerda
    ou direita do `section` do quadro, ele rola para aquele lado. Com o ponteiro perto da borda de cima ou de
    baixo da parte da lista que rola (achada por `elementsFromPoint`, até o quadro), ela rola na vertical;
  - roda por `requestAnimationFrame` a `ROLAGEM_ARRASTE_PX_POR_S` e para sozinha quando o ponteiro sai da
    faixa;
  - **uma borda só rola na direção do ponteiro** (rodada 1): `new RolagemDoQuadro(quadro, origem)`, com o
    ponto do `pointerdown`. Em cada eixo, perto de uma borda, só rola se o ponteiro está pelo menos
    `LIMIAR_ARRASTE_PX` mais perto dela do que na origem (`sentidoNaFaixa(ponto, origem, inicio, fim)`, sem
    estado guardado), com o mouse e com o dedo. O cartão pego já dentro da faixa e levado para baixo, ou para o
    outro lado, não rola nada;
  - `comecar()` desliga o `scroll-snap` do quadro (`style.scrollSnapType = "none"`) e `parar()` o devolve
    (`""`); o quadro então para na lista mais perto. Sem isso, o `snap` desfaria cada passo da rolagem;
  - o `_alvoNoQuadro` já media a cada `scroll`, e não mudou.
- O `_CartaoItem` **não mudou**: o toque não pediu nada no cartão, e ele continua no limite de complexidade.

### `@/features/detalhes-item-backlog` (por dentro)

- **`_JanelaDoItem({ rotulo, aoFechar, children })`** (novo) escolhe a janela pelo `useLayoutCompacto()`:
  - no largo, o `Dialog`/`DialogContent` de antes, com as mesmas classes;
  - no compacto, o `Sheet`/`SheetContent` `side="bottom"`: de lado a lado, `max-h-[90svh]`, `overflow-y-auto`,
    `rounded-t-2xl`, sem o × do shadcn, com o `aria-label` da etapa;
  - como o `PopoverOuFolha`, a folha leva `style={ESTILO_DA_FOLHA}` (deixa livre na base o espaço do aviso de
    desfazer), e o `onInteractOutside` ignora o toque no aviso (`porCimaDasFolhas`);
  - o `DialogTitle` das etapas "Agendar" e "Excluir item?" vale dentro da folha, porque é o mesmo `Dialog` do
    Radix.
- `_DialogoAberto` só troca o `Dialog` pelo `JanelaDoItem`. Os nomes das janelas ("Detalhes do item",
  "Agendar" / "Não fiz e agendar de novo", "Excluir item?") ficaram, e o `DialogoItemBacklog.ts` não mudou.

### Page objects e suporte (`app/spec/e2e/suporte/`)

- `Backlog.ts`, só acréscimos:
  - `CartaoBacklog.tocar()` (o `tap` no título);
  - `ColunaBacklog.caixaDaRolagem()`, `rolagemDaLista()` e `rolagemMaxima()`, sobre a parte da lista que rola (o
    pai do `ul` "Itens de X");
  - `ColunaBacklog.trazerParaAVista()` (rodada 1): o `scrollIntoView` da lista, que no compacto a põe em foco.
  - O `segurarACarga()` e o `erroDaCarga` não mudaram, porque a fase não os usa (as duas pendências da 50
    continuam).
- **`painel.ts`:** `semRolagemHorizontalNoPainel(page, exceto?)`. O segundo argumento, opcional, é o contêiner
  que rola para o lado de propósito, e fica de fora da conferência; o que está dentro dele continua dentro.
  Sem ele, a conferência é a de antes. No Backlog: `semRolagemHorizontalNoPainel(page, pagina.quadro)`.

### Para a 52

- O quadro do celular e o toque estão no design (§5, §5.13 e §9). O "Ainda não está na tela o arraste pelo
  toque (fase 51)" saiu.

## TDD

- **`backlog-celular.spec.ts`:** os cenários foram escritos antes do código, com os page objects. Vermelho em
  **9 de 9, pelo comportamento**:
  - a lista com 272 px, quando o mínimo era 350,2;
  - sem `snap`, a lista seguinte a 65 px da borda, e não a 16;
  - o diálogo centrado (`x` 16, e não 0) nos dois cenários da folha;
  - nenhum fantasma no toque longo (`element(s) not found`), nos dois cenários de arraste;
  - o quadro sem rolar na borda (`Received: 0`);
  - a lista sem rolar na base (`Received: 0`);
  - no largo, Saúde fora da vista (`Received: 1680`, para um máximo de 1424).
- **Depois do código, o cenário do `snap` virou dois** (ver Surpresas), e o spec tem 10 cenários:
  - "o dedo que anda para o lado antes do toque longo rola o quadro" passaria no código antigo, em que o dedo
    não fazia nada;
  - "a rolagem para no começo da lista seguinte" passou a usar a roda para o lado.
- **As quebras**, cada uma aplicada e desfeita por script (`mutacoes51.py`, no scratchpad), com o `md5`
  conferido:

| Quebra | Cenário | Falhou |
|---|---|---|
| M1: o dedo que anda o limiar antes do tempo não desarma | o dedo que anda para o lado | `fantasma` `Expected: 0`, `Received: 1` |
| M2: a lista sem `max-largo:snap-start` | a rolagem para no começo da lista | `Expected: 16`, `Received: 142` |
| M3: o fim do arraste do dedo não arma o `engolirClique` | segurar sem andar e soltar | os detalhes abriram (`Expected: 0`, `Received: 1`) |
| M4: a folha sem `ESTILO_DA_FOLHA` | o aviso de desfazer sobre a folha | "as ações, acima do aviso": `Received: false` |
| M5: o `onInteractOutside` sem `preventDefault` | o aviso de desfazer sobre a folha | a folha fechou (`data-state` `element(s) not found`) |
| M6: sem `rolagem.comecar()` (o `snap` ligado no arraste) | a borda direita no celular | o quadro não rolou (`Received: 0`) |
| M7: o `parar()` não devolve o `snap` | a borda direita no celular | Casa a −76 px, e não a 16 |

- **Na primeira entrega, a M1 e a M4 não falharam**, e os cenários foram consertados antes do verde final:
  - **M1:** o dedo andava 250 px de uma vez. Passada a folga, o `pointercancel` do navegador também desarma.
    Agora o dedo anda 8 px, o relógio anda `TOQUE_LONGO_MS` e só depois o dedo segue, como na fase 44;
  - **M4:** o `porCima` olhava "Excluir", que fica na primeira das duas linhas das ações, acima do aviso
    mesmo sem o espaço. Agora olha "Agendar", que fica na linha de baixo.

### Na rodada 1 de correções

Os três cenários novos foram escritos antes dos consertos, e os três ficaram **vermelhos pelo comportamento**:

| Cenário | Vermelho visto |
|---|---|
| um segundo dedo na tela não move nem solta o cartão do primeiro | "o fantasma fica com o primeiro dedo": a caixa do fantasma pulou para o segundo dedo |
| segurar outro cartão com o segundo dedo não começa outro arraste | `Expected: "Movendo: Estudar direito administrativo"`, `Received: "Movendo: Atualizar o currículo"` |
| o toque longo na faixa da borda esquerda que desce uma posição não rola o quadro | "o quadro não rolou": `Expected: 1128`, `Received: 660` |

Verdes depois: 13 cenários. As quebras dos consertos, no mesmo esquema (`mutacoes51r1.py`, com o `md5`
conferido):

| Quebra | Cenário | Falhou |
|---|---|---|
| R1b: o `pointerup` sem o filtro do `pointerId` (os outros com ele) | um segundo dedo na tela | o cartão caiu em Casa, onde o segundo dedo levantou (os títulos de Carreira) |
| R5: o `encerrar` não desliga o `dedoPressionando` | segurar outro cartão com o segundo dedo | o toque longo seguinte, com os dois dedos já fora, não arrastou (`element(s) not found`) |
| D1: a borda esquerda rola sem olhar a direção | a faixa da borda esquerda | `Expected: 1128`, `Received: 660` |

No fim do cenário dos dois dedos em cartões diferentes entrou um toque longo novo, com os dois dedos já fora,
para a R5 ter onde falhar.

## Decisões que tomei

- **Não criei o `_useArrasteToqueCartao.ts` do contrato.** O toque é o começo de um motor só, como em
  `mover-tarefa` (decisão da 44): um hook à parte repetiria a pega, o fantasma, o fim e o `engolirClique`. O
  que é do toque mora no `acompanharPressao`, e a rolagem das bordas, em `_rolagemDoQuadro.ts`, também em
  `ui/**`.
- **As bordas são as do `section` do quadro, para os dois ponteiros.** No compacto, o quadro vai de lado a lado,
  então as bordas dele são as da tela. A faixa é a `BORDA_ROLAGEM_ARRASTE_PX` (48), e não os "~40 px" do
  contrato, porque não inventei número. A velocidade é a `ROLAGEM_ARRASTE_PX_POR_S`.
- **A lista também rola com o mouse**, perto da borda de cima ou de baixo, como a grade (§5.8). Não muda os
  specs do mouse: só rola a lista que transborda, e o relógio parado segura o `requestAnimationFrame`.
- **Uma borda só rola na direção do ponteiro.** Decisão do subcoordenador na rodada 1, a partir do achado do
  revisor. No Pixel 7, com a lista 2 em foco, o cartão vai de x 24 a 372, e a faixa da esquerda de 0 a 48:
  segurar o começo do título para descer o cartão uma posição corria o quadro para a lista 1. A regra vale para
  os dois eixos e os dois ponteiros. O arraste que começa fora da faixa se comporta como antes, e os cenários
  das bordas não mudaram.
- **Um dedo de cada vez**, na rodada 1: a cópia do da 44, como pediu o subcoordenador, a partir do achado do
  revisor (o `pointerup` de um segundo dedo soltava o cartão do primeiro no ponto dele).
- **O `snap` fica desligado enquanto o cartão anda**, por `style` no quadro. Com ele, cada passo da rolagem
  automática voltava à lista em foco (M6), e ao soltar o quadro se alinha na mais perto (M7).
- **O `snap` vale só no compacto** (`max-largo:`). No largo, o quadro rola livre, como na 48.
- **A lista em foco começa a 16 px da borda** (`scroll-pl-4`, o `p-4` do quadro). Sem isso, a primeira lista se
  alinharia a 0 e o recuo sumiria.
- **"Fechar deslizando" (cenário 3) não foi feito.** É um gesto além do toque longo (decisão 9 da v3 e "Não
  faça" do contrato), e o `Sheet` do shadcn não o tem. Fecham a folha: o toque fora, Esc e "Fechar".
- **Os cenários vão além da lista do contrato**, porque a regra 3 pede o que eles conferem:
  - o dedo que anda antes do tempo não arrasta;
  - segurar sem andar e soltar não abre (o pedido do subcoordenador);
  - o aviso de desfazer sobre a folha;
  - a lista que rola na vertical, numa tela de 412 × 400.
- **O cenário 2 confere o `snap` com a roda** (`rolarQuadroParaOLado`), e não com o dedo (Surpresas).
- **`semRolagemHorizontalNoPainel` ganhou o `exceto`.** O quadro rola para o lado de propósito, e a conferência
  de sempre o reprovaria.

## Desvios do contrato

- `_useArrasteToqueCartao.ts`: não existe (ver Decisões).
- **Cenário 3:** sem "fechar deslizando".
- **Cenário 2:** o alinhamento do `snap` é provado pela roda, e não pelo dedo.
- **Regra 4:** a faixa é de 48 px (a constante), e não de ~40.
- **Regra 4, com o mouse:** a lista também rola na vertical, perto da borda de cima ou de baixo. A emenda só
  falava do quadro na horizontal; é a rolagem das bordas, e a §5.13 a descreve assim.
- **Regra 4, a direção** (rodada 1): a borda só rola quando o ponteiro anda na direção dela.
- **Fora do "Você possui":**
  - `app/spec/e2e/suporte/painel.ts`, o `exceto` opcional;
  - os READMEs de `quadro-backlog` e de `detalhes-item-backlog`;
  - `docs/design.md`: a abertura da §5, a §5.13 e três linhas da §9.

## O que ficou pendente

- **O `touchmove` `{ passive: false }` é ligado depois do `touchstart`**, quando o toque longo vence, como na
  grade (44). No Chromium emulado ele impede a rolagem; no Chrome do Android há o risco de o navegador já ter
  decidido o gesto. Fica para a conferência no celular (decisão do subcoordenador).
- **A regra da direção só tem cenário "não rola" na borda esquerda.** A da direita e a vertical são o mesmo
  código, e os cenários das bordas só provam que elas rolam quando o ponteiro vai na direção delas.
- **Num celular de verdade, nada foi visto.** Valem as pendências da 44: o `contextmenu` do toque longo no
  Android, e o limiar de 5 px contra o tremor do dedo. Também não foi visto o `snap` depois da rolagem do
  dedo, que o Chromium emulado não faz.
- **O Agendar na folha a 360 px com "(dia seguinte)" não foi medido.** É o `CamposHorario` da pendência da 42,
  que pode rolar para o lado dentro da folha. A folha fica num portal, fora do `main`, e o
  `semRolagemHorizontalNoPainel` não a vê.
- As pendências da 50 sobre o `segurarACarga()` e o `erroDaCarga` continuam, porque esta fase não os usa.
- **A faixa vertical morta no cartão cortado** (revisor, rodada 1): como a origem da regra da direção não
  muda, quem pega o cartão cortado no topo (ou na base) da parte que rola, a menos de 5 px da borda, não
  faz a lista rolar para aquele lado até soltar e pegar de novo. Na horizontal não acontece. É o preço da
  regra sem estado guardado; aceito por ser raro (subcoordenador).

## Números medidos

- **Pixel 7 (412 × 839):**
  - a lista tem 364 px (88 % da janela), pela conta das classes, e o cenário 1 confere que passa de 85 %;
  - a seguinte aparece em 20 px, pela conta;
  - o quadro rola até 1488 px, pela conta;
  - o passo entre as listas é de 376 px, medido: a roda e o `scrollBy` param ali.
- **A folha dos detalhes, com o aviso de desfazer na tela:**
  - a caixa vai de y 208 a 839, com 631 px;
  - o espaço deixado para o aviso é de 68 px;
  - o aviso fica em y 779–823;
  - a primeira linha das ações fica em y 671–707, e "Agendar", na de baixo, em y 715–751.
- **O dedo do CDP que anda 250 px para o lado** rola o quadro 235 px. O resto é a folga do toque.
- **O `backlog-celular.spec.ts`, sozinho:** 13 cenários e o setup em 1,0 min (antes eram 10, em 48,5 s).
- **Com a lista Lazer em foco** (`trazerParaAVista`), o quadro fica em 1128 px. Sem a regra da direção, 1 s de
  relógio com o dedo na faixa da esquerda o levava a 660 px.

## Verificação

**Rodada 1 de correções.** Os comandos rodaram depois da última mudança no código (o cenário dos dois dedos
estendido); depois deles, só o design, o README e este handoff mudaram. Nesta vaga, um comando por vez:

- `pnpm -C api check:static`: passou.
  - type-coverage 100,00 % (15160 de 15160);
  - dependency-cruiser sem violações (107 módulos, 358 dependências);
  - Semgrep: 8 de 8 testes das regras, e 0 achados em 94 arquivos.
- `pnpm -C api test`: 42 arquivos, 995 testes passaram (70 s). A API não mudou.
- `pnpm -C app typecheck`: passou.
- `pnpm -C app lint`: passou, com 0 avisos.
- `pnpm -C app test:e2e`, com os mesmos 8 specs da mudança: **74 passaram em 4,3 min**, nenhum `flaky`,
  nenhuma falha. O `backlog-celular` tem agora 13 cenários. A rodada só mexeu, no suporte, no `Backlog.ts`, que
  só os quatro specs do Backlog importam.

Na primeira entrega, os mesmos comandos passaram, e o E2E deu **71 passaram em 4,4 min**, sem `flaky`.

Os specs da mudança:

- `backlog-celular`, o novo;
- os três do Backlog: `backlog-quadro`, `backlog-ciclo-vida` e `backlog-arraste-desktop`, que importam o
  `Backlog.ts` e exercitam a tela;
- os quatro que importam o `painel.ts`: `analise-celular`, `categorias-celular`, `grade-celular` e
  `jornada-celular`.

A suíte completa não rodou: a massa (`api/sql/teste/`) e o setup do E2E não mudaram, e esta não é a fase de
  entrega.

## Surpresas

- **A rolagem do dedo do CDP não para no começo da lista.** `Input.dispatchTouchEvent` rola o quadro, mas o
  fim do gesto não aplica o `snap` neste Chromium emulado: o quadro ficou em 235 px por 1,5 s de tempo real, e
  também depois de `runFor`. A roda (`mouse.wheel`), o `scrollTo` animado e o `scrollBy` param no começo da
  lista (376 px), com o mesmo CSS. Por isso o cenário do `snap` usa a roda.
- **O `pointercancel` do navegador também desarma o toque longo.** O dedo que anda muito antes do tempo nem
  chega ao limiar do app. Só o dedo que anda entre 5 e uns 15 px prova o desarme (M1).
- **No Pixel 7, as ações dos detalhes quebram em duas linhas**, e "Agendar" fica na de baixo.
- **O contrato não citava** o que a fase usou:
  - `mover-tarefa/ui/_rolagemAutomatica.ts` e `model/rolagem.ts`, o molde da rolagem das bordas;
  - `shared/shadcn/sheet.tsx` e `dialog.tsx`, `shared/ui/PopoverOuFolha.tsx` e `porCimaDasFolhas.ts`;
  - os page objects `toque.ts`, `dedo.ts`, `arrastar.ts`, `AvisoDesfazer.ts`, `sessao.ts` e `relogio.ts`, e os
    ajudantes do `tarefa-celular.spec.ts`;
  - a massa `070-backlog.sql`, o `_AcoesDoItem.tsx` e o `eslint.config.js`.
- Os arquivos editados por script ficaram com LF. O git avisa e normaliza no commit, como nas fases
  anteriores.
