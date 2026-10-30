# Handoff: Fase 49 — Detalhes do item, agendamento e ciclo de vida na tela

Estado: **completa**. Só app e documento; a API, a massa e o setup do E2E não mudaram.

## O que ficou pronto

O clique no cartão abre os detalhes do item num diálogo: os campos editáveis com "Salvar", "Entrou em
24/09/2026 (há 12 dias)", a agenda do item com "Ver na agenda", o histórico e as ações (Agendar, "Não fiz e
agendar de novo", Concluir e Excluir com o aviso de desfazer, Descartar, Restaurar). O cartão do quadro ganhou a
marca da agenda, que a API dá contra o `hoje` do navegador. Na Agenda, os detalhes da tarefa ligada dizem "Do
backlog · entrou em …", e a página de edição dela troca a repetição por "Tarefas do backlog não se repetem.".

## Contratos para a próxima fase

### `@/entities/backlog`

- `ItemBacklog` ganhou, **no fim do construtor**: `tarefaAgendada: TarefaAgendadaDoItem | null` (`{ id, data,
  hora, horaFim }`), `ultimaNaoFeita: DataCivil | null` (achata o `{ data }` da API) e `situacaoAgendamento:
  SituacaoAgendamento | null` (`"sem_agenda" | "agendado" | "atrasado"`; `null` sem `hoje` na consulta).
- `DetalhesItemBacklog` `{ item, historico }` e `AgendamentoDoItem` `{ id, data, hora, horaFim, situacao:
  SituacaoTentativa }` (`"agendada" | "atrasada" | "concluida" | "nao_feita"`), de `GET /backlog/itens/:id`.
- `backlogService.listar(hoje, signal?)` (**o `hoje` virou o primeiro argumento**; a URL ganhou `&hoje=`).
  Métodos novos: `detalhar(id, hoje, signal?)`, `editar(id, MudancasItem)` → `ItemBacklog`, `agendar(id,
  DadosAgendamento)` e `reagendarAtrasada(id, hoje, DadosAgendamento)` → `alteracaoId`, `concluir(id, hoje)` →
  `alteracaoId`, `descartar(id)` e `restaurar(id)` → `ItemBacklog`, `excluir(id)` → `alteracaoId`.
  `DadosAgendamento` = `{ data, hora, horaFim }` (os dois `null` sem hora); `MudancasItem` = só os campos que
  mudaram. Não-ok vira `Error` com o texto da ação ("Não foi possível agendar o item."); a mensagem da API não é
  lida.
- `ProvedorBacklog` lê o `useHoje()`, manda o `hoje` em toda carga e carrega de novo quando o dia vira.
  `recarregar()` continua o ponto único.
- Textos: `diaCurto(data)` ("qui, 08/10"), `dataDaEntrada(instante)` ("24/09/2026", o dia local) e
  `marcaDaAgenda(item)` → `{ tipo: "agendado" | "atrasado" | "naoFiz", texto } | null`.

### `@/features/quadro-backlog` (com o arraste da 50)

- Público novo: `<ProvedorAbrirItem aoAbrirItem>`, em volta do `QuadroBacklog` (na rota). O `QuadroBacklog`,
  o `_ColunaDoQuadro` e o `_SecaoRecolhida` **não mudaram** nesta fase: o cartão lê o clique por contexto
  (`_contextoAbrirItem`, pelo `_useAbrirItem(item)`, que devolve o `onClick` ou `undefined` sem o provedor).
- `_CartaoItem`: o `li` ganhou `onClick={aoClicar}` (abre os detalhes, também nos concluídos e descartados),
  ao lado do `onPointerDown` do arraste; o `classesDoCartao` da 50 ganhou o 4º argumento, `clicavel`
  (`cursor-pointer hover:shadow-md`), e, no fim, `<MarcaDaAgenda item />`. A marca não aparece fora do quadro
  porque o `marcaDaAgenda` devolve `null` no item concluído ou descartado (assim o `CartaoItem` não ganhou
  ramo, e fica no limite de complexidade do lint).
- **Clique e arraste:** os detalhes abrem só no `onClick` (o `click` do React), nunca no `pointerdown` nem no
  `pointerup`. O `click` do fim de um arraste (inclusive o solto sobre o próprio cartão depois do limiar) é
  engolido na captura da janela pelo `_useEngolirClique` da 50, e não chega ao `onClick`. O cenário "o clique
  e o arraste" do `backlog-ciclo-vida.spec.ts` confere os três casos.
- **Para a 51:** o toque longo que vira arraste precisa engolir o `click` do mesmo jeito; o toque simples abre
  os detalhes pelo mesmo `onClick`.

### `@/features/detalhes-item-backlog` (novo)

- `useItemAberto()` → `{ item, abertura, abrir(item), fechar() }`; `DialogoItemBacklog({ controle })`.
  `RotaBacklog` = `ProvedorBacklog` › (`NoCabecalho`, `ProvedorAbrirItem aoAbrirItem={detalhes.abrir}` ›
  `QuadroBacklog`, `DialogoItemBacklog`, `_AvisoDoBacklog`).
- Um `Dialog` só (Radix, modal), com etapas (`_DialogoAberto`): "Detalhes do item" (`aria-label`, sem
  `DialogTitle`), "Agendar" / "Não fiz e agendar de novo" e "Excluir item?" (estas pelo `DialogTitle`).
  **Para a 51:** a folha do compacto é trocar `Dialog`/`DialogContent` por `Sheet`/`SheetContent` nesse
  arquivo; os nomes das etapas ficam.
- Depois que a API aceita: `registrar(id, acao)` → fecha → `recarregar()` do quadro. Agendar e reagendar
  registram `"criar"` (fecham o aviso aberto, sem desfazer); Concluir e Excluir, `"concluirItem"` e
  `"excluirItem"`. Editar, Descartar e Restaurar não gravam alteração e não mexem no aviso.

### Aviso de desfazer

- `AcaoAlteracao` ganhou `"concluirItem"` e `"excluirItem"` (em `ACOES_COM_DESFAZER`); textos "Item concluído"
  e "Item excluído".
- `@/features/desfazer-tarefa`: `AvisoDoCantoDaTela({ recarregar })` (novo), o aviso numa tela sem
  `ProvedorOcorrencias`; o `AvisoDoCanto()` da agenda passou a ser ele com o `recarregar` das ocorrências. O
  aviso aberto saiu para `_AvisoAberto.tsx`, igual, com o `recarregar` por prop. No Backlog, um aviso feito
  na Agenda (ainda na tela) também aparece, e o "Desfazer" recarrega o quadro.

### Tarefa e ocorrência

- `OrigemBacklog` `{ id, criadoEm }` (`@/entities/tarefa`, `OrigemBacklog.ouNulo(dado)`), no fim do construtor
  da `Tarefa` e da `Ocorrencia` (`origemBacklog`). **A `Ocorrencia` tem 13 argumentos**; o `comMovimento` de
  `mover-tarefa` repassa o novo.
- `detalhes-tarefa`: `_OrigemNoBacklog`, depois da categoria. `editar-tarefa`: `EdicaoTarefa` ganhou
  `doBacklog?` e `FormularioEdicao`, `doBacklog`; `_SemRepeticao` fica no lugar do `SeletorRepeticao`.

### Page objects (`app/spec/e2e/suporte/Backlog.ts`, só acréscimos)

- `CartaoBacklog.marca` e `abrir()` (clica no título).
- `DialogoItemBacklog`: `dialogo`, `titulo`, `descricao`, `peso`, `categoria` (`CampoCategoria`), `salvar`,
  `fechar`, `entrada`, `historico`, `linhasDoHistorico()` (espera a lista), `agendar`, `naoFizEAgendar`,
  `concluir`, `descartar`, `restaurar`, `excluir`, `verNaAgenda`, `motivoDoDescarte`, `erro`; o formulário
  (`formulario`, `data`, `diaInteiro`, `inicio`, `termino`, `salvarAgendamento`, `cancelarAgendamento`,
  `agendarPara(data, horario?)`); a confirmação (`confirmacao`, `confirmarExclusao`).
- `ApiDoBacklog(page)`: `idDoItem(titulo)`, `agendar(titulo, { data, hora?, horaFim? })` → id da tarefa,
  `marcarNaoFeita(tarefaId)`. Chama a API pelo `fetch` da página, com a sessão de quem entrou; é o jeito de
  montar a tarefa atrasada e a "Não fiz" sem mexer na massa. Recarregue a tela depois.
- O `PopoverDetalhes.ts` (o "DetalhesTarefa.ts" do contrato) não mudou: a linha nova se acha por
  `texto("Do backlog · entrou em 06/09/2026")`.

## TDD

- `backlog-ciclo-vida.spec.ts` (11 cenários): **vermelho em 10 de 11, pelo comportamento** (o diálogo "Detalhes
  do item" e a marca do cartão não existiam). O "concluir a tarefa na agenda leva o item para os concluídos"
  passou de primeira (a API da 47 já fazia, e o quadro carrega ao abrir). Quebra: `listar` sem
  `incluirConcluidos=true` → falhou (a lista "Concluídos de Lazer" vazia). Uma primeira tentativa de quebra (um
  cache do quadro entre as aberturas da tela) não o derrubou, porque o cenário vai à Agenda por `goto`.
- Acrescentado depois do verde, no cenário da edição: com mudança não salva, "Agendar" e "Concluir" ficam
  desabilitados. Quebra: `desabilitadas` sem a mudança → falhou (`Received: enabled`).
- Na conciliação com a 50, o 12º cenário, "o clique e o arraste" (o clique abre; o arraste para o fim da
  lista não abre; passar do limiar e soltar sobre o próprio cartão não abre; o clique seguinte abre). Passou de
  primeira (o código da 49 já estava no `onClick`, e o da 50 já engolia o clique). Quebra: os detalhes no
  `onPointerUp` em vez do `onClick` → falhou no solto sobre si (`Expected: 0, Received: 1` no diálogo).
- Achado da revisão, no mesmo cenário da edição: com o peso trocado e o título apagado, "Salvar", "Agendar" e
  "Concluir" ficam desabilitados. Vermelho pelo comportamento: "Agendar" `Received: enabled` (a trava usava o
  `mudancasDoItem`, `null` também com o título inválido). Correção: `formularioMudou` (difere do item) trava as
  ações e mostra o aviso; o `mudancasDoItem` (difere e o título é válido) só habilita o "Salvar".

## Decisões que tomei

- **Um diálogo com etapas**, e não diálogos empilhados: Agendar, "Não fiz e agendar de novo" e "Excluir item?"
  trocam o conteúdo, e o nome da janela muda junto. Esc e o clique fora fecham tudo; "Cancelar" volta aos
  detalhes.
- **"Salvar" fecha a janela**, como o Salvar da criação e da edição, e só se habilita com mudança e o título
  válido. **Com mudança não salva, as ações ficam desabilitadas** ("Salve as mudanças antes das ações."): um
  Agendar levaria o título de antes para a tarefa.
- **O clique pelo contexto (`ProvedorAbrirItem`)** e não por prop que desce pelo quadro: assim o
  `QuadroBacklog`, as listas e as seções, que a 50 mexe em paralelo, ficaram intactos.
- **O clique fica no `li`**, e não num `button` em volta do cartão: o `h3` dentro de um botão perderia o papel
  de `heading`, que os page objects da 48 usam.
- **Agendar e reagendar registram `"criar"`**, sem ação nova: não têm desfazer na tela e fecham o aviso aberto,
  exatamente como criar uma tarefa.
- **O `textoDoAviso` virou um `Record`**: com os dois casos novos, o `switch` passava da complexidade 10.
- **"Ver na agenda" vai à visão inicial das Preferências**, no dia da tarefa (`caminhoDaVisao`), também na
  atrasada.
- **O formulário do Agendar abre em hoje, com "Dia inteiro" marcado** (o item não tem hora); desmarcar põe a
  próxima hora cheia e 1 h, como a criação.
- **Só `origemBacklog`, sem `itemBacklogId`, na `Tarefa` e na `Ocorrencia`**: o `origemBacklog.id` é o mesmo
  número, e ninguém no app usa o outro.
- **As ações pela situação:** o concluído só tem "Excluir" (volta ao quadro pelo desmarcar ou pelo desfazer da
  tarefa, como a 46 diz); o descartado, "Restaurar" e "Excluir". Os campos se editam em qualquer situação (o
  `PATCH` aceita).
- **A marca:** agendado em `text-primary`, atrasado em `text-destructive` e `font-medium` (o "destaque"),
  "Não fiz em" em `text-muted-foreground`; o cartão fora do quadro não tem marca, como não tem espera.
- **Repeti pequenas coisas para não cruzar features:** os `PESOS` do seletor e a próxima hora cheia (de
  `criar-tarefa`), e a validade do título (de `quadro-backlog`). O "24/09/2026" é montado à mão
  (`dataDaEntrada`), porque o `data-civil` não tem formatador com dois dígitos.
- **No design, mexi também na §5.7** (uma frase: a tarefa do backlog não se repete), além de §5.6, §5.9 e
  §5.13; é a página de edição, e sem a frase o design deixaria de descrever o sistema.

## O que ficou pendente

- O diálogo é o mesmo no compacto (centralizado, `max-w` da tela); a folha pela base é da 51.
- A etapa "Detalhes do item" não tem `DialogTitle` (o nome é o `aria-label`, como as folhas da v3), e o Radix
  avisa no console, como já avisa nas folhas.
- Continua a pendência da 47: desfazer uma operação numa tarefa ligada desfaz junto um descartar ou um
  restaurar feito no meio.

## Números medidos

O contrato não pediu. `backlog-ciclo-vida.spec.ts` sozinho: 11 cenários e o setup em ~48 s (antes do 12º).

## Conciliação com a fase 50 (rebase sobre `2cd3c3d`)

O subcoordenador commitou a 49 num commit provisório e rebaseou sobre a `main` com a 50; resolveu o
`docs/design.md`, e eu os outros oito conflitos, ficando com os dois lados (todos só acrescentavam):

- `entities/backlog`: o `ItemReordenacao` e o `reordenar` da 50 ao lado dos tipos e métodos da 49 (`tipos.ts`,
  `model/index.ts`, `index.ts`, `BacklogService.ts`, README). O `listar(hoje, signal?)` da 49 ficou.
- `_CartaoItem.tsx`: o `onPointerDown`, o `data-cartao-backlog`, o `classesDoCartao` e o `PontoDeQueda` da 50,
  com o `onClick` da 49. A 50 deixou a função no limite de complexidade (10); o clique saiu para o
  `_useAbrirItem` (novo), o `cursor-pointer` foi para o `classesDoCartao` (4º argumento) e o "só no quadro" da
  marca foi para o `marcaDaAgenda` (`entities/backlog/ui/textosDaAgenda.ts`).
- `quadro-backlog/README.md`: as duas descrições do cartão juntas; o "**Para a 49:**" da 50 virou o que vale.
- `spec/e2e/suporte/Backlog.ts`: os imports dos dois lados. O comentário do `contarCliques` da 50 ("Enquanto
  os detalhes do item (fase 49) não existem") foi atualizado.
- Os arquivos que o git juntou sozinho (`QuadroBacklog.tsx`, `_ColunaDoQuadro.tsx`, `_SecaoRecolhida.tsx`)
  continuam sem nada da 49: o clique chega por contexto. O `erroDaCarga` e o `segurarACarga` da 50 não
  precisaram mudar: o aviso de desfazer e o diálogo da 49 vão num portal fora do `main`, e o spec da 49 não
  segura a carga.
- **Dois cenários da 50 mudaram, sem mudar o que afirmam** (`backlog-arraste-desktop.spec.ts`, "o clique no
  cartão": "sem passar do limiar…" e "solto no mesmo lugar…"). Eles contam os `click` do cartão e, depois do
  clique, liam a contagem e os títulos da lista. Agora o clique abre os detalhes, que são modais: o Radix
  esconde o resto da página da árvore de acessibilidade, e o cartão some para o localizador (timeout no
  `getAttribute`). Depois de cada clique que abre, eles conferem que o diálogo abriu e o fecham com Esc (cinco
  linhas cada, e o import do `DialogoItemBacklog`); as asserções da 50 ficaram iguais. O próprio page object
  da 50 previa a troca.

## Verificação

**Depois da correção do achado da revisão** (a trava das ações com o título apagado; só `detalhes-item-backlog`
e o spec mudaram), na raiz da vaga 1, um comando por vez, depois da última mudança:

- `pnpm -C api check:static`: passou (type-coverage 100,00 %, 15160/15160; dependency-cruiser sem violações,
  107 módulos e 358 dependências; Semgrep, 0 achados em 94 arquivos).
- `pnpm -C api test`: 42 arquivos, 995 testes passaram (64,2 s).
- `pnpm -C app typecheck`: passou. `pnpm -C app lint`: passou (0 avisos).
- `pnpm -C app test:e2e` com os três specs do Backlog, `backlog-ciclo-vida`, `backlog-quadro` e
  `backlog-arraste-desktop`: **37 passaram em 2,0 min**, nenhum `flaky`, nenhuma falha.

**Depois da conciliação com a 50** (o rebase parado sobre `2cd3c3d`, com os conflitos resolvidos e no índice),
na raiz da vaga 1, depois de `pnpm install --frozen-lockfile` em `api/` e `app/` e de
`pnpm -C api db:recriar:teste`, um comando por vez, depois da última mudança:

- `pnpm -C api check:static`: passou (type-coverage 100,00 %, 15160/15160; dependency-cruiser sem violações,
  107 módulos e 358 dependências; Semgrep, 0 achados em 94 arquivos).
- `pnpm -C api test`: 42 arquivos, 995 testes passaram (67,4 s).
- `pnpm -C app typecheck`: passou. `pnpm -C app lint`: passou (0 avisos).
- `pnpm -C app test:e2e` com os 12 specs da mudança: **152 passaram em 10,1 min, 1 `flaky`**, nenhuma falha.
  Specs: `backlog-ciclo-vida` (12 cenários), `backlog-arraste-desktop`, `backlog-quadro`, `detalhes-tarefa`,
  `editar-tarefa`, `desfazer`, `nao-fiz`, `arrastar-tarefa`, `tarefa-celular`, `alternador`, `repeticao` e
  `editar-data-serie`. O `flaky` foi o `backlog-quadro.spec.ts:363` ("abaixo de 1024 px"): na primeira
  tentativa, a página de login não desenhou o campo "E-mail" em 30 s (a página em branco do ambiente); na
  repetição, passou em 2,1 s.

**Antes da conciliação** (o código só da 49, sobre `1f9502e`), depois da última mudança de então:

- `pnpm -C api check:static`: passou (type-coverage 100,00 %, 15160/15160; dependency-cruiser sem violações,
  107 módulos e 358 dependências; Semgrep, 0 achados em 94 arquivos).
- `pnpm -C api test`: 42 arquivos, 995 testes passaram (67,9 s).
- `pnpm -C app typecheck`: passou. `pnpm -C app lint`: passou (0 avisos).
- `pnpm -C app test:e2e` com os specs da mudança: **140 passaram em 9,3 min**, nenhum `flaky`, nos 11 specs
  `backlog-ciclo-vida`, `backlog-quadro`, `detalhes-tarefa`, `editar-tarefa`, `desfazer`, `nao-fiz`,
  `arrastar-tarefa` (a `Ocorrencia` e o `comMovimento`), `tarefa-celular` (o aviso refeito, por cima das
  folhas), `alternador`, `repeticao` e `editar-data-serie` (a página de edição).
- Depois disso só mudou o spec novo (a asserção das ações com mudança não salva): `backlog-ciclo-vida` e
  `backlog-quadro` de novo, **24 passaram em 1,3 min**, nenhum `flaky`.

A massa e o setup do E2E não mudaram: a suíte completa não é pedida.

## Arquivos fora do "Você possui"

- `app/src/entities/tarefa/` (`OrigemBacklog.ts` novo, `Tarefa.ts`, os `index.ts`, README) e
  `app/src/entities/ocorrencia/model/Ocorrencia.ts`: o campo `origemBacklog` (o contrato manda pôr no tipo da
  tarefa e da ocorrência).
- `app/src/features/mover-tarefa/model/movimento.ts`: uma linha (o argumento novo da `Ocorrencia`).
- `app/spec/e2e/backlog-arraste-desktop.spec.ts` (da 50): dois cenários fecham os detalhes que o clique agora
  abre (ver "Conciliação com a fase 50").
- `app/src/entities/alteracao/` (`AlteracaoRegistrada.ts`, `ProvedorAlteracoes.tsx`, README) e
  `app/src/features/desfazer-tarefa/` (`_textos.ts`, `AvisoDoCanto.tsx`, `_AvisoAberto.tsx` e
  `AvisoDoCantoDaTela.tsx` novos, os `index.ts`, README): o aviso do item no Backlog. O contrato apontava
  `features/aviso-desfazer`, que não existe.
- `app/src/features/detalhes-tarefa/README.md` e `editar-tarefa/README.md` (os `ui/**` são da fase).
- `docs/design.md` §5.6, §5.7 e §5.9 (uma ou duas frases cada), além da §5.13.
- Li além do "Leia": o `ValidadorTarefa.agendamento` e o `ItemBacklogDto` da API (as formas), `shared/` (hooks,
  `data-civil`, `hora`, constantes, os shadcn `dialog`, `input`, `button`), `features/criar-tarefa` (o par de
  campos e a próxima hora cheia), `entities/preferencias`, `entities/visao`, `app/App.tsx`, `router.tsx`, o
  `eslint.config.js`, o `playwright.config.ts` e os page objects `PaginaEdicao`, `GradeHorarios`,
  `CampoCategoria`, `AvisoDesfazer`, `sessao`, `massa`, `relogio` e `portas`, e a massa `070-backlog.sql`.

## Surpresas

- **Três caminhos do contrato não existem:** `docs/plano/v1/handoffs/09-detalhes-tarefa.md` (é o
  `12-criar-detalhes.md`), `app/src/features/aviso-desfazer/**` (é `desfazer-tarefa`) e
  `app/spec/e2e/suporte/DetalhesTarefa.ts` (é `PopoverDetalhes.ts`).
- **O exemplo "qui, 31/10" do contrato cai num sábado em 2026**; os cenários usam qui, 08/10 e seg, 05/10.
- O hook do ambiente barra comandos acima de 7500 bytes; o trecho grande do page object foi pelo scratchpad.
