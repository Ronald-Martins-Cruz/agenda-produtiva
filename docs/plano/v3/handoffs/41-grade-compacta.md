# Handoff 41 — A grade compacta: Dia e Semana

Estado: **completa**, com a rodada de correção da revisão (a área de toque segue o dedo, não a largura; a
carga que não cabe no largo estreito é cortada pela direita; as contagens deste handoff). Verificação no fim
deste arquivo: os cinco comandos, com a suíte E2E completa, depois da última mudança no código.

## O que ficou pronto

Abaixo de 1024 px, o Dia e a Semana cabem no celular: o Dia inteiro, com a calha das horas mais estreita;
a Semana com os sete dias de uns 52 px, o número do dia menor, o canto embaixo dele só com o % ou os pontos,
e os blocos e a faixa sem o ícone. O dedo não arrasta mais nada: o toque simples abre os detalhes, a
criação e o Dia, e o dedo que começa num bloco rola a grade. Com o dedo (`pointer: coarse`), o ícone tem área de toque de
40 px. No largo, nenhuma afirmação de spec mudou, e a carga deixou de descer sobre o número do dia na
coluna mais estreita (1024 px com a gaveta aberta).

## Contratos para a próxima fase

### As medidas do compacto (onde moram)

Todas no `app/src/index.css`, sem número no JSX e sem repetir o ponto de corte:

| Token | Valor | Quando vale | Uso |
|---|---|---|---|
| `--largura-calha` (`w-calha`) | 4.5rem (72 px) no largo; **2.75rem (44 px)** no compacto | sempre; o compacto pelo `@variant max-largo` | a calha das horas da grade, da faixa e do cabeçalho das colunas |
| `--area-toque` (`size-toque`, pelo `--spacing-toque` do `@theme inline`) | 2.5rem (40 px) | com o ponteiro grosso (`pointer-coarse:`, o dedo), em qualquer largura; com o mouse, não há área | a área de toque do ícone da situação |

- O compacto do `--largura-calha` é um **`@variant max-largo { … }` dentro do `:root`**: o Tailwind 4 o
  troca pela media query do `--breakpoint-largo`, então o 1024 continua num lugar só do CSS. Quem precisar
  de outra medida que mude no compacto faz o mesmo, no mesmo bloco.
- O resto do compacto da grade são classes de escala do Tailwind sob `max-largo:` (o número do dia
  `max-largo:size-8 max-largo:text-lg`, 32 px e 18 px; os espaços do cabeçalho da Semana), sem valor
  arbitrário novo.
- Nenhuma constante nova no §9: são medidas, não comportamento.

No Pixel 7 (412 × 839): a calha com 44 px (medida no E2E); cada coluna da Semana com (412 − 44) / 7 =
**52,6 px** (eram 48,6, medidos antes da fase); a coluna do Dia com 368 px; o cabeçalho das colunas com
84,5 px no Dia (o do largo, medido) e uns 78,5 px na Semana compacta (pela soma das classes: 8 + 16,5 + 2 +
32 + 20).

### O que a Semana compacta mostra e esconde

- **Mostra:** os sete dias; o dia da semana abreviado; o número do dia, menor (32 px no lugar de 44);
  embaixo dele, centrado, o canto: o % (antes de hoje) ou só os **pontos** da carga ("10 pts"); os blocos
  com o texto que couber (a largura corta, com reticências, sem regra nova); a faixa com o "+N mais" e o
  botão de expandir e recolher na calha.
- **Esconde:** o ícone da situação nos blocos e nas tarefas da faixa (não é montado: nem o botão, nem o
  desenho); as horas da carga e o "·". O canto continua com o **mesmo nome acessível** ("Planejado do dia: 10
  pts · 30 min") e o **mesmo `title`** da carga inteira.
- O bloco agrupado não tinha ícone e não mudou; o popover dele (a folha da 42) continua com o ícone em cada
  linha.

Como a casca decide:

- `CabecalhoColunas` (`features/casca/ui/_CabecalhoColunas.tsx`): na Semana, três grupos de classes
  `max-largo:` por cima das do largo, que ficaram literais: `COLUNA_NA_SEMANA_COMPACTA` (`gap-0.5 pt-2 pb-5`:
  o `pb-5` reserva o lugar do canto, e a altura não muda com o canto vazio), `NUMERO_NA_SEMANA_COMPACTA` e
  `CANTO_NA_SEMANA_COMPACTA` (`inset-x-0 top-auto bottom-1.5 max-w-none justify-center text-center`). O
  texto (só os pontos) vem do `useLayoutCompacto()`: `soPontos={compacto && visao === "semana"}`.
- **`<PlanejadoDoDia dia soPontos? className? />`** (`@/entities/produtividade`): `soPontos` desenha só os
  pontos; o nome e o `title` não mudam. A caixa é `flex flex-wrap justify-end gap-x-3 overflow-hidden`;
  os pontos são um item `min-w-0` com um `span` `block truncate` dentro, e as horas, um item `min-w-0
  truncate` (o `gap-x-3` no lugar do `ml-3` das horas: o vão só existe entre partes da mesma linha).
  **O "·" é um `::after` do item dos pontos** (`after:absolute after:top-0 after:left-full after:w-3
  after:content-['·']`), no vão, e não um item da linha: a 1280 e a 1440 px o desenho é o mesmo, e a
  carga nunca passa de duas linhas (era o "·" que descia sozinho para uma terceira). **Uma parte mais larga
  que a caixa encolhe e é cortada pela direita, com reticências** (a 1024 px com a gaveta aberta, a caixa
  de 23,5 px mostra "10 …" sobre "30 …"; "10 p…" só de ~1065 a ~1110 px), nunca pela esquerda. O texto de cada parte continua exato para o `getByText` (o Playwright não
  lê o `::after` e acha o `span` de dentro dos pontos).
- `GradeHorarios` decide o ícone: `semIcone = useLayoutCompacto() && dias.length > 1`, e passa
  `semIcone` à `ColunaHorarios` → `BlocoTarefa` e à `FaixaDiaInteiro` → `CelulaDiaInteiro` →
  `TarefaDiaInteiro` (prop obrigatória nos quatro privados). **O `_BlocoDoGrupo.tsx` e o
  `_ConteudoDoGrupo.tsx` não mudaram** (a 42 mexe neles).

### O Dia compacto

O do largo, com a calha de 44 px: o cabeçalho com o número de 44 px, o canto no alto à direita (o % ou a
carga inteira, numa linha; ela cabe com folga: a largura máxima é de 160 px no Pixel 7), os blocos com o
ícone e o texto de sempre, a faixa e o "+N mais".

### A área de toque do ícone

- `AlternadorDaSituacao` (`@/entities/ocorrencia`), só no botão (com `aoAlternar`): `AREA_DE_TOQUE`, um
  `::before` vazio de `size-toque` (40 × 40 px) centrado no ícone, sob **`pointer-coarse:`** (o ponteiro
  grosso, o dedo; com `pointer-coarse:relative` no botão), e não sob `max-largo:`: segue o ponteiro, não a
  largura (decisão da revisão). O Pixel 7 do Playwright dá `(pointer: coarse)`; o PC, `(pointer: fine)` em
  qualquer largura. O desenho e o lugar do ícone não mudam (14 × 14 px, medido no E2E).
- **Quem usa o ícone corta a área na própria caixa:** o bloco já tinha `overflow-hidden`; a
  `TarefaDiaInteiro` e a `TarefaDoGrupo` ganharam `pointer-coarse:overflow-hidden`. Sem isso, a área de uma
  tarefa da faixa (22 px de altura) cobriria a de cima e a de baixo.
- Por isso a área efetiva é a interseção do quadrado com a tarefa (conta pelas classes): no bloco, da
  borda esquerda até 20 px à direita do meio do ícone (32 px de largura) e do topo até 20 px abaixo do meio
  dele (31 px; num bloco de 30 min, os 24 px dele); na faixa, 33 × 22 px. Ver "Decisões".

### Como o `pointerdown` trata o toque hoje, e o que a 44 troca

- `ehToque(evento)` (`features/mover-tarefa/ui/_usePressionarSemArrastar.ts`): `evento.pointerType ===
  "touch"`.
- **`pressionar`** (`_useArraste.ts`) volta logo no começo com o toque (`evento.button !== 0 ||
  ehToque(evento) || bloqueado`): não guarda a pega nem liga ouvinte nenhum. **`vigiarSemArrastar`** (a
  manhã e o bloco agrupado) também volta logo com o toque.
- O resultado: o dedo nunca começa arraste nem engole clique. O toque simples vira o `click` de sempre
  (detalhes, criação, Dia, "+N mais", o popover do grupo); o dedo que anda passa da folga do navegador
  (uns 15 px), o navegador rola o que estiver sob ele e manda `pointercancel`, sem `click`; o toque que anda
  menos que a folga ainda é toque (o `click` vem). O `touch-action` das tarefas continua `auto` (o
  navegador decide a rolagem).
- O `useEngolirClique` não mudou: o `pointerdown` de toque continua desarmando o "engolir" de um arraste de
  mouse anterior.
- **Para a 44:** trocar as duas voltas por `ehToque` pelo toque longo. No `pressionar`, com o toque, armar
  o temporizador (o relógio da página) em vez de voltar; até ele disparar, o `pointermove` que passa do
  limiar e o `pointercancel` desarmam (o navegador já começou a rolar), e o `click` do toque simples
  continua passando; disparado, guardar a pega e começar o arraste (o `ativo`, o `setArrastada`, o
  fantasma), com o `touchmove` não passivo que chama `preventDefault`. Na `vigiarSemArrastar`, decidir se
  o toque longo na manhã e no bloco agrupado faz alguma coisa (hoje, nada). O `ehToque` pode continuar
  sendo o ponto único da pergunta.

### Page objects e suporte (`app/spec/e2e/suporte/`)

- **`GradeHorarios.tocarNoHorario(dia, minutos)`** (novo): o `clicarNoHorario` com `tap()`.
- **"Sem rolagem horizontal" na grade é a conferência da fase 43**, `semRolagemHorizontalNoPainel(page)`
  (`suporte/painel.ts`), ao lado do `semRolagemHorizontal` do documento: nem o `main` nem nenhum contêiner
  com `overflow-x` `auto`/`scroll` dentro dele rola. A primeira versão da 41 tinha um método próprio no
  page object (`GradeHorarios.transbordoHorizontal()`); depois do rebase sobre a 43, ele saiu e o
  `grade-celular.spec.ts` usa a do `painel.ts` (decisão do coordenador: uma conferência só, e menos
  mudança nos page objects, que a 42 também mexe). Ela pega a grade: com uma mutação que dá `min-w-40` às
  colunas, o cenário da Semana fica vermelho só nela ("div.min-h-0 flex-1 overflow-y-auto …: 1164 px numa
  caixa de 412 px"; o documento continua sem rolar), e volta a verde ao desfazer. O `painel.ts` não
  precisou mudar: o que o método antigo via a mais (o cabeçalho das colunas e a faixa, com
  `overflow-hidden`) corta e não rola.
- **`Dedo`** (novo, `suporte/dedo.ts`): `Dedo.pousar(page, x, y)`, `andar(dx, dy)` (em passos de 4 px) e
  `levantar()`, pelo `Input.dispatchTouchEvent` do CDP. O app recebe `pointerdown`/`pointermove`/`pointerup`
  de `touch`, e o navegador rola e manda `pointercancel` depois da folga (medido: a 8 px ainda chegam
  `pointermove`; a 16 px já veio o `pointercancel`). **O `Input.synthesizeScrollGesture` com
  `gestureSourceType: "touch"` que o contrato pedia não rola nada neste Chromium** (ver Surpresas); a 44
  pode usar o `Dedo` para o toque longo (pousar, `page.clock.runFor`, andar, levantar).
- `celular.ts` não mudou.

## Os cenários novos

`app/spec/e2e/grade-celular.spec.ts` (11 cenários: 10 da primeira rodada e 1 da revisão;
`test.use(CELULAR)`, salvo no último, relógio em 06/10/2026 10:00, o usuário 1):

| Cenário | O que afirma (números) |
|---|---|
| o Dia: calha, bloco, ícone, sem rolagem | `/dia/2026/10/6`: a calha com **44 px**, os rótulos 01:00, 12:00 e 23:00 dentro dela; D com o topo em **840 min** (14:00) e **30 min** de altura; o ícone pendente de D e o concluído de C (faixa) visíveis; `semRolagemHorizontal` e `semRolagemHorizontalNoPainel` |
| o Dia: o canto | `/dia/2026/10/4`: "100%"; `/dia/2026/10/6`: "Planejado do dia: 10 pts · 30 min", o `title` "Planejado: 10 pontos e 30 min. Horas: só tarefas com horário (1 de dia inteiro fora).", "10 pts" e "30 min" na mesma linha; os dois cantos dentro da coluna, sem cobrir o nome nem o número, sem texto cortado (`scrollWidth <= clientWidth`) |
| a Semana: colunas, sem ícone, sem rolagem | `/semana/2026/10/6`: 7 `columnheader` e 7 colunas, cada uma com **pelo menos 50 px**; D sem o botão do ícone e sem o desenho; C (ter), E (qua) e F (qui) na faixa, sem ícone; `semRolagemHorizontal` e `semRolagemHorizontalNoPainel` |
| a Semana: o canto | dom 04 "100%", seg 05 "0%"; ter 06 com o texto **"10 pts"** e o nome "Planejado do dia: 10 pts · 30 min" (e o `title` de sempre); qua 07 "5 pts" ("Planejado: 5 pontos."); qui 08 "10 pts" ("Planejado: 10 pontos."); cada canto dentro da coluna, sem cobrir o nome nem o número, sem texto cortado |
| a Semana: o número | o número de qui 08 é menor na Semana que no Dia (altura e largura); tocá-lo leva a `/dia/2026/10/8` |
| a Semana: o "+N mais" | `/semana/2026/8/11` (massa 030): ter 11/08 com 2 tarefas e "+2 mais"; tocar → 4 e nenhum "+N mais"; tocar em "Recolher" → 2 e "+2 mais" |
| o toque simples | `/dia/2026/10/6`: tocar em D abre "Detalhes da tarefa" ("D"); Esc; tocar às 11:00 abre "Nova tarefa" com o início "11:00" |
| o dedo rola | `/dia/2026/10/6`: o dedo pousa no meio de D; com 8 px andados, nenhum fantasma; com 120 px, o rótulo 12:00 desceu mais de 50 px; nenhum fantasma, nenhum `dialog`, D continua "D, 14:00", sem esmaecer, e nenhum `PATCH` |
| o toque que anda um pouco | `/dia/2026/6/25` (massa 040): a manhã do Plantao, um dedo que anda 8 px e levanta abre os detalhes ("Plantao") |
| o ícone no Dia | restaura a massa antes e no fim; tocar no ícone de D → "D, 14:00, concluída"; o ícone com no máximo 16 × 16 px; tocar 18 px à direita do meio dele (sobre o título) → "D, 14:00, não feita", sem abrir os detalhes |
| o ícone com o mouse numa janela estreita (revisão) | 900 × 839, sem toque (`isMobile` e `hasTouch` falsos: `pointer: fine`), no layout compacto: o clique do mouse 18 px à direita do meio do ícone abre os detalhes ("D") e D continua "D, 14:00"; restaura a massa no fim |

`app/spec/e2e/carga-do-dia.spec.ts` (+1, describe "cabe no cabeçalho estreito"): a 1024 × 720, com a
gaveta aberta, a carga de ter 06 ("10 pts · 30 min") não cruza o nome nem o número do dia; "10 pts" e
"30 min" começam dentro da caixa (a borda esquerda do texto não passa da dela) e saem cortados com
reticências (`cortadoComReticencias`); o `title` é o da carga inteira (revisão).

## TDD (a etapa vermelha, por comportamento)

O spec, o `Dedo` e os métodos novos do page object foram escritos antes do código. Na primeira rodada, o
spec tinha 9 cenários: 6 vermelhos, todos pelo comportamento (a calha, as colunas de 50 px, o canto da
Semana, o número, o dedo e a área de toque), e 3 verdes (abaixo). O "sem ícone" apareceu vermelho na
segunda rodada, depois da calha (o cenário parava antes, nas colunas); o da carga a 1024 px é do
`carga-do-dia.spec.ts`. A tabela tem as oito etapas vermelhas:

| Comportamento | Vermelho visto |
|---|---|
| a calha estreita | `toBeCloseTo(44)`: `Received: 72` |
| a Semana com colunas de uns 50 px | `toBeGreaterThanOrEqual(50)`: `Received: 48.5625` |
| os blocos da Semana sem o ícone (depois da calha) | `alternador(d)`: `Expected: 0`, `Received: 1` |
| o canto da Semana | `seCruzam(canto, nome)`: `Expected: false`, `Received: true` (o "100%" no alto, sobre o nome) |
| o número menor | `toBeLessThan(44)`: `Received: 44` |
| o dedo não arrasta | `fantasmaDoArraste`, com 8 px andados: `Expected: 0`, `Received: 1` |
| a área de toque do ícone | `Expected: "D, 14:00, não feita"`, `Received: "D, 14:00, concluída"` (o toque ao lado abriu os detalhes) |
| a carga a 1024 px (`carga-do-dia`) | `seCruzam(carga, número)`: `Expected: false`, `Received: true` (três linhas, 33 px de altura) |

**Passaram de primeira** (o comportamento já valia; são regressão) e foram conferidos por mutação: o canto
do Dia, o "+N mais" e o toque simples. **Escrito depois do código:** "o toque que anda um pouco" (a
guarda da vigia); o vermelho veio de tirar a guarda (abaixo).

Mutações (cada uma aplicada e desfeita por um script no scratchpad, com a árvore conferida igual depois):

| Mutação | Falhou |
|---|---|
| `soPontos` também no Dia (`compacto \|\| naSemana`) | o canto do Dia (as horas não desenhadas) |
| "+N mais" sem o `aoExpandir` | o "+N mais" (`Expected: 4`, `Received: 2`) |
| o toque no `pressionar` arma o "engolir" em vez de só voltar | o toque simples (os detalhes não abriram) e o do ícone |
| o canto da Semana sem `max-largo:top-auto` | o canto da Semana (cobre o nome) |
| a coluna ignora o `click` de toque | o toque simples, no horário vazio (a criação não abriu) |
| `semIcone` também no Dia (`dias.length >= 1`) | o Dia (sem o ícone de D) e o do ícone |
| `vigiarSemArrastar` sem a guarda do toque | o toque que anda um pouco (os detalhes não abriram: o clique foi engolido) |

### Na rodada da revisão

| Comportamento | Vermelho visto |
|---|---|
| a área de toque segue o dedo (o cenário novo do mouse a 900 px, escrito antes) | `PopoverDetalhes.titulo` não apareceu (`Expected: "D"`): com a área sob `max-largo:`, o clique ao lado do ícone alternou a situação |
| a carga cortada pela direita (as conferências novas no cenário de 1024 px, escritas antes) | a borda esquerda de "10 pts": `Expected: >= 581.5`, `Received: 574.25` (cortado pela esquerda) |

Verdes depois, sem mudar nenhuma afirmação de antes: o "ícone no Dia" do Pixel 7 continuou passando com
`pointer-coarse:`, e os cenários de 1280 e 1440 px do `carga-do-dia.spec.ts` passaram iguais.

## Decisões que tomei

- **O dedo do E2E é o `Input.dispatchTouchEvent`, e não o `synthesizeScrollGesture`** do contrato: o
  gesto sintético de toque não rola nada neste Chromium (Surpresas). As decisões da montagem já previam o
  `dispatchTouchEvent` para a 44.
- **"Não arrastou" é provado pelo fantasma com 8 px andados**, antes da folga do navegador: com o código de
  antes, a grade já rolava (o `pointercancel` cancelava o arraste), e o único sinal era o fantasma piscando
  (e o bloco esmaecido) no começo da rolagem.
- **A área de toque é um quadrado de 40 px centrado no ícone, cortado pela tarefa**, e não 40 px
  "efetivos" dentro dela: o ícone fica a 12 px da borda do bloco, e um quadrado que garantisse 40 px por
  dentro teria de sair do centro do ícone (amarrado ao `px-1` do bloco e ao `px-1.5` da faixa) ou cobrir
  48 px do título. Sair da tarefa (sem o `overflow-hidden`) roubaria o toque do horário de cima e da tarefa
  ao lado. Num bloco de 30 min a área fica com 32 × 24 px; o cenário toca a 18 px do meio do ícone.
- **A área segue o ponteiro grosso (`pointer-coarse:`), não a largura** (decidido na revisão; a primeira
  rodada a punha sob `max-largo:`, e o clique do mouse numa janela estreita, nas primeiras letras do
  título, alternava a situação). Com o mouse, em qualquer largura, nada muda; com o dedo, vale também num
  tablet largo. No celular, na prática, é o Dia (a Semana compacta não tem ícone) e as linhas do popover
  do grupo. O `pointer-coarse:` vai sozinho, sem `sm:`/`md:`/`lg:` na mesma propriedade.
- **O ícone da Semana compacta não é montado** (`semIcone`, pelo `useLayoutCompacto`), em vez de
  escondido por CSS: o botão some da árvore de acessibilidade e o desenho do DOM.
- **O número do dia da Semana compacta tem 32 px** (`size-8`, `text-lg`), e o canto, embaixo dele, num
  `pb-5` reservado: na coluna de 52 px, o "10 pts" (31 px) não cabe ao lado do nome.
- **A carga a 1024 px:** o "·" virou `::after` (ver Contratos), e a carga tem no máximo duas linhas; a
  parte que não cabe é cortada pela direita, com reticências (decidido na revisão).
- **`ehToque` mora em `_usePressionarSemArrastar.ts`**, que o `_useArraste.ts` já importava: num arquivo
  novo seria mais um privado, e no `_useArraste.ts` faria um ciclo de import.

## Pendências recebidas

- **Carga sobre o número do dia no largo estreito (39): resolvida.** Medido com a gaveta aberta:
  a 1024 px a coluna tem 95 px e a carga, 23,5 px de largura (a metade da coluna menos 1,5rem); a 1100 px,
  28,9 px; a partir de ~1110 px, cabe o "10 pts" (31 px). A carga ia a **três linhas** (33 px de altura,
  do y 72 ao 105, com o número começando em 96,5): os pontos, o "·" sozinho e as horas. Com o "·" como
  `::after`, ela fica em duas (22 px, até o y 94), acima do número, e o cenário a 1024 px prova. Ao lado
  do nome só cabem ~24 px, e a primeira rodada deixava os pontos cortados pela esquerda ("0 pts" a 1024 px,
  outro número); na revisão, cada parte passou a encolher e cortar pela direita, com reticências ("10 …" sobre
  "30 …" a 1024 px; "10 p…" de ~1065 a ~1110 px), e o cenário confere a borda esquerda e as reticências. De ~1110 px em diante, "10 pts" cabe
  inteiro. A 1280 e a 1440 px nada mudou (as afirmações de `carga-do-dia` passam iguais).
- **`largo:` e os breakpoints do Tailwind (39):** só usei `max-largo:` e `pointer-coarse:`, e em nenhuma
  propriedade de um elemento que também tenha `sm:`/`md:`/`lg:`/`max-xl:`/`max-2xl:`.
- **O "·" cortado sem E2E (36): fechado no compacto.** Na Semana compacta não há "·" nem horas; no Dia
  compacto a carga cabe numa linha (160 px de largura máxima no Pixel 7). Os cantos do compacto são
  conferidos sem texto cortado (`scrollWidth <= clientWidth` da carga, que conta o `::after` fora da
  caixa). **No largo:** quando a carga quebra (a 1280 px com a gaveta aberta), o "·" continua cortado de
  propósito, agora inteiro fora da caixa (ele fica à direita dos pontos, que estão encostados na borda),
  e continua sem E2E que veja o corte.
- **Vigia da manhã sem o guarda do botão (24): não feita** (opcional). Ela pede um cenário de mouse na
  manhã (massa 040) com o `pointerup` perdido, no `arrastar-tarefa.spec.ts`, fora do que a fase toca.
- **Faixa expandida sem limite de altura (09): piorou pouco, e continua sem teto.** Medido por uma sonda
  (fora da raiz, com `page.route` somando tarefas sem hora a ter 06/10): na Semana compacta, no Pixel 7
  (janela de 412 × 839, a tela de 915), com a faixa expandida e **27** tarefas sem hora no dia, a grade fica
  com **9 px**; com **28**, some (0 px). Cada tarefa a mais come 24 px. Pela mesma conta, com as alturas
  medidas: no Dia compacto (cabeçalho das colunas 6 px mais alto) também some com 28; no largo a 1440 × 900,
  some com uns 31. A sonda do Dia e do largo esgotou o tempo no `reload` e não deu número próprio.

## Arquivos fora do "Você possui"

- `app/spec/e2e/carga-do-dia.spec.ts`: um cenário novo (describe "cabe no cabeçalho estreito"), para a
  pendência da carga a 1024 px. Nenhuma afirmação existente mudou.
- `app/spec/e2e/suporte/dedo.ts` (novo): o `Dedo`.
- READMEs, uma frase cada: `entities/produtividade/README.md` (o `soPontos`), `features/casca/README.md`
  (o canto da Semana compacta) e `features/mover-tarefa/README.md` (o `pointerdown` de toque). O
  `features/grade-horarios/README.md` (da fase) ganhou a seção "O compacto".
- Não mexi no `AreaDaAgenda.tsx` (não precisou), nem no `celular.ts`, nem no `_BlocoDoGrupo.tsx` e no
  `_ConteudoDoGrupo.tsx` (da 42). No `docs/design.md`, o §5.3 ganhou um trecho próprio no fim ("A grade
  compacta e o toque simples"), sem reescrever o que havia; o §4.3, uma frase sobre as duas linhas e um
  parágrafo do compacto.
- Li além do "Leia": os page objects `AreaPrincipal`, `Produtividade`, `PopoverDetalhes`,
  `PopoverCriacao`, `Casca`, `alternador`, `sessao`, `relogio` e `massa`; o começo do
  `casca-celular.spec.ts`; o `playwright.config.ts` e o `eslint.config.js`; `shared/lib/clique.ts`; a massa
  010, 040 e 060 (por busca); o `elementText` do `playwright-core` (para saber que o `::after` não entra no
  `getByText`); e o `arrastar-tarefa.spec.ts` ("pointerup perdido"), para a pendência da vigia.

## Verificação (depois da revisão e da última mudança no código)

**A que vale: depois do rebase sobre `04df9b2` (fase 43)**, com os textos da 2ª revisão e a troca do
`transbordoHorizontal()` pela conferência do `painel.ts`. A última mudança no código foi às 01:22 de
28/10; depois dela, só este handoff mudou. Um comando por vez, nunca duas suítes juntas.

| Comando | Resultado |
|---|---|
| `pnpm -C api check:static` | passou (Semgrep 8/8 regras, 0 achados em 85 arquivos) |
| `pnpm -C api test` | 37 arquivos, 881 testes passaram |
| `pnpm -C app typecheck` | passou |
| `pnpm -C app lint` | passou, 0 avisos |
| `pnpm -C app test:e2e` | **345 passaram** em 17,6 min, **nenhum `flaky`**, nenhum repetido (rodado pelo subcoordenador, `vaga1-e2e-final.log`) |

Os quatro primeiros são do construtor (`vaga1-rb-*.log`). Uma rodada anterior da suíte, logo depois do
rebase (`vaga1-e2e-rebase.log`), levou 49,9 min e saiu com 4 `failed` e 1 `flaky`, todos por tempo
esgotado no `page.goto` ou no `fill` do login (`repeticao`, `repeticao-gravada` e `categorias-celular`),
com o notebook na bateria e a suíte da vaga 2 rodando junto. Os falhos, de novo, passaram (um sozinho), e
a suíte inteira, rodada de novo sem mudar nada, passou limpa (acima).

Rodada da correção da 1ª revisão (antes do rebase), com tudo no índice, na ordem pedida. Logs
`vaga1-r-*.log` e `vaga1-e2e.log` no scratchpad.

| Comando | Resultado |
|---|---|
| `pnpm -C api check:static` | passou: typecheck, lint, type-coverage com sucesso, depcruise sem violação (98 módulos, 304 dependências), Semgrep 8/8 regras validadas e testadas, 0 achados em 85 arquivos |
| `pnpm -C api test` | 37 arquivos, 881 testes passaram |
| `pnpm -C app typecheck` | passou (com o `typecheck:e2e`) |
| `pnpm -C app lint` | passou, 0 avisos |
| `pnpm -C app test:e2e` | **333 passaram** em 15,6 min (com o `preparar-banco`; o `grade-celular.spec.ts` com 11 cenários e o `carga-do-dia.spec.ts` com o de 1024 px), **nenhum `flaky`**, nenhum repetido |

Antes da revisão (primeira rodada), os specs tocados, sem repetição, deram 106 de 107; o que caiu,
`arrastar-tarefa.spec.ts:95`, parou na página de login em branco (a falha de infraestrutura conhecida) e
passou sozinho. Na rodada da revisão, antes da suíte: `grade-celular` e `carga-do-dia` juntos, 21 passaram
(com o setup), e o cenário de 1024 px de novo, com as reticências.

## Surpresas

- **O `Input.synthesizeScrollGesture` com `gestureSourceType: "touch"` não rola** neste Chromium do
  Playwright (Pixel 7 emulado): sondado sobre um bloco, num horário vazio, na calha, com e sem o relógio
  parado, mais lento e com `preventFling: false`; a página recebe só `pointerdown` e `pointerup` (às vezes
  `pointermove`), e o `scrollTop` não muda. Com `gestureSourceType: "mouse"`, rola (é a roda). O
  `Input.dispatchTouchEvent` (touchStart, touchMove em passos, touchEnd) rola e manda `pointercancel`.
- **Com o código de antes, o dedo sobre um bloco movia a tarefa** quando o gesto não virava rolagem: na
  primeira sonda (o gesto sintético, que não rola), o arraste começou com o dedo e o `pointerup` soltou D
  às 09:30 (a sonda restaurou a massa depois). Num celular de verdade, um toque que treme 6 a 15 px fazia o
  mesmo. A guarda do toque fecha isso.
- O `@variant max-largo { … }` dentro do `:root` funciona no Tailwind 4.3.3 e dá o media query do
  `--breakpoint-largo`, sem repetir o 1024.
- O Python e o Write gravam LF; o git avisa "LF will be replaced by CRLF" e normaliza no commit, como na 39.
- **O contrato não citava o `features/mover-tarefa/README.md`, o `features/casca/README.md` e o
  `entities/produtividade/README.md`**, que descrevem o que mudou (uma frase em cada), nem os page objects
  que um spec do celular precisa (`AreaPrincipal`, `Produtividade`, `PopoverDetalhes`, `PopoverCriacao`).
- Uma mutação rodou junto com a página de login em branco (o "+N mais" caiu no `entrar`, numa mutação que
  não o tocava): a falha de infraestrutura de sempre, não da mutação.
