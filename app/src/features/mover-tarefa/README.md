# mover-tarefa

Arrastar e soltar uma tarefa para outro dia ou horário, sem abrir formulário
(design §5.8). Pointer Events próprios, sem biblioteca (handoff 01, seção A).
Mover é o `PATCH /tarefas/:id` de data e hora (`tarefaService.mover`): o app
não calcula o resultado de um escopo, só manda, e a grade recarregada manda.
O arraste manda só a hora: a API mantém a duração (handoff 21), e o app só a
usa para desenhar.

## Interface pública

- `ArrastarTarefas({ children })`: envolve a grade da visão e chama
  `children(arraste)` com o encaixe. Precisa estar dentro do
  `ProvedorOcorrencias` e do `ProvedorAlteracoes`. Põe na tela o fantasma, o
  diálogo de escopo ("Mover tarefa recorrente"). A falha vai para o aviso do
  canto (`useAlteracoes().avisarFalha`), mostrado pela feature `desfazer-tarefa`.
- `EncaixeArraste` (o que as grades recebem; elas declaram a mesma forma):
  - `aoPressionar(ocorrencia, evento, aoComecar?)`: o `pointerdown` de uma
    tarefa. `aoComecar` roda quando o arraste começa (o popover do bloco
    agrupado se fecha);
  - `aoPressionarSemArrastar(evento)`: o `pointerdown` de uma tarefa que não
    se arrasta (a manhã da que atravessa a meia-noite, no Dia e na Semana):
    nada anda, mas, se o ponteiro andar `LIMIAR_ARRASTE_PX` antes de soltar,
    o clique seguinte é engolido (não abre a criação na coluna nem os
    detalhes); sem andar, o clique passa;
  - `arrastada`: a chave da ocorrência sendo arrastada, ou `null` (o original
    fica esmaecido);
  - `exibir(ocorrencias)`: as ocorrências com a solta já no destino
    (atualização otimista), enquanto o escopo ou a API não respondem.

## Contrato com as grades

As zonas de soltar levam `data-alvo-arraste` e `data-data="AAAA-MM-DD"`:

| Zona | `data-alvo-arraste` | Destino |
|---|---|---|
| Coluna de horários (Dia e Semana) | `grade` | o dia da coluna e a hora do passo |
| Célula da faixa "dia inteiro" | `faixa` | o dia, sem hora |

## Como funciona

1. `pointerdown` (botão principal) numa tarefa guarda a pega (o ponto da
   tarefa sob o ponteiro) e liga `pointermove`, `pointerup`,
   `pointercancel`, `keydown` e `scroll` na janela (`acompanharPressao`, em
   `ui/_pressao.ts`).
2. Com o mouse, o arraste só começa depois de `LIMIAR_ARRASTE_PX` (5 px):
   antes disso, soltar é um clique e abre os detalhes. Com o dedo
   (`pointerType` "touch", fase 44), começa no **toque longo**: um
   temporizador de `TOQUE_LONGO_MS` (500 ms, o `setTimeout` da página, que o
   `page.clock` do E2E anda) armado no `pointerdown`; se o dedo andar o
   limiar antes, ou vier `pointercancel` (o navegador começou a rolar) ou
   `pointerup`, ele é desarmado e nada acontece (o toque simples vira clique,
   o dedo que anda rola a grade). Começado com o dedo, um `touchmove` não
   passivo com `preventDefault` impede a página de rolar até o fim do
   arraste. Um dedo de cada vez: a pressão do dedo só ouve o `pointerId`
   dele (outro dedo não a move, solta nem cancela), e, enquanto ela está
   viva, outro dedo numa tarefa não começa outra. Não se arrastam com o dedo: a manhã da que atravessa a
   meia-noite e o bloco agrupado (nem com o mouse) e as linhas da janela do
   grupo (`TarefaDoGrupo` chama `aoPressionarSemArrastar` no toque). Começado, um fantasma
   `position: fixed` num portal segue o ponteiro, com `pointer-events: none`
   e o nome "Movendo: título[, hora de destino]", na cor da tarefa
   (`useCorDaTarefa` de `@/entities/categoria`, esmaecida e riscada na
   concluída; em contorno na "Não fiz", como na grade). Sobre uma coluna de
   horários, ele tem a altura da duração da tarefa (`alturaNaColuna`: a
   inteira, também a da que atravessa a meia-noite, pega pela noite; vinda
   da faixa, a duração que ela guardou, fase 56, e `DURACAO_PADRAO_MINUTOS`
   só na que não tem duração; no mínimo `MINUTOS_MINIMOS_BLOCO`);
   fora dela, a altura da tarefa pega.
3. O alvo sai de `document.elementsFromPoint(x, y)`: a primeira zona marcada
   na pilha do ponto. A hora de destino (`destinoDoArraste`, em `model/`):
   - vinda da grade: `round((clientY − pega − topoDaColuna) / pxPorPasso) ×
     PASSO_ARRASTE_MINUTOS`, com `topoDaColuna` e a altura medidos no
     `pointerup` contra a coluna de destino (resiste à rolagem e põe 10:07
     no passo);
   - vinda da faixa: `floor((clientY − topoDaColuna) / pxPorPasso) ×
     PASSO_ARRASTE_MINUTOS`, o passo sob o ponteiro;
   - sempre entre 00:00 e 23:45.
   Com o ponteiro (o mouse ou o dedo) a menos de `BORDA_ROLAGEM_ARRASTE_PX`
   (48 px) da borda de cima ou de baixo do contêiner que rola sob ele (o das
   horas), a grade **rola sozinha** naquela direção a
   `ROLAGEM_ARRASTE_PX_POR_S` (480 px/s), quadro a quadro
   (`requestAnimationFrame`, em `ui/_rolagemAutomatica.ts`; a decisão pura é
   `sentidoDaRolagem` e `pxDaRolagem`, em `model/rolagem.ts`), enquanto ele
   fica ali; cada rolagem refaz o fantasma e o destino.
4. Esc e `pointercancel` cancelam sem soltar. Para o fantasma não ficar preso
   se o `pointerup` se perder (Alt+Tab, uma notificação do sistema), a
   janela perder o foco (`blur`) ou um `pointermove` sem o botão principal
   (`buttons & 1 === 0`) também cancelam. O `click` que o navegador manda
   depois de um arraste (ou de um cancelamento) é engolido por um `ref`
   (captura na janela), nunca por `setTimeout`; o próximo `pointerdown`
   desarma.
5. Ao soltar: no mesmo dia e na mesma hora, nada. Senão a tarefa aparece no
   destino, com a duração que a API vai manter (`comMovimento` desenha o
   término: a hora nova mais a duração, também a guardada da que vem da
   faixa, ou `DURACAO_PADRAO_MINUTOS` vinda da faixa sem duração; na faixa,
   nenhum término, e a duração que ela leva, que a faixa já mostra antes de
   a API responder, fase 56); a de série pergunta o escopo ("cancelado" a
   devolve, sem API).
   O `PATCH` leva só o que mudou (`data` só quando o dia muda) e, na série,
   o `escopo` e a `dataOriginal`. Depois do sucesso: `registrar(id,
   "mover")` e `recarregar()`; na falha, a tarefa volta e aparece o aviso
   "Não foi possível mover a tarefa." (no canto, no lugar do aviso de desfazer).

## Segmentos

- `model/`: puro. `destinoDoArraste`, `mesmoLugar`, `mudancasDoMovimento`,
  `comMovimento`, `alturaNaColuna` e a rolagem automática
  (`sentidoDaRolagem`, `pxDaRolagem`).
- `ui/`: `ArrastarTarefas`, o motor do ponteiro (`_useArraste`, que liga cada
  pressão ao `acompanharPressao` de `_pressao`, com o toque longo, e à
  `RolagemAutomatica` de `_rolagemAutomatica`), o fluxo
  depois de soltar (`_useMover`), o fantasma (`_FantasmaArraste`, que lê uma
  loja própria para andar o ponteiro não redesenhar as grades, e
  `_CaixaDoFantasma`, o bloco na cor da tarefa), o alvo sob o
  ponteiro (`_alvoSob`), a tarefa que não se arrasta
  (`_usePressionarSemArrastar`). O aviso de falha é mostrado por
  `desfazer-tarefa`.
