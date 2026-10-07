# mover-tarefa

Arrastar e soltar uma tarefa para outro dia ou horário, sem abrir formulário
(design §5.8). Pointer Events próprios, sem biblioteca (handoff 01, seção A).
Mover é o `PATCH /tarefas/:id` de data e hora (`tarefaService.mover`): o app
não calcula o resultado de um escopo, só manda, e a grade recarregada manda.

## Interface pública

- `ArrastarTarefas({ children })`: envolve a grade da visão e chama
  `children(arraste)` com o encaixe. Precisa estar dentro do
  `ProvedorOcorrencias` e do `ProvedorAlteracoes`. Põe na tela o fantasma, o
  diálogo de escopo ("Mover tarefa recorrente"). A falha vai para o aviso do
  canto (`useAlteracoes().avisarFalha`), mostrado pela feature `desfazer-tarefa`.
- `EncaixeArraste` (o que as grades recebem; elas declaram a mesma forma):
  - `aoPressionar(ocorrencia, evento, aoComecar?)`: o `pointerdown` de uma
    tarefa. `aoComecar` roda quando o arraste começa (o "+N mais" se fecha);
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
| Célula do Mês | `mes` | o dia, mantendo a hora |

## Como funciona

1. `pointerdown` (botão principal) numa tarefa guarda a pega (o ponto da
   tarefa sob o ponteiro) e liga `pointermove`, `pointerup`,
   `pointercancel`, `keydown` e `scroll` na janela.
2. O arraste só começa depois de `LIMIAR_ARRASTE_PX` (5 px): antes disso,
   soltar é um clique e abre os detalhes. Começado, um fantasma
   `position: fixed` num portal segue o ponteiro, com `pointer-events: none`
   e o nome "Movendo: título[, hora de destino]".
3. O alvo sai de `document.elementsFromPoint(x, y)`: a primeira zona marcada
   na pilha do ponto. A hora de destino (`destinoDoArraste`, em `model/`):
   - vinda da grade: `round((clientY − pega − topoDaColuna) / pxPorPasso) ×
     PASSO_ARRASTE_MINUTOS`, com `topoDaColuna` e a altura medidos no
     `pointerup` contra a coluna de destino (resiste à rolagem e põe 10:07
     no passo);
   - vinda da faixa: `floor((clientY − topoDaColuna) / pxPorPasso) ×
     PASSO_ARRASTE_MINUTOS`, o passo sob o ponteiro;
   - sempre entre 00:00 e 23:45.
4. Esc e `pointercancel` cancelam sem soltar. Para o fantasma não ficar preso
   se o `pointerup` se perder (Alt+Tab, uma notificação do sistema), a
   janela perder o foco (`blur`) ou um `pointermove` sem o botão principal
   (`buttons & 1 === 0`) também cancelam. O `click` que o navegador manda
   depois de um arraste (ou de um cancelamento) é engolido por um `ref`
   (captura na janela), nunca por `setTimeout`; o próximo `pointerdown`
   desarma.
5. Ao soltar: no mesmo dia e na mesma hora, nada. Senão a tarefa aparece no
   destino; a de série pergunta o escopo ("cancelado" a devolve, sem API).
   O `PATCH` leva só o que mudou (`data` só quando o dia muda) e, na série,
   o `escopo` e a `dataOriginal`. Depois do sucesso: `registrar(id,
   "mover")` e `recarregar()`; na falha, a tarefa volta e aparece o aviso
   "Não foi possível mover a tarefa." (no canto, no lugar do aviso de desfazer).

## Segmentos

- `model/`: puro. `destinoDoArraste`, `mesmoLugar`, `mudancasDoMovimento` e
  `comMovimento`.
- `ui/`: `ArrastarTarefas`, o motor do ponteiro (`_useArraste`), o fluxo
  depois de soltar (`_useMover`), o fantasma (`_FantasmaArraste`, que lê uma
  loja própria para andar o ponteiro não redesenhar as grades), o alvo sob o
  ponteiro (`_alvoSob`). O aviso de falha é mostrado por `desfazer-tarefa`.
