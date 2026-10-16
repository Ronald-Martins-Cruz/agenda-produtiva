# Handoff 34 — "Não fiz" na tela

Estado: **completa**. Fase retomada: o primeiro construtor foi parado pelo usuário (o computador
ia ser desligado), sem handoff, com quase tudo no disco. Parti do disco, conferi tarefa a tarefa
contra o contrato, consertei o ponto vazado do Mês (que não estava vazado), acrescentei um
cenário do % do dia, escrevi o design e os READMEs e reconstruí a etapa vermelha por mutações
(veja "TDD"). O contrato da API não mudou (`openapi.yaml` em `0.10.0`).

## O que ficou pronto

Os detalhes ganharam "Não fiz" (e "Desmarcar 'Não fiz'"), ao lado do botão da conclusão, que vai
a `PUT /tarefas/:id/nao-feita` só na ocorrência, sem perguntar o escopo. A "Não fiz" aparece em
contorno no Dia, na Semana, no Mês, no "+N mais" e no fantasma do arraste, com o ✕ antes do
título e o texto na cor do tema. O aviso de desfazer cobre as duas ações, e a produtividade
atualiza pelo ponto único de recarregar. O hover do cumprimento da Análise diz que a futura "Não
fiz" conta.

## Contratos para a próxima fase

### Onde a ação mora e como chega à API

1. `features/detalhes-tarefa/ui/_AcoesDaSituacao.tsx` desenha os dois botões de baixo: "Não fiz"
   (ou "Desmarcar 'Não fiz'", na "Não fiz") **à esquerda** de "Marcar como concluída" (ou "Marcar
   como não concluída", na concluída). A "Não fiz" nunca é concluída, então ela tem "Desmarcar 'Não
   fiz'" e "Marcar como concluída".
2. O clique chama `alternarNaoFeita()` de `_useAcoesTarefa` (o mesmo `executar` da conclusão e da
   exclusão): `tarefaService.definirNaoFeita(alvo, !ocorrencia.naoFeita)`, com o `alvo` de sempre
   (`{ tarefaId, dataOriginal }`), e registra `"marcarNaoFeita"` ou `"desmarcarNaoFeita"`.
3. `tarefaService.definirNaoFeita(alvo, naoFeita): Promise<number>` (`entities/tarefa`): `PUT
   /tarefas/:id/nao-feita` com `{ naoFeita }` na avulsa e `{ naoFeita, dataOriginal }` na
   ocorrência; devolve o `alteracaoId`; não-ok vira `Error("Não foi possível alterar a tarefa.")`.
4. Depois que a API aceita: `registrar(id, acao)`, fecha os detalhes e `recarregar()` (o ponto
   único). A produtividade (indicador, painel, % por dia) e a pizza da gaveta se penduram na
   `versao` do `useOcorrencias`, como depois de concluir. Nenhum número é calculado no app.
5. Marcar numa concluída tira a conclusão, e concluir uma "Não fiz" tira a marca: é a API (fase 33).
   Concluir uma "Não fiz" é o `PUT /conclusao` de sempre, com o aviso "Tarefa concluída".

### `@/entities/ocorrencia`

- `Ocorrencia.naoFeita: boolean`, no construtor **logo depois de `concluida`** (como na API). O
  construtor tem agora 12 argumentos; só o `deObjeto` (`Boolean(naoFeita)`) e o `comMovimento` de
  `mover-tarefa` (que passa `atual.naoFeita`) o chamam.
- **`MarcaNaoFiz({ className? })`** (novo, na fachada): o ✕ (`X` do lucide), `aria-hidden`,
  `data-testid="marca-nao-fiz"`, `size-3.5 shrink-0`, na cor do texto em volta. Mora na entidade
  porque três features o usam (detalhes, grade de horários, grade mensal), e uma feature não
  importa outra.

### `@/entities/alteracao` e `features/desfazer-tarefa`

- `AcaoAlteracao` ganhou `"marcarNaoFeita"` e `"desmarcarNaoFeita"`; as duas estão em
  `ACOES_COM_DESFAZER` (abrem o aviso).
- Textos (`textoDoAviso`): "Tarefa marcada como não feita" e "Tarefa marcada como pendente".

### O nome acessível da tarefa

"título[, hora][, concluída | não feita]" nas duas grades (`nomeDaTarefa` de `grade-horarios` e de
`grade-mensal`): "D, 14:00, não feita", "B, não feita". As duas partes da meia-noite continuam com
o mesmo nome ("Plantao, 23:00, não feita"): procure o bloco dentro da coluna.

### Como cada lugar desenha o contorno, e os tokens

A cor sai sempre de `useCorDaTarefa(ocorrencia)` (`@/entities/categoria`, o ponto único da fase
28). A "Não fiz" nunca é concluída, então o `fundo` dele é `var(--categoria-<cor>)`, ou
`var(--tarefa)` antes de as categorias chegarem. Nenhum token novo no `index.css`.

| Lugar | Arquivo | Borda | Fundo | Texto e ✕ | Marca |
|---|---|---|---|---|---|
| Bloco com hora e as duas partes da meia-noite | `grade-horarios/ui/_BlocoTarefa.tsx` | 1 px, `borderColor: cor.fundo` | `bg-background` (a grade; cobre as linhas das horas) | `text-foreground` | `MarcaNaoFiz` no lugar do `CircleCheck` |
| Faixa "dia inteiro" | `grade-horarios/ui/_TarefaDiaInteiro.tsx` | igual | `bg-background` | `text-foreground` | igual |
| Mês e "+N mais", sem hora | `grade-mensal/ui/_TarefaMes.tsx` (`classesDaLinha`, `corDaLinha`) | 1 px, `borderColor: cor.fundo` | nenhum (aparece a célula, `--background`, ou o popover, `--popover`) | `text-foreground` | `MarcaNaoFiz` no lugar do `CircleCheck` (`_MarcadorDaLinha`) |
| Mês e "+N mais", com hora | `grade-mensal/ui/_MarcadorDaLinha.tsx` | o ponto (8 px) com `border-2`, `borderColor: cor.fundo` | o ponto sem fundo; a linha, sem fundo, como sempre | `text-foreground` | o ✕ entre a hora e o título |
| Fantasma do arraste | `mover-tarefa/ui/_CaixaDoFantasma.tsx` | 1 px, `borderColor: cor.fundo` | `bg-background` | `text-foreground` | nenhuma (o fantasma não tem ícone) |
| Quadradinho do título, nos detalhes | `detalhes-tarefa/ui/_QuadradinhoDaTarefa.tsx` | `border-2`, `borderColor: cor.fundo` | nenhum (vazado) | — | — |
| Linha "Não fiz", nos detalhes | `detalhes-tarefa/ui/_ConteudoDetalhes.tsx` | — | — | `text-sm` (o do popover) | `MarcaNaoFiz` em `text-muted-foreground`, como os outros ícones das linhas |

Na grade, o par `CLASSES_DO_CONTORNO` (`"border bg-background text-foreground"`) e
`corNoEstilo(naoFeita, cor)` de `grade-horarios/ui/_contorno.ts` serve ao bloco e à faixa. Sem
riscado em nenhum: o `line-through` continua só na concluída.

### Page objects e suporte (`app/spec/e2e/suporte/`)

- `PopoverDetalhes`: `naoFiz` ("Não fiz"), `desmarcarNaoFiz` ("Desmarcar 'Não fiz'"),
  `quadradinhoDaTarefa` (`data-testid="cor-da-tarefa"`) e `marcaNaoFiz` (o ✕ da linha "Não fiz").
  A linha se acha por `texto("Não fiz")`.
- `GradeHorarios.marcaNaoFiz(tarefa)` e `GradeMensal.marcaNaoFiz(tarefa)`: o ✕ dentro do botão.
- `cor.ts`: **`bordaDe(locator)`** → `{ cor, largura }` (a cor computada e a largura em px, quando
  os quatro lados são iguais; `null` quando diferem) e **`fundoVisivel(locator)`** (o fundo do
  elemento ou, se vazio, o do ancestral mais próximo que tem um). Para o fundo do hover não entrar
  na conta, tire o mouse de cima antes (`page.mouse.move(0, 0)`).

## Os cenários novos

`nao-fiz.spec.ts` (novo, **18 testes**; restaura a massa antes de cada um e no fim). Cinco rodam
nos dois temas (`nosDoisTemas`), conferindo pelo `cor.ts` a borda na cor do token, o fundo igual à
superfície, o texto `--foreground` com 4,5:1 ou mais sobre ela, o `text-decoration-line: none` e
o ✕ antes do título (pela posição), na cor do texto:

- a D, pendente de hoje, marcada "Não fiz", na Semana, no Dia e no Mês (o ponto vazado: sem fundo,
  borda rosa; o ✕ depois da hora);
- a B (faixa "dia inteiro") e as duas partes do Plantao (24 e 25/06);
- no Mês, a B em contorno; no "+2 mais" de 12/10, a Zeta em contorno sobre o `--popover` e a Água
  nas plantas com o ponto vazado;
- o fantasma do arraste em contorno, e o bloco já no destino (o otimista, com o `PATCH` preso);
- o contraste com FAR em **amarelo** (trocado na tela Categorias): a D na grade e a Zeta no "+N
  mais".

E num tema só:

- antes de as categorias chegarem (o `GET /categorias` preso no recarregamento), a borda fica na
  cor neutra (`--tarefa`), e depois vira rosa;
- os detalhes: "Não fiz" à esquerda da conclusão, na mesma linha, na pendente e na concluída; a
  "Não fiz" com a linha "Não fiz" e o ✕, "Desmarcar 'Não fiz'", "Marcar como concluída", o
  quadradinho vazado e o título sem riscado;
- a repetida (Água nas plantas, seg 12/10): só a ocorrência muda, sem diálogo de escopo, e
  desmarcar a devolve;
- a produtividade: a B (atrasada) deixa a semana em 78% (18 de 23), e a F (futura) a leva a
  **54%** (18 de 33), no indicador e no painel;
- *(novo nesta retomada)* o % do dia, no Mês: a C (concluída) marcada "Não fiz" leva o 06/10 de
  80% a 0%, e o Desfazer o devolve a 80%. É no Mês porque a fase 36 troca o % de hoje pela carga
  no cabeçalho do Dia e da Semana, e o Mês fica com o %;
- o desfazer: marcar avisa "Tarefa marcada como não feita", e o Desfazer volta à pendente (a cor
  cheia); desmarcar avisa "Tarefa marcada como pendente", e o Desfazer volta à "Não fiz";
- concluir uma "Não fiz" (no Mês): "Tarefa concluída", riscada, sem ✕, o dia de 80% a 100%; o
  Desfazer a devolve à "Não fiz" (sem riscado, 80%);
- "Não fiz" numa concluída (a C): tira a conclusão (sem riscado, 43%), e o Desfazer a conclui de
  novo (riscada, 78%).

`analise.spec.ts`: os dois testes do hover do cumprimento conferem o texto novo.

Nenhuma massa mudou.

## TDD

**A etapa vermelha do que o primeiro construtor escreveu não foi registrada**, e não sei em que
ordem ele escreveu teste e código. Na retomada, `typecheck`, `typecheck:e2e` e `lint` passaram de
primeira, e o `nao-fiz.spec.ts` deu 14 passando e **4 falhando pelo comportamento** (a única
vermelha natural): o ponto do Mês, na D e na Água nas plantas, nos dois temas, não estava vazado
(`bordaDe(...).cor` esperava `rgb(194, 24, 91)` e recebeu `rgb(196, 199, 197)`, a borda padrão; o
ponto continuava cheio). Consertei o `style` do ponto (`borderColor` na "Não fiz",
`backgroundColor` na outra), e os 4 passaram.

Para os outros comportamentos, reconstruí a vermelha **revertendo de propósito o trecho da
implementação**, um grupo por rodada, cada um desfeito. Antes da primeira, guardei os 36 arquivos
mudados num `tar` e tirei o `md5sum`; depois de cada rodada, restaurei do `tar` e conferi com
`md5sum -c` (iguais). O `_ProvedorProdutividadeDaRota.tsx`, fora da fase, foi copiado antes e
devolvido, e o `git status` o mostra sem mudança.

| Comportamento | Trecho revertido | Falhou (com o motivo) |
|---|---|---|
| A ação nos detalhes | o botão "Não fiz" tirado de `_AcoesDaSituacao` (o estado antes da fase) | os detalhes (`toBeVisible`: "element(s) not found" no botão "Não fiz"); a repetida e o 78% → 54% (`click`: timeout esperando o botão) |
| O contorno na grade | `CLASSES_DO_CONTORNO` vazio e `corNoEstilo` com a cor cheia | a D da Semana, nos dois temas (borda `rgb(255, 255, 255)` / `rgb(19, 19, 20)`, a `border-background`, no lugar do rosa) |
| O contorno no Mês, sem hora | `classesDaLinha` e `corDaLinha` com a cor cheia | a B do Mês, nos dois temas (borda `rgb(196, 199, 197)` / `rgb(68, 71, 70)` no lugar do verde) |
| O quadradinho vazado | o quadradinho cheio na "Não fiz" | os detalhes (`conferirVazado`: borda `rgb(196, 199, 197)` no lugar do rosa) |
| O aviso do desfazer | `marcarNaoFeita` e `desmarcarNaoFeita` fora de `ACOES_COM_DESFAZER` | o desfazer (`toContainText("Tarefa marcada como não feita")`: "element(s) not found") |
| O texto do desmarcar | `desmarcarNaoFeita` com o texto da conclusão | o desfazer (esperava "Tarefa marcada como pendente", recebeu "Tarefa marcada como não concluídaDesfazer") |
| O indicador 78% → 54% | a produtividade sem recarregar (`versao={versao * 0}` no `_ProvedorProdutividadeDaRota`) | a produtividade (`toHaveText("54%")`, recebeu "78%"); o % do dia (`toHaveText("0%")`, recebeu "80%") |
| O fantasma do arraste | `_CaixaDoFantasma` com a cor cheia | o arraste, nos dois temas, na linha do fantasma (`antesDeSoltar`, borda `rgb(255, 255, 255)` / `rgb(19, 19, 20)`) |
| Só a ocorrência, na repetida | o "Não fiz" mandado sem a `dataOriginal` | a repetida (a API recusa com 422, e os detalhes continuam abertos: `toHaveCount(0)` recebeu 1) |

O cenário do % do dia, escrito nesta retomada, passou de primeira (a ação já existia) e foi
confirmado vermelho pela mutação do indicador. Ficaram sem vermelha própria: a cor neutra antes
das categorias (o ramo é o `COR_NEUTRA` da fase 28, que não mudou), o "Não fiz" numa concluída e o
concluir uma "Não fiz" (a troca de estado é da API; a tela só mostra). Os dois últimos caem junto
com a ação nos detalhes.

## Decisões que tomei (ou que achei tomadas e mantive)

1. **O ✕ é um componente da entidade** (`MarcaNaoFiz` em `entities/ocorrencia/ui`). Ele é
   decorativo (`aria-hidden`); quem diz "não feita" ao E2E é o nome acessível.
2. **O nome acessível ganha ", não feita"**, como o ", concluída". Os E2E acham a tarefa por ele.
3. **O fundo "vazio" na grade é o `--background`, e não transparente.** A superfície da grade é o
   `--background`, e o bloco transparente deixaria as linhas das horas atravessarem o texto. No
   Mês e no "+N mais" a linha não tem fundo nenhum, e aparece a célula ou o `--popover`.
4. **A borda é de 1 px**, a do bloco de sempre (que era `border-background`, para separar os
   blocos lado a lado). O ponto e o quadradinho vazados têm 2 px, para o anel aparecer em 8 e 14
   px.
5. **Nos detalhes, a linha "Não fiz" vem depois da data e da repetição**, antes da categoria, com o ✕ no
   lugar do ícone, como as outras linhas. Os botões ficam na ordem "Não fiz" e depois a conclusão,
   à direita, como o botão único de antes.
6. **O fantasma do arraste fica em contorno sem o ✕:** ele não tem ícone nenhum, nem na pendente.
7. **A pizza da gaveta não tem cenário próprio.** Ela é o planejado, que soma todas as tarefas, e o
   "Não fiz" não a muda. Ela se recarrega pela mesma `versao` do indicador, que o cenário do 78% →
   54% prova.
8. **O cenário do % do dia é no Mês** (acima), para não depender do cabeçalho do Dia e da Semana,
   que a fase 36 muda.

## Desvios do contrato e arquivos fora da lista

- Nenhum arquivo de código fora do "Você possui". O `routes/agenda/_ProvedorProdutividadeDaRota.tsx`
  só foi mutado e devolvido, para a vermelha do indicador.
- Não toquei em nenhum dos arquivos sensíveis ao rebase da fase 36 (`AreaPrincipal.ts`,
  `Produtividade.ts`, `detalhes-tarefa.spec.ts`, as jornadas, `produtividade.spec.ts`,
  `arrastar-tarefa.spec.ts`, o `ProvedorProdutividade` e os cabeçalhos dos dias).
- **Os READMEs** de `detalhes-tarefa`, `grade-horarios`, `grade-mensal` e `mover-tarefa` foram
  atualizados (os de `alteracao`, `tarefa` e `desfazer-tarefa` já tinham sido pelo primeiro
  construtor). `entities/ocorrencia` não tem README, e não criei.
- **No design**, só as seções do contrato (§5.3, §5.4, §5.6, §5.9, §6 e o hover do §5.11). O §6
  ganhou o item "A 'Não fiz' em contorno", com o contraste medido.
- Nenhuma decisão contradiz o `docs/design.md`.
- **"Leia" incompleta:** li também `app/spec/e2e/suporte/Produtividade.ts`, a
  `_ProvedorProdutividadeDaRota.tsx` (para a mutação), o `playwright.config.ts` (a queda do
  `webServer`) e os tokens do `index.css` (só leitura, para o contraste).

## O que ficou pendente

Nada da fase.

## Números medidos

O contrato não pediu. O contraste do texto da "Não fiz" (`--foreground`) sobre a superfície, pela
conta do WCAG com os tokens do `index.css` (o E2E confere 4,5:1 ou mais na tela):

| Superfície | Claro | Escuro |
|---|---|---|
| Grade e células (`--background`) | 16,48 | 14,47 |
| Popover do "+N mais" (`--popover`) | 16,48 | 11,22 |
| (para comparar: o amarelo `#f6bf26` como texto sobre o branco) | 1,69 | — |

## Verificação

Rodada na raiz da vaga 1, depois da última mudança no código, uma suíte por vez (os arquivos
novos no índice, com `git add`, sem commit):

- `pnpm -C api check:static`: passou (código 0; type-coverage 100 %, 12194 / 12194;
  dependency-cruiser sem violação em 103 módulos; Semgrep com 0 achados em 90 arquivos). O
  Semgrep imprimiu um `PermissionError` em `~/.semgrep/settings.yml`, sem mudar o resultado.
- `pnpm -C api test`: passou, 37 arquivos e **886 testes**, em 66 s.
- `pnpm -C app typecheck`: passou (código 0). `pnpm -C app typecheck:e2e`: passou (código 0).
- `pnpm -C app lint`: passou (código 0).
- `pnpm -C app test:e2e`: passou, **302 testes em 20,1 min** (com o de preparar o banco), numa
  rodada só.

**Depois do rebase sobre a fase 36** (`673466d`), rodada pelo subcoordenador, sem mudança no
código desde então (só documentos do plano): `pnpm -C api check:static` passou (Semgrep com 0
achados em 90 arquivos); `pnpm -C api test` passou, 37 arquivos e **886 testes**;
`pnpm -C app typecheck`, `pnpm -C app typecheck:e2e` e `pnpm -C app lint` passaram;
`pnpm -C app test:e2e` passou, **312 testes em 16,1 min** (os 302 daqui e os da fase 36), numa
rodada só.

## Surpresas

- **O ponto vazado não estava vazado.** O primeiro construtor deu ao ponto da "Não fiz" a borda de
  2 px, mas deixou o `backgroundColor` da cor: a borda ficava na cor padrão, sobre um ponto cheio. O
  cenário dele pegava isso; ele só não chegou a rodá-lo.
- **A primeira rodada do spec caiu no `webServer`** ("Timed out waiting 120000ms"), com a máquina a
  100 % de CPU por dois processos `python3.12` que não eram desta vaga. A API de teste levou 48 s
  para subir à mão. Quando eles saíram, o spec rodou normalmente.
- O `--grep` do Playwright filtra pelo título inteiro, com o do `describe` na frente ("os detalhes
  a pendente…").
