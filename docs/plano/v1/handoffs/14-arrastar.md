# Handoff 14: Arrastar e soltar

Estado: **completa**, com a rodada de correção da revisão (o `pointerup` perdido e a linha da skill de
testes; ver "Depois da revisão"). Os comandos passam na vaga 2:
- `pnpm -C api check:static`: código 0, Semgrep com 0 achados (arquivos novos no índice por `git add`, sem
  commit);
- `pnpm -C api test`: 23 arquivos, 544 testes (a API não mudou; rodado antes da revisão, que também não a
  tocou);
- `pnpm -C app typecheck` e `typecheck:e2e`: código 0;
- `pnpm -C app lint`: 0 erros e os 2 avisos de sempre, nos vendorizados `button.tsx` e `field.tsx`;
- `pnpm -C app test:e2e`: **112** (os 91 de antes e os 21 novos), em 5,1 min.

O spec de arraste passou **5 vezes seguidas** (`--repeat-each=5`): 106 de 106 (21 × 5 e o setup), em 6,1
min. Antes da revisão, com 19 cenários: 96 de 96, em 5,1 min.

## O que ficou pronto

Arrastar uma tarefa no Dia e na Semana muda o dia (coluna) e a hora, em passos de 15 min, ou a leva para a
faixa "dia inteiro" (sem hora) e de volta; no Mês muda o dia e mantém a hora, também de dentro do "+N mais".
Durante o arraste, um fantasma segue o ponteiro com a hora de destino, e o original fica esmaecido. Esc e
`pointercancel` cancelam. A repetida pergunta o escopo, e "Cancelar" devolve o bloco. O bloco fica no
destino na hora; se a API falha, volta e aparece o aviso. Depois do sucesso, o `alteracaoId` é guardado e o
ponto único de recarregar atualiza a grade e a produtividade.

## A abordagem (o que o contrato pede para registrar)

- **Pointer Events próprios**, sem biblioteca, como decidido na fase 01. Nenhuma dependência nova.
- **Limiar: `LIMIAR_ARRASTE_PX` = 5** (já estava em `shared/config/constantes.ts`), distância euclidiana
  desde o `pointerdown`. Abaixo dele, soltar é um clique e abre os detalhes. O E2E prova 4 px como clique e
  6 px como arraste.
- **Motor** (`features/mover-tarefa/ui/_useArraste.ts`): o `pointerdown` (botão principal) de uma tarefa
  guarda a pega (o ponto da tarefa sob o ponteiro e o tamanho dela) e liga `pointermove`, `pointerup`,
  `pointercancel`, `keydown` e `scroll` (captura) na `window`. Passado o limiar, um fantasma
  `position: fixed` num portal em `document.body`, com `pointer-events: none`, segue o ponteiro, preso pelo
  mesmo ponto da pega. O fantasma lê uma loja própria (`useSyncExternalStore`), para que andar o ponteiro
  não redesenhe as grades. A rolagem refaz a hora mostrada.
- **Alvo:** `document.elementsFromPoint(x, y)`, a primeira zona da pilha do ponto com `data-alvo-arraste`
  (ver Decisões, sobre o plural).
- **Hora de destino** (`destinoDoArraste`, puro, em `features/mover-tarefa/model/destino.ts`), medida no
  `pointerup`, com `pxPorPasso = alturaDaColuna / 96`:
  - grade → grade (a tarefa tem hora): `round((clientY − pega − topoDaColuna) / pxPorPasso) × 15`. O
    `topoDaColuna` e a altura vêm do `getBoundingClientRect()` da coluna de destino naquele momento: resiste
    à rolagem, e 10:07 vai para o passo (solto com o topo em 11:02, fica 11:00);
  - faixa → grade (sem hora): `floor((clientY − topoDaColuna) / pxPorPasso) × 15`, o passo sob o ponteiro;
  - o resultado fica em `[00:00, 23:45]`; na faixa a hora vira `null`; no Mês muda a data e fica a hora;
  - soltar no mesmo dia e na mesma hora não chama a API (`mesmoLugar`).
- **`pointerup` perdido** (entrou depois da revisão): se o navegador não entregar o `pointerup` (Alt+Tab,
  uma notificação do sistema), o fantasma não fica preso ao ponteiro. Um `blur` da `window`, ou um
  `pointermove` sem o botão principal (`(buttons & 1) === 0`), cancela como o Esc: o fantasma some, o bloco
  fica na origem, sem API, e o clique seguinte é engolido. Os ouvintes da janela saem todos juntos, por um
  `AbortController`.
- **Clique depois do arraste:** engolido por um `ref`, num ouvinte de `click` em captura na `window`, nunca
  por `setTimeout`. Ele se arma no fim de um arraste (ou no cancelamento de um arraste já começado) e é
  desarmado pelo próximo `pointerdown`, para o caso de o `click` não vir. Clique de teclado (`detail` 0)
  passa. Assim, soltar na mesma coluna não abre a criação, e soltar no lugar não abre os detalhes.
- **Helper de teste:** `app/spec/e2e/suporte/arrastar.ts`. É o `arrastar` do handoff 01, com o *hit-test*
  (o ponto tem de estar na janela e cair no próprio elemento). Ganhou a opção `antesDeSoltar`, que roda
  com o botão ainda pressionado, já no destino (conferir o fantasma, apertar Esc, disparar o
  `pointercancel`), e a função `pressionarEAndar(page, elemento, dx)`, para o limiar.

## Contratos para a próxima fase

### `@/features/mover-tarefa` (nova)

- `ArrastarTarefas({ children: (arraste: EncaixeArraste) => ReactNode })`: envolve a grade da visão. Precisa
  estar dentro do `ProvedorOcorrencias` e do `ProvedorAlteracoes`. Desenha o fantasma, o `DialogoEscopo`
  ("Mover tarefa recorrente", os três escopos) e o aviso de falha.
- `EncaixeArraste`:
  - `aoPressionar(ocorrencia, evento, aoComecar?)` liga no `onPointerDown` das tarefas. `aoComecar` roda
    quando o arraste começa;
  - `arrastada` é a chave da ocorrência sendo arrastada, ou `null`;
  - `exibir(ocorrencias)` devolve as ocorrências com a solta já no destino.
- **Depois de soltar** (`_useMover.ts`), o mesmo padrão da fase 12:
  `tarefaService.mover(...)` → `registrar(alteracaoId, "mover")` → `await recarregar()` → limpa a atualização
  otimista. Ela só sai depois que a carga nova chegou, e por isso não pisca. Na falha: tira a atualização
  otimista e mostra o aviso.
- Enquanto um movimento espera (escopo ou API), outro arraste não começa.

### Rota (`routes/agenda/RotaAgenda.tsx`)

```tsx
<Casca …>
  <ArrastarTarefas>
    {(arraste) => visao === "mes"
      ? <GradeMensal … arraste={arraste} />
      : <GradeHorarios … arraste={arraste} />}
  </ArrastarTarefas>
</Casca>
```

### Encaixes nas grades

- `GradeHorarios({ …, arraste? })` e `GradeMensal({ …, arraste? })`. Cada uma declara `EncaixeArraste` no seu
  `ui/_interacoes.ts`, com a mesma forma, porque uma feature não importa outra.
- As zonas de soltar levam `data-alvo-arraste` e `data-data`:
  - a coluna de horários, `"grade"`;
  - a célula da faixa, `"faixa"`;
  - a célula do Mês, `"mes"`.
- As tarefas (`BlocoTarefa`, `TarefaDiaInteiro`, `TarefaMes`) têm `onPointerDown`, `select-none` e
  `opacity-40` quando arrastadas. A grade desenha `arraste.exibir(ocorrencias)`.
- `PopoverDia` passa `aoComecarArraste` às tarefas dele, e isso o fecha quando o arraste começa.

### `@/entities/tarefa`

`tarefaService.mover(alvo, mudancas: Partial<InicioTarefa>, escopo: Escopo | null): Promise<number>`:
- é o `PATCH /tarefas/:id` com `data` e/ou `hora` (`null` = dia inteiro);
- na série, vai com o `escopo` e a `dataOriginal` do `alvo`;
- devolve o `alteracaoId`;
- falha com `Error("Não foi possível mover a tarefa.")`.

`mudancasDoMovimento(origem, destino)` (no `model/` da feature) monta o corpo só com o que mudou: a `data` só
quando o dia muda (handoff 05).

### Tela e page objects

- Fantasma: `img` "Movendo: título[, hora de destino]", fora da grade (portal).
- Aviso de falha: `role="alert"` com "Não foi possível mover a tarefa." e um botão "Fechar", fixo no canto
  inferior esquerdo. Fica até ser fechado ou até a próxima tarefa ser solta. **Para a fase 15:** o aviso de
  desfazer vai para o mesmo canto. Vale juntar os dois (uma ação nova substitui o aviso), ou pelo menos não
  empilhá-los.
- `GradeHorarios` (page object) ganhou:
  - `fantasmaDoArraste`;
  - `tarefaChamada(onde, nome)`, pelo nome inteiro;
  - `pega(tarefa)`, a 4 px do topo;
  - `noHorario(dia, minutos)`, que é assíncrono, 4 px abaixo do minuto, pela altura medida da coluna;
  - `minutoDoTopo(tarefa, dia)`;
  - `rolarAte(hora)`, que põe o rótulo da hora no topo da grade;
  - `opacidade(el)`.
- **Para a fase 15 (desfazer um mover):** a ação registrada é `"mover"`, e o `alteracaoId` chega antes do
  `recarregar`. O `registrar` não tem E2E aqui: nada na tela o mostra ainda.

## TDD (etapa vermelha, por comportamento)

Escrevi o spec (17 cenários) e o page object antes do código. Com `typecheck:e2e` passando, os 17 falharam
pelo comportamento ausente, nenhum por infraestrutura (o *hit-test* do helper passou em todos):
- **avulsa para outro dia e hora**: `element(s) not found`, esperando D na coluna de quinta;
- **mesma coluna**: `Expected "D, 11:15", Received "D, 14:00"`;
- **fantasma**: `element(s) not found`, esperando o `img` /^Movendo: /;
- **10:07**: `Expected "Fora da grade, 11:00", Received "Fora da grade, 10:07"`;
- **Esc** e **pointercancel**: o fantasma não apareceu (`toBeVisible` no `antesDeSoltar`);
- **faixa e volta**: D não apareceu na faixa de quarta;
- **limiar**: com 6 px, os detalhes abriram (`Expected: 0, Received: 1`);
- **Mês**: D não apareceu em 09/10;
- **"+N mais"**: o popover continuou aberto (`Expected: 0, Received: 1`);
- **"Esta tarefa"**: o diálogo "Mover tarefa recorrente" não existia (`Expected: 3, Received: 0` nas opções);
- **"Esta e as seguintes", "Todas" e cancelar o escopo**: o tempo estourou esperando o diálogo;
- **produtividade**: C não apareceu na faixa de quarta;
- **otimista**: o tempo estourou esperando o `PATCH`;
- **falha**: o `alert` não existia.

Os 17 passaram com a implementação. Depois disso:
- **dois cenários foram escritos depois do código**: "Todas" numa ocorrência já movida, mudando só a hora,
  e "no Dia". O vermelho deles veio das mutações M8 e M20, abaixo;
- **um cenário foi endurecido**: o do "+N mais". A primeira versão passava no vazio, como mostrou a M6:
  depois de soltar, 12/10 já não tem "+N mais", e o popover some de qualquer jeito. Agora o spec confere
  que ele fecha **antes de soltar**.

**Mutações** (aplicadas uma de cada vez por um script fora da raiz, com o arquivo restaurado depois; a
árvore `src/` foi conferida contra uma cópia ao fim):

| Mutação | Cenário que falhou |
|---|---|
| M1 sem engolir o clique | mesma coluna (a criação abriu) e limiar (os detalhes abriram) |
| M2 conta relativa (10:07 + passos) | 10:07 (`Received "Fora da grade, 11:07"`) |
| M3 faixa → grade pelo topo | faixa (`Received "D, 09:45"`) |
| M4 sem Esc | Esc |
| M5 sem `pointercancel` | pointercancel |
| M6 sem fechar o "+N mais" | "+N mais", depois do endurecimento (`Expected: 0, Received: 1`) |
| M7 `dataOriginal` = data mostrada | "Esta tarefa" (`Received "Caminhada, 09:00, concluída"`) |
| M8 `data` sempre no pedido | "Todas" numa já movida |
| M9 sem a atualização otimista | otimista |
| M10 sem `recarregar` | avulsa, as duas "Todas" e a produtividade |
| M11 o mesmo lugar chama a API | limiar (3 `PATCH`) |
| M12 cancelar manda o pedido | cancelar o escopo |
| M13 original sem esmaecer | fantasma (`Received: 1`) |
| M14 fantasma com a hora de origem | fantasma (`Received "Movendo: D, 14:00"`) |
| M15 sem o aviso | falha |
| M16 fantasma parado | fantasma (`Received: 120`) |
| M17 Mês sem manter a hora | Mês (`Received "D"`) |
| M18 faixa mantendo a hora | faixa |
| M19 escopo sempre "esta" | "seguintes" e as duas "Todas" |
| M20 Dia sem o arraste | no Dia |
| M21 cancelar sem armar a supressão do clique | os dois do `pointerup` perdido (os detalhes abriram) |

## Depois da revisão

Duas mudanças pedidas pelo subcoordenador:

1. **`pointerup` perdido.** Antes do código, escrevi dois cenários, parametrizados em `pointerup perdido`:
   "a janela perde o foco" (`blur` na `window`) e "o ponteiro anda sem o botão apertado" (`pointermove`
   sintético com `buttons: 0`). Os dois começam o arraste e soltam em cima da própria D. Conferem que o
   fantasma some, que D continua "D, 14:00", que os detalhes não abrem (o clique foi engolido), que o
   clique seguinte, de verdade, abre os detalhes, e que nenhum `PATCH` sai.
   - **Vermelho:** nos dois, o fantasma continuou na tela depois do evento (`Expected: 0, Received: 1`).
   - **Verde:** com o `blur` e a checagem de `buttons` no `pointermove`.
   - **Mutação M21:** cancelar sem armar a supressão do clique fez os dois falharem, porque os detalhes
     abriram.

   Os ouvintes da janela passaram a ser desligados por um `AbortController`, e o `useArraste` voltou a caber
   nas 80 linhas do lint.
2. **Skill de testes:** em `app/.agents/skills/testes-automatizados-frontend/SKILL.md`, a linha
   `pnpm test:e2e -- spec/e2e/<cenario>.spec.ts` virou `pnpm test:e2e spec/e2e/<cenario>.spec.ts` (ver
   Surpresas).

## Decisões que o contrato não fechava

- **`elementsFromPoint` no lugar de `elementFromPoint`.** Fechado no começo do arraste, o "+N mais" ainda
  fica uns 100 ms na tela, na animação de saída, e cobriria a célula de destino. A pilha inteira do ponto
  acha a zona de baixo. O fantasma (`pointer-events: none`) não entra nela. O princípio é o mesmo: *hit-test*
  no `pointerup`, sem medir zonas à mão.
- **Composição por *render prop*** (`ArrastarTarefas`), porque o motor precisa do `recarregar` e do
  `registrar`, que só existem dentro dos provedores, e a rota fica fora deles. A alternativa (estado na rota
  e um componente "executor" lá dentro) separava o `pointerup` da API.
- **A atualização otimista vale também com o diálogo de escopo aberto**, como no Google. "Cancelar" a tira, e
  o bloco volta.
- **Outro arraste não começa enquanto um movimento espera.** Assim há um movimento só, e a resposta de um
  não limpa o outro.
- **O Esc só cancela depois do limiar.** Antes dele não há arraste, e soltar continua sendo clique.
- **Rolagem durante o arraste:** a roda do mouse funciona (a hora é medida contra a coluna no `pointerup`, e
  o fantasma refaz a hora na rolagem). Rolagem automática perto da borda **não foi feita**: o contrato a
  deixava opcional.
- **O aviso de falha** é um `alert` no canto inferior esquerdo, com Fechar. O contrato só dizia "mostra o
  erro".
- **Nome do fantasma** "Movendo: …", para o E2E conferir a hora de destino. A tarefa concluída fica com o
  visual de concluída também no fantasma.
- **Massa sem mudança.** Os cenários de escopo usam a diária "Caminhada" da massa 020 (30/09 a 03/10, com uma
  ocorrência movida, uma excluída e uma concluída). Ela ainda prova a `dataOriginal` da ocorrência movida
  (M7) e a `data` só quando muda (M8). O 10:07 nasce no próprio cenário, pelo popover de criação.
- **`tarefaService.mover` entre `definirConclusao` e `excluir`, com um `import type { InicioTarefa }` em
  linha própria.** Nada do que existia mudou, para o rebase com a fase 13 (que acrescenta o `editar` no
  mesmo arquivo) não conflitar.
- **A pendência `nomeDaTarefa` duplicada não foi tocada:** nenhuma feature nova precisou dela.
- **`EncaixeArraste` tem três declarações de mesma forma** (`mover-tarefa` e o `_interacoes.ts` de cada
  grade), como o `AoAbrirTarefa` da fase 12. Se incomodar, pode descer para `entities/ocorrencia`.

## Arquivos fora do "Você possui" (mudança mínima)

- `app/.agents/skills/testes-automatizados-frontend/SKILL.md`: só a linha do comando (pedido da revisão).
- `app/src/entities/tarefa/api/TarefaService.ts`: o `mover`. O handoff 12 já previa.
- `app/src/routes/agenda/RotaAgenda.tsx`: a composição, mais um parágrafo no comentário.
- Nada de pacote novo, de migração ou de massa. `constantes.ts` não precisou mudar.

## O que ficou pendente

- Nada da fase.
- Rolagem automática perto da borda durante o arraste (opcional no contrato).
- Mover pelo teclado não existe, e o design não pede.
- Toque: um arraste com o dedo rola a grade, o navegador manda `pointercancel`, e o arraste cancela. As
  tarefas não têm `touch-action: none`, para a grade continuar rolando no toque.
- As pendências de antes não mudaram (falha de carga sem aviso, virada da meia-noite, "Sair" com a rede
  fora, `nomeDaTarefa` duplicada).

## Números medidos

- Spec de arraste: 21 cenários em ~1,2 min (cada cenário restaura a massa, ~2 s). Com `--repeat-each=5`:
  106 de 106 em 6,1 min, sem falha nem *flaky*.
- E2E completo: 112 em 5,1 min. API: 544 testes, sem mudança. Lint: 0 erros, 2 avisos (vendorizados).
- Mutações: 21, todas pegas (a M6, só depois de o cenário ser endurecido).

## Surpresas

- **`pnpm test:e2e -- spec/e2e/<arquivo>`, como está na skill de testes, rodou a suíte inteira** nesta
  máquina, porque o filtro não pegou. `pnpm test:e2e spec/e2e/<arquivo>`, sem o `--`, roda só o arquivo.
- **Um assert logo depois de soltar pode passar pelo estado otimista.** Sem o `recarregar` (M10), o
  `toHaveAccessibleName("D, 16:30")` passou no instante em que o bloco ainda estava no destino otimista, e só
  o passo seguinte falhou. Os cenários de escopo conferem estados que **diferem** do palpite otimista (a
  série inteira, as vizinhas), e o primeiro cenário recarrega a página para provar que gravou.
- **O cenário do "+N mais" passava no vazio** (ver TDD, M6).
- **O Esc não depende da supressão do clique** (M1): soltar noutra coluna manda o `click` ao ancestral comum,
  que não tem ação. Quem prova a supressão são os cenários da mesma coluna e do limiar.
- **O contrato estava incompleto na seção "Leia".** Além dela, li:
  - `docs/plano/v1/decisoes.md`, as seções das fases 01 e 05, pelo aviso do coordenador;
  - o spike `Ponteiro.tsx` e `modelo.ts`;
  - o código das duas grades, de `entities/tarefa`, `entities/ocorrencia`, `entities/alteracao`, da rota e
    das ações dos detalhes;
  - `constantes.ts`, `shared/lib/hora` e `clique`, o `PATCH` no `api/docs/openapi.yaml`, a massa `010` e
    `020`;
  - `eslint.config.js`, `playwright.config.ts`, `tsconfig.app.json`, os page objects e o
    `detalhes-tarefa.spec.ts`.
