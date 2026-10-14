# Handoff 24 — A grade desenha a duração

Estado: **completa**. Verificação no fim deste arquivo.

## O que ficou pronto

No Dia e na Semana, o bloco vai do início ao término (no mínimo 30 min), com o título e o intervalo em
duas linhas quando cabem, e o lado a lado conta o bloco desenhado. A tarefa que atravessa a meia-noite
aparece na noite do dia dela e na manhã do dia seguinte (também a da véspera que a API traz), e a manhã
abre os detalhes mas não se arrasta. O arraste mostra e mantém a duração (da faixa, 1 h), o fantasma da
criação tem 1 h, e o Mês continua só com a hora de início, no dia do início.

## Contratos para a próxima fase

### `@/entities/ocorrencia`

- `Ocorrencia` ganhou **`horaFim: string | null`**, no construtor **logo depois de `hora`** (como na
  API), lida pelo `deObjeto` (`horaFim ?? null`). Quem fizer `new Ocorrencia(...)` passa 10 argumentos
  (hoje só o `comMovimento` de `mover-tarefa` e o `deObjeto`).
- Getter **`duracao: number | null`**: minutos do início ao término, `(fim − início + 1440) % 1440`
  (a que atravessa a meia-noite conta até o término do dia seguinte); `null` sem hora ou sem término.
  Só para desenhar.
- Nada mudou no `OcorrenciaService`, no provedor nem na `chave`. O `_useCarregarEdicao` da página de
  edição (que procura pela `chave` no `GET /ocorrencias` de um dia) não é afetado: a pendência da
  fase 21 ("acha a véspera") continua como estava.

### Como o bloco calcula topo, altura e lado a lado (`features/grade-horarios/model`, puro)

1. `partesDoHorario(inicio, duracao)` → `{ noDia, naManha }`: `fim = inicio + duracao`; se
   `fim <= 1440`, uma parte só (`[inicio, fim)`; a que termina à 00:00 em ponto fica inteira no dia);
   senão, a noite `[inicio, 1440)` e a manhã `[0, fim − 1440)`.
2. `intervaloDesenhado({ inicio, fim })` → `fim = min(max(fim, inicio + MINUTOS_MINIMOS_BLOCO), 1440)`.
   É o trecho que se desenha **e** o que entra no lado a lado. O bloco nunca passa de 24:00: a altura
   mínima não atravessa a meia-noite (a noite de 23:50 – 00:20 é desenhada com 10 min, e a manhã,
   00:00 – 00:20, com 30).
3. `separarPorDia(ocorrencias)`: cada ocorrência com hora vira um `Bloco` no dia dela (`parte:
   "inteira"` ou `"noite"`) e, se atravessa, outro em `data + 1` (`parte: "manha"`). Depois
   `disporLadoALado` por dia (o algoritmo da fase 09, sem mudança). Os dias fora da tela são ignorados
   por quem lê o mapa; é por isso que a véspera (`data = de − 1`) só aparece pela manhã dela.
4. `Bloco = Intervalo & Disposicao & { ocorrencia; parte: "inteira" | "noite" | "manha" }`.
5. Na tela (`_BlocoTarefa`): `top`/`height` por `alturaDosMinutos` (1 h = `--altura-hora` = 48 px; 30 min =
   24 px). O texto (`_TextoDoBloco`): com `bloco.fim − bloco.inicio >= MINUTOS_PARA_DUAS_LINHAS` (45,
   em `ui/_medidas.ts`), título numa linha e `"14:00 – 16:30"` (travessão `–` com espaços) na outra,
   `leading-tight`; abaixo disso, `"título, 14:00"` numa linha. As duas partes da meia-noite mostram o
   intervalo inteiro (`"23:00 – 07:00"`). O **nome acessível não mudou**: "título[, hora][, concluída]".
   **As duas partes da meia-noite têm o mesmo nome acessível** ("Plantao, 23:00", na noite da quarta e
   na manhã da quinta): um E2E que procure o bloco pelo nome na área inteira acha dois. **As fases 25, 28
   e 32** (e qualquer E2E novo com uma tarefa que atravessa a meia-noite) procuram o bloco **dentro da
   coluna** (`grade.tarefa(grade.coluna(dia), titulo)`), como os cenários desta fase.
6. A manhã (`parte === "manha"`) chama `arraste.aoPressionarSemArrastar` no lugar de
   `arraste.aoPressionar` e tem `cursor-pointer`: não arrasta, e pressioná-la, andar e soltar em
   qualquer lugar não abre a criação nem os detalhes (o clique é engolido); o clique sem andar abre os
   detalhes, como em qualquer bloco. Durante o arraste da noite, as duas partes ficam esmaecidas (mesma
   `chave`).

### As duas partes da meia-noite

| Parte | De onde vem | Coluna | O que aceita |
|---|---|---|---|
| Noite (hora → 24:00) | a ocorrência da `data` | `data` | clique (detalhes) e arraste |
| Manhã (00:00 → término) | a mesma ocorrência, se `data + 1` está na tela; no primeiro dia da tela, a da véspera (`GET /ocorrencias` traz `de − 1`, handoff 21) | `data + 1` | só clique (detalhes); andar e soltar não faz nada |

O Mês não mudou: `agruparPorDia` lê por dia visível, a véspera nunca é um dia da grade, e a tarefa
aparece só no dia do início, com a hora de início (o E2E prova, com a grade de julho, que começa
justamente no dia seguinte à véspera).

### O fantasma da criação (para a fase 25)

- `trechoDoFantasma(rascunho, dia): Intervalo | null` (`grade-horarios/model/fantasma.ts`) é **o único
  lugar** que lê a duração do fantasma: hoje `DURACAO_PADRAO_MINUTOS`. Ele usa `partesDoHorario` e
  `intervaloDesenhado`, então o fantasma que passa da meia-noite continua na manhã do dia seguinte
  (23:30 → 23:30 – 24:00 na coluna e 00:00 – 00:30 na seguinte).
- **A fase 25** dá ao `Rascunho` o término e troca a duração aqui (a do término digitado, como a
  `Ocorrencia.duracao`). `GradeHorarios.fantasmaDaColuna` chama `trechoDoFantasma` para cada coluna; o
  `BlocoFantasma` recebe `{ rascunho, trecho }`.
- O texto do fantasma não mudou ("título, hora" numa linha). Se a 25 quiser o intervalo no fantasma de
  1 h, use o mesmo limiar `MINUTOS_PARA_DUAS_LINHAS`.
- A âncora do popover de criação (`_cliqueNaColuna`) continua o trecho clicado, de
  `MINUTOS_TRECHO_CLIQUE` (30 min, a mesma altura de antes); o popover se ancora pelo topo
  (`align="start"`), então a altura dela não muda nada.

### O arraste (`@/features/mover-tarefa`)

- O `PATCH` não mudou: só `data` e `hora` (a API mantém a duração; da faixa, 1 h).
- O fantasma do arraste, sobre uma coluna de horários, tem a altura de `alturaNaColuna(ocorrencia,
  alturaDaColuna)` (`model/movimento.ts`): `max(duracao ?? DURACAO_PADRAO_MINUTOS,
  MINUTOS_MINIMOS_BLOCO)` na escala da coluna. É a duração **inteira**, também a da que atravessa a
  meia-noite (pega pela noite, ela anda com as 3 h, e não com a 1 h da noite). Fora de uma coluna (faixa,
  Mês, fora da grade), a altura da tarefa pega, como antes.
- **`EncaixeArraste.aoPressionarSemArrastar(evento)`** (novo, nas declarações de `mover-tarefa` e de
  `grade-horarios`; a do Mês não precisa e não mudou): o `pointerdown` de uma tarefa que não se
  arrasta. Nada anda; se o ponteiro passar de `LIMIAR_ARRASTE_PX` antes de soltar, o `click` seguinte é
  engolido pelo mesmo `ref` do arraste (`ui/_usePressionarSemArrastar.ts`), e o próximo `pointerdown`
  o desarma. Sem andar, o clique passa.
- A atualização otimista (`comMovimento`) desenha o término no destino: a hora nova mais a duração
  (da faixa, `DURACAO_PADRAO_MINUTOS`); na faixa, nenhum; no Mês (hora igual), o mesmo de antes.
  Depois do `recarregar`, manda o que a API devolveu.

### Constantes (`shared/config/constantes.ts` e design §9)

- `MINUTOS_BLOCO_TAREFA` virou **`MINUTOS_MINIMOS_BLOCO`** (30): a altura mínima do bloco. Nenhum
  `MINUTOS_BLOCO_TAREFA` em `app/src` nem no design.
- **`DURACAO_PADRAO_MINUTOS`** (60), igual à da API, só para desenhar.

### Page object (`app/spec/e2e/suporte/GradeHorarios.ts`)

- `minutosDaAltura(elemento, dia)`: a altura de um bloco (ou do fantasma) em minutos, pela escala da
  coluna do dia.
- `linhasDoTexto(elemento)`: o `innerText` em linhas (`["Escrever o relatorio", "14:00 – 16:30"]`).
- `cursor(elemento)`: o `cursor` computado.

### A massa nova: `api/sql/teste/040-grade-duracao.sql`

Usuário 1, semana de domingo 21 a sábado 27/06/2026 (e o domingo 28), todas **pendentes**, peso 5, sem
repetição, ids 40 a 51 (abaixo de 100: a primeira tarefa criada pela API continua a 101), cada uma com
`categoria_id` pelo nome (da 007) e `hora_fim` na que tem hora.

**As categorias da 040 são só subcategorias de Saúde e de FAR que nenhum spec exclui:** Alimentação,
Atividade física e Tratamento da dor (Saúde), Aparência e Habilidades sociais (FAR). O motivo: a API
recusa excluir categoria com tarefa, e o `categorias.spec.ts` da fase 26 exclui Carreira (com
Concursos, Faculdade e Trabalho) e Sono. O mesmo spec arquiva FAR, Sono e Saúde, move Concursos e
renomeia FAR e Trabalho, o que a tarefa não impede (só o `excluir` olha as tarefas). **As fases 27, 28 e
30** (e qualquer spec que exclua categoria do usuário 1) não excluem essas cinco, nem Saúde nem FAR; ou
põem a massa delas em outra categoria.

| Id | Dia | Título | Horário | Categoria | Para quê |
|---|---|---|---|---|---|
| 40 | seg 22/06 | Escrever o relatorio | 14:00 – 16:30 | FAR › Habilidades sociais | a longa; o arraste mantém a duração; grade ↔ faixa |
| 41 | ter 23/06 | Aula de ingles | 14:00 – 16:00 | FAR › Habilidades sociais | sobreposta à 42 pela duração (lado a lado) |
| 42 | ter 23/06 | Cafe com a Ana | 15:00 – 15:30 | Saúde › Alimentação | sobreposta à 41 |
| 43 | qua 24/06 | Consulta | 14:00 – 15:00 | Saúde › Tratamento da dor | só encosta na 44 (largura toda) |
| 44 | qua 24/06 | Academia | 15:00 – 16:00 | Saúde › Atividade física | só encosta na 43 |
| 45 | qua 24/06 | Plantao | 23:00 – 07:00 | Saúde › Tratamento da dor | atravessa dentro da semana (manhã na quinta) |
| 46 | qui 25/06 | Tomar o remedio | 14:00 – 14:10 | Saúde › Tratamento da dor | a curta, desenhada até 14:30, ao lado da 47 |
| 47 | qui 25/06 | Leitura | 14:15 – 15:00 | FAR › Habilidades sociais | ao lado da curta |
| 48 | qui 25/06 | Alongamento | 06:00 – 06:30 | Saúde › Atividade física | lado a lado com a manhã do Plantao |
| 49 | sex 26/06 | Revisar as provas | 22:00 – 01:00 | FAR › Habilidades sociais | o arraste para 23:00 (vai até 02:00) |
| 50 | sáb 27/06 | Viagem de onibus | 23:00 – 07:00 | FAR › Aparência | atravessa para a semana seguinte (véspera da semana de 28/06, do Dia 28/06 e do Mês de julho) |
| 51 | dom 28/06 | Desfazer a mala | sem hora | FAR › Aparência | mostra que a lista do Mês de julho chegou antes de conferir que a véspera não aparece |

Junho de 2026 não aparece em nenhum spec da API nem do E2E além destes; o "aceita o período de 3660
dias" da produtividade (desde 01/01/2026) só afirma os pontos concluídos, e estas são pendentes. **Para
as fases da Análise (29 a 31):** o ano de 2026 do usuário 1 passa a ter estas 12 tarefas pendentes, de
peso 5 (60 pontos; 27 h 25 somadas nas 11 com hora, cada uma inteira no dia do início, em junho):

| Categoria | Subcategoria | Tarefas | Pontos | Horas |
|---|---|---|---|---|
| FAR | Habilidades sociais | 40, 41, 47, 49 | 20 | 8 h 15 |
| FAR | Aparência | 50, 51 (sem hora) | 10 | 8 h |
| Saúde | Tratamento da dor | 43, 45, 46 | 15 | 9 h 10 |
| Saúde | Atividade física | 44, 48 | 10 | 1 h 30 |
| Saúde | Alimentação | 42 | 5 | 30 min |
| **FAR** (total) | | 6 tarefas | 30 | 16 h 15 |
| **Saúde** (total) | | 6 tarefas | 30 | 11 h 10 |

### Os cenários novos

`grade-horarios.spec.ts` (prefixo "duração:"): a altura e a posição de cada caso da massa; o texto do
bloco longo, do curto e das duas partes da meia-noite; o lado a lado dos três exemplos; as duas partes do
Plantao na Semana e o clique na manhã; a Viagem na manhã do domingo da semana seguinte e no Dia do
domingo, com o clique; o fantasma da criação de 1 h e o das 23:30 nas duas colunas; o Mês só com o
início (junho e julho).

`arrastar-tarefa.spec.ts` (describes "duração", "duração: faixa \"dia inteiro\"" e "duração:
meia-noite"): arrastar mantém a duração (o fantasma, o bloco otimista com o `PATCH` preso e o gravado
depois do recarregar); da grade para a faixa tira a hora e, de volta, a tarefa ganha 1 h (o fantasma
também); 22:00 – 01:00 para 23:00 vai até 02:00, nas duas colunas (o fantasma com 3 h); a manhã não se
arrasta (na Semana, para outra coluna). Na rodada 2, o describe "duração: a manhã no Dia": no Dia
28/06, a manhã da Viagem arrastada para um vazio da mesma coluna não abre a criação nem manda `PATCH`,
e o clique sem andar abre os detalhes.

## TDD (etapa vermelha, por comportamento)

Os 11 cenários foram escritos antes do código. Dez falharam pelo comportamento ausente:

- Altura e posição: `altura de Escrever o relatorio …: Expected 150, Received 30`.
- Texto: a longa veio numa linha (`"Escrever o relatorio, 14:00"`).
- Lado a lado: Aula e Cafe com a largura toda (`Expected <= 638.36, Received 779.28`).
- Meia-noite na semana: a manhã do Plantao na quinta não existia (`element(s) not found`).
- Sábado para a semana seguinte: a manhã da Viagem no domingo não existia (`element(s) not found`).
- Fantasma da criação: `Expected 60, Received 30`.
- Arrastar mantém a duração: o fantasma com `Received 30` (esperado 150).
- Faixa ↔ grade: o fantasma vindo da faixa com `Received 27.5` (esperado 60).
- 22:00 → 23:00: o fantasma com `Received 30` (esperado 180).
- A manhã não se arrasta: a manhã não existia (o `evaluate` do cursor esgotou o tempo).

O do Mês passou de primeira: é **teste de regressão** (o Mês já lia por dia visível). As mutações abaixo
mostram que cada cenário pega o que protege (cada uma desfeita; a árvore `src` foi conferida contra uma
cópia ao fim):

| Mutação | Cenário que falhou |
|---|---|
| Manhã arrastável e sem `cursor-pointer` | a manhã não se arrasta (`Expected "pointer", Received "default"`) |
| Manhã com `onPointerDown` (cursor mantido) | a manhã não se arrasta (o fantasma apareceu: `Expected 0, Received 1`) |
| Mês põe a que atravessa também no dia seguinte | Mês (`Plantao` na quinta 25/06) |
| Mês deixa a véspera vazar para a primeira célula | Mês (a Viagem na grade de julho) |
| Lado a lado e altura pelo trecho real (sem o mínimo) | altura (`Received 10`) e lado a lado (Remedio e Leitura) |
| Otimista com o término antigo | arrastar mantém a duração (`Received 390`, com o `PATCH` preso) |
| Fantasma do arraste com a altura da tarefa pega | faixa ↔ grade (`27.5`) e 22:00 → 23:00 (`120`) |
| Fantasma da criação sem a manhã seguinte | fantasma (a parte da quinta não existia) |
| Fantasma da criação com 30 min | fantasma (`Received 30`) |
| Duas linhas a partir de 30 min | texto (a curta veio em duas linhas) |
| Duas linhas nunca | texto (a longa numa linha) |

### Rodada 2 (depois da revisão e do rebase sobre a fase 26)

- **A massa 040 e o `categorias.spec.ts`:** com as tarefas em Trabalho, Faculdade e Sono, o cenário
  "excluir pede confirmação…" da fase 26 era recusado pela API (o subcoordenador viu a falha). Com as
  categorias trocadas (ver a massa), o `categorias.spec.ts` passou inteiro (15, com o setup), e uma
  consulta ao banco de testes conferiu que as 12 tarefas acham a subcategoria pelo nome (nenhum
  `categoria_id` nulo).
- **A manhã arrastada para um vazio da mesma coluna:** o cenário novo ("duração: a manhã no Dia") falhou
  primeiro pelo comportamento: `Expected: 0, Received: 1` no `dialog` "Nova tarefa", logo depois de soltar.
  A primeira versão dele passou no vazio: conferia a criação só depois do clique seguinte na manhã, e
  esse clique fecha a criação e abre os detalhes. Uma sonda (`toBeVisible` no popover de criação, logo
  depois de soltar) mostrou o defeito, e o cenário passou a conferir ali, depois de uma volta pela
  página. Verde com o `aoPressionarSemArrastar`.
- **Mutação:** a vigia engolindo o clique mesmo sem andar fez falhar o cenário novo e o "a manhã abre os
  detalhes" do `grade-horarios.spec.ts` (`PopoverDetalhes` não abriu); desfeita, `src` igual ao retrato.

## Decisões que o contrato não fechava

- **O limiar das duas linhas (45 min) mora em `grade-horarios/ui/_medidas.ts`, e não no §9.** É medida
  do texto (o que duas linhas de `text-xs` com `leading-tight`, o respiro e a borda ocupam na hora de
  48 px), como o `ALTURA_DA_LINHA_PX` do Mês, e não regra de comportamento.
- **O fantasma do arraste tem a duração inteira sobre a grade**, também na que atravessa a meia-noite
  (pega pela noite, que tem só 1 h desenhada). Fora da grade, mantém a altura da tarefa pega. Não
  ancorei o fantasma na coluna (ele continua seguindo o ponteiro, como na fase 14).
- **O fantasma da criação que passa da meia-noite continua na manhã do dia seguinte**, pela mesma conta
  dos blocos: ele mostra onde a tarefa vai ficar, e a API a grava atravessando.
- **A atualização otimista desenha o término** (a hora nova mais a duração): sem isso, o bloco solto
  encolheria até o recarregar. A API continua mandando.
- **As duas partes ficam esmaecidas durante o arraste** (mesma `chave`), como no Google.
- **A âncora do popover de criação ficou com `MINUTOS_TRECHO_CLIQUE`** (era o bloco de 30 min; a altura é
  a mesma), para a criação não depender da duração.
- **O cenário do Mês ficou no `grade-horarios.spec.ts`**, porque o contrato lista os E2E nesse arquivo e
  no de arrastar.
- **A massa tem duas tarefas a mais que a lista do contrato:** o Alongamento (para o lado a lado da
  manhã, que a tarefa 3 pede) e a "Desfazer a mala" (para o cenário do Mês de julho esperar a lista
  chegar antes de afirmar uma ausência).
- **Os cenários novos do `grade-horarios.spec.ts` ficaram no nível de cima, com o prefixo "duração:", e
  os do arrastar em quatro `describe` pequenos:** o ESLint (`max-lines-per-function`, 80) avisa um
  `describe` maior.
- **A manhã que não se arrasta engole o clique depois de andar o limiar** (rodada 2), pelo mesmo `ref` do
  arraste, numa vigia própria (`_usePressionarSemArrastar`), sem fantasma nem destino. Soltar de volta
  sobre a própria manhã depois de andar também não abre os detalhes, como no fim de um arraste. Para o
  `useArraste` caber nas 80 linhas, o cálculo do fantasma saiu para uma função do módulo (`fantasmaEm`),
  sem mudar o que ele faz.

## Pendências recebidas e arquivos

- **A página de edição pelo endereço acha a véspera (fase 21):** não mexi. A `Ocorrencia` só ganhou um
  campo e um getter; a busca pela `chave` do `_useCarregarEdicao` é a mesma.
- **E2E intermitente:** a linha da hora 2 px fora e o clique fora que descarta a criação não apareceram;
  a página de login em branco apareceu uma vez na rodada 2 (ver Verificação) e passou ao rodar de novo.
- **`app/src/index.css`: não mudou.**
- Nenhum arquivo fora do "Você possui": as mudanças ficaram em `grade-horarios`, `mover-tarefa`,
  `entities/ocorrencia`, `constantes.ts`, `app/spec/e2e`, a massa 040 e o design (§5.3, §5.4, §5.8 e §9).
  `grade-mensal` não mudou.

## O que ficou pendente

- **O design §5.5 (Criar)** não diz que o fantasma tem 1 h: o §5.5 não estava no "Você possui". O §9
  diz, na linha do `DURACAO_PADRAO_MINUTOS`. A fase 25 mexe no fantasma e no §5.5.
- O texto do fantasma da criação continua "título, hora" numa linha (fase 25).

## Números medidos

O contrato não pediu medição. Altura da hora: 48 px (1 min = 0,8 px); a coluna, 1152 px.

## Verificação

### Rodada 2 (a que vale: depois do rebase sobre a fase 26 e dos ajustes da revisão)

Os cinco comandos rodaram na vaga 2 depois da última mudança no código (depois deles, só este handoff
mudou), nunca as duas suítes juntas:

- `pnpm -C api check:static`: código 0; type-coverage com sucesso; dependency-cruiser sem violação;
  Semgrep com 0 achados, com o arquivo novo (`_usePressionarSemArrastar.ts`) no índice (`git add`, sem
  commit).
- `pnpm -C api test`: 27 arquivos, **708 testes**, todos verdes, com a massa 040 nas categorias novas
  (56,5 s).
- `pnpm -C app typecheck`: código 0 (e `typecheck:e2e` também).
- `pnpm -C app lint`: 0 erros e 0 avisos.
- `pnpm -C app test:e2e`: **211 testes** (210 cenários e o setup; a fase 26 trouxe o
  `categorias.spec.ts`, e esta rodada um cenário novo). Na rodada completa (12,3 min), 210 passaram e 1
  falhou: "um pointercancel durante o arraste devolve o bloco, como o Esc" parou na página de login em
  branco (a captura é uma tela toda branca; `locator.fill` esperando o campo "E-mail"), a falha
  intermitente conhecida. Rodado de novo (`--last-failed`), passou (2 de 2, com o setup).

### Rodada 1 (antes do rebase)

Os cinco comandos rodaram na vaga 2 depois da última mudança no código da rodada 1, nunca as duas
suítes juntas:

- `pnpm -C api check:static`: código 0; type-coverage 100 % (9925/9925); dependency-cruiser sem violação;
  Semgrep com 0 achados, com os três arquivos novos no índice (`git add`, sem commit).
- `pnpm -C api test`: 27 arquivos, **708 testes**, todos verdes, com a massa 040 (46,7 s).
- `pnpm -C app typecheck`: código 0 (e `typecheck:e2e` também).
- `pnpm -C app lint`: 0 erros e 0 avisos.
- `pnpm -C app test:e2e`: **196 passaram** (195 cenários e o setup) em 9,9 min. A primeira rodada
  completa caiu por infraestrutura: no teste 98, o servidor da API de teste morreu com um `ECONNRESET`
  do Postgres num cliente ocioso do pool (evento `error` sem tratamento no `pg-pool`), e todos os
  seguintes pararam no login. Os 97 anteriores tinham passado. Parei a rodada e rodei de novo, inteira:
  196 de 196.

Os cenários novos rodaram sozinhos antes: 11 e o setup, verdes em 40 s.

## Surpresas

- **Eu desfiz uma mutação com `git checkout -- arquivo`**, que trouxe o `_BlocoTarefa.tsx` do último
  commit e apagou o meu trabalho nele. Restaurei pela cópia que tinha feito antes da mutação e, dali em
  diante, as mutações rodaram por um script com cópia e restauração, com a árvore `src` comparada a um
  retrato no fim (`diff -r`, igual).
- O ESLint avisa `max-lines-per-function` também no callback de um `test.describe`.
- **O scratchpad da sessão é compartilhado com outros agentes** (rodada 2): o meu `mutar.py` tinha sido
  trocado por outro script com o mesmo nome e outros argumentos, e a restauração de uma sonda no spec
  falhou. Tirei a linha da sonda à mão e conferi o arquivo; dali em diante, os arquivos de rascunho desta
  fase têm o prefixo `f24-`.
- **A API de teste cai inteira com um `ECONNRESET` do Postgres** num cliente ocioso do pool: o `pg-pool`
  emite `error` e ninguém o escuta (ver Verificação). Não é desta fase, e não investiguei de onde veio o
  reset (outra vaga mexendo no servidor Postgres é o suspeito). Vale uma pendência: um
  `pool.on("error", …)` na API impediria que um reset derrubasse a suíte inteira.
- O gancho do ambiente recusa comandos de shell acima de 7500 bytes (os cenários foram escritos com o
  Edit).
- Li além do "Leia": `shared/lib/hora.ts`, `shared/lib/clique.ts`, `entities/tarefa/ui/textos.ts` e
  `model/tipos.ts` (o `Rascunho`), o índice do `data-civil`, o `PopoverCriacao` (o `align` da âncora), a
  massa `005`, `007`, `010`, `020` e `030`, a migração 005 (os nomes das categorias), os page objects e
  specs afetados, e, só por busca, os specs da API e do E2E que citam datas (para pôr a massa onde não
  muda nada).
