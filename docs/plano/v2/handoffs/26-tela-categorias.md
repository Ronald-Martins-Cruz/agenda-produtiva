# Handoff 26 — Tela de Categorias

Estado: **completa**. Verificação depois da última mudança no código, nesta vaga:
`pnpm -C api check:static` (Semgrep, 0 achados, com os arquivos novos no índice por `git add`, sem commit);
`pnpm -C api test` (27 arquivos, 708 testes, 1,2 min; a API não mudou); `pnpm -C app typecheck` (e
`typecheck:e2e`) e `pnpm -C app lint` (0 problemas); `pnpm -C app test:e2e`: 199 testes contando o setup, 198
passaram em 10,9 min e 1 falhou por página em branco depois do `page.goto("/tarefas/nova")`
(`editar-data-serie.spec.ts:203`, a falha conhecida de carga com as outras vagas); o arquivo, rodado de novo
sozinho, passou inteiro (5 cenários e o setup). `categorias.spec.ts`: 14 de 14.

## O que ficou pronto

A tela `/categorias` mostra a árvore das ativas com a cor de cada categoria e faz todas as ações dela (criar
categoria e subcategoria, renomear, trocar a cor, mover, arquivar, desarquivar e excluir com confirmação), com as
arquivadas numa seção recolhida. O app ganhou a entidade `categoria`: o serviço das quatro rotas, o provedor que
carrega a árvore uma vez por sessão (acima das rotas), a busca por id com o caminho e a cor, e a paleta de dez
cores em tokens CSS nos dois temas.

## Contratos para a próxima fase

### A entidade (`@/entities/categoria`)

| Peça | O que é |
|---|---|
| `ProvedorCategorias({ usuarioId, children })` | Em `app/App.tsx`, dentro do `ProvedorAlteracoes`, sob a sessão e **acima do roteador**: vale na Agenda, na Análise, em Categorias e nas páginas da tarefa (`/tarefas/nova`, `/tarefas/:id/editar`). Carrega `GET /categorias` quando o `usuarioId` chega (cada login) e só de novo no `recarregar`. A árvore de outro usuário nunca aparece; a do mesmo usuário, de antes de sair, fica até a nova chegar. |
| `useCategorias()` | `{ arvore, ativas, buscar, carregando, falhou, recarregar }` (abaixo). Fora do provedor, lança. |
| `arvore: readonly Categoria[]` | Como a API devolve: só as categorias, com as subcategorias dentro; ativas e arquivadas juntas, em ordem de pt-BR. Vazia enquanto carrega. |
| `ativas: readonly ResumoCategoria[]` | **A lista para um seletor** (fase 27): na ordem da árvore, cada categoria ativa seguida das subcategorias ativas dela. |
| `buscar(id): ResumoCategoria \| null` | **A busca por id** (fases 27, 28, 30, 31): ativa ou arquivada; `null` se o id não está na árvore carregada (ou ela ainda não chegou). |
| `ResumoCategoria` | `{ id, nome, caminho, cor, arquivada, paiId }`. `caminho`: "Saúde" na categoria, "Saúde › Sono" na subcategoria (`SEPARADOR_DO_CAMINHO = " › "`). `cor`: sempre uma `CorCategoria`; **na subcategoria, a da categoria**. `paiId`: nulo na categoria. |
| `recarregar(): Promise<void>` | O ponto único. Estável, nunca rejeita; a árvore antiga fica até a nova chegar. Chame depois de toda ação que muda as categorias. |
| `carregando`, `falhou` | Ainda não chegou a árvore desta sessão; a última carga falhou (a árvore de antes fica). |
| `Categoria` | Classe com `deObjeto`: `{ id, nome, cor: CorCategoria \| null, paiId: number \| null, arquivada, subcategorias }`. |
| `CorCategoria`, `ehCorDaPaleta(valor)` | `"vermelho" \| … \| "cinza"`, de `PALETA_CATEGORIAS`. |
| `resumirCategorias(arvore)` | A função pura por trás de `ativas` e `buscar` (a árvore achatada, com caminho e cor). |
| `categoriaService` | `listar(signal?)`, `criar({ nome, cor } \| { nome, paiId })`, `editar(id, { nome?, cor?, paiId?, arquivada? })`, `excluir(id)`. Toda resposta não-ok vira `Error`; **no 409, a mensagem é a da API** (`errors` juntos), para mostrar como veio; no resto, "Não foi possível salvar a categoria." / "...excluir a categoria." / "...carregar as categorias.". |
| `DadosNovaCategoria`, `MudancasCategoria` | Os corpos do `POST` e do `PATCH`. |

### A paleta: os tokens e como pintar

- Em `app/src/index.css`, um par por cor e por tema, no padrão do shadcn: `--categoria-<cor>` (o fundo do bloco,
  da amostra, da fatia) e `--categoria-<cor>-foreground` (o texto sobre ele), em `:root` (claro) e no bloco
  `@media (prefers-color-scheme: dark)`. O `@theme inline` os expõe como `bg-categoria-verde` e
  `text-categoria-verde-foreground`.
- **Com a cor vinda da API, pinte por variável**, não por classe (a classe montada em tempo de execução não existe
  para o Tailwind): `tokensDaCor(cor)` → `{ fundo: "var(--categoria-verde)", texto:
  "var(--categoria-verde-foreground)" }`. Em `style`: `style={{ backgroundColor: fundo, color: texto }}` (o bloco
  da fase 28). Em SVG: `fill={fundo}` (as fatias e as barras das fases 30 e 31; o `var()` funciona no atributo,
  como nos exemplos do `Chart` do shadcn). Os tons das subcategorias (fase 30) podem sair de
  `color-mix(in oklab, var(--categoria-verde) 70%, white)`, que segue o tema também.
- `NOME_DA_COR[cor]`: "Verde" (as legendas e as dicas).
- `<AmostraCor cor className? />`: o círculo de 12 px da cor (`aria-hidden`, `data-testid="amostra-cor"`), para
  legendas e listas.
- Contraste texto × fundo de 4,5:1 ou mais nas dez cores, nos dois temas (tabela no design §6; o menor é 5,0, o
  laranja e o verde no claro).

### Constantes (`app/src/shared/config/constantes.ts`, no fim, num bloco da fase 26)

`NOME_CATEGORIA_MAXIMO = 40` e `PALETA_CATEGORIAS` (as dez, na ordem do seletor). Repetem a API; o design §9 já as
tinha (fase 20).

### A tela (`@/features/categorias`)

- `<TelaCategorias />`, desenhada pela `RotaCategorias` (`routes/categorias/`) no painel da casca, com o
  `TituloDaTela` "Categorias" no `NoCabecalho`. Nada na gaveta.
- Nomes acessíveis: `button` "Nova categoria"; `list` "Categorias ativas" com um `listitem` por linha (nome
  acessível = o nome da linha); as subcategorias numa `list` "Subcategorias de <nome>" dentro do `listitem` da
  categoria; `button` "Nova subcategoria" em cada categoria ativa; `button` "Ações de <nome>" → `menu` com
  `menuitem` "Renomear", "Trocar a cor" ou "Mover", "Arquivar" ou "Desarquivar", "Excluir"; `button`
  "Arquivadas (N)" (`aria-expanded`) → `list` "Categorias arquivadas". Diálogos: `dialog` com o título da ação,
  `textbox` "Nome", `radio` por cor ("Vermelho" … "Cinza"), `combobox` "Para", `button` "Cancelar" e "Salvar" (ou
  "Excluir"); os erros são `alert`.

### Page object e cenários (`app/spec/e2e/`)

- **`suporte/PaginaCategorias.ts`** (novo): `PaginaCategorias` (`ativas`, `arquivadas`, `botaoArquivadas`,
  `novaCategoria`, `dialogo`, `linha(nome, secao?)`, `novaSubcategoria(categoria)`, `botaoAcoes(nome, secao?)`,
  `itemDoMenu(acao)`, `acao(nome, acao, secao?)`, `arvore(secao?)` → `["Carreira", "Carreira › Concursos", …]`,
  `corDaAmostra(linha)`, `lerToken(cor)` → `{ fundo, texto }` computados no tema em vigor) e `DialogoCategoria`
  (`titulo`, `nome`, `cores`, `cor(nome)`, `nomesDasCores()`, `para`, `destinos()`, `salvar`, `excluir`,
  `cancelar`, `erro`, `esperarFechar()`, `salvarEFechar()`). Exporta `NOMES_DAS_CORES`, `CORES_DA_PALETA` e os
  tipos `NomeCor`, `CorDaPaleta`, `AcaoDaLinha`. **Para a fase 28/30:** `lerToken(cor)` dá a cor computada de um
  token para comparar com o fundo de um bloco ou de uma fatia.
- **`categorias.spec.ts`** (novo, 14 cenários; restaura a massa antes de cada um e no fim do arquivo):
  - a árvore: a lista inicial na ordem da API, com as cores e sem arquivadas; as ações de cada linha;
  - criar: a primeira cor livre já marcada (vermelho, depois laranja), outra com a cor escolhida (turquesa) e uma
    subcategoria; nome vazio, só espaços ou com 41 caracteres não salva, com 40 salva; nome repetido recusado
    com a mensagem da API, junto do campo (categoria e subcategoria);
  - editar: renomear (subcategoria e categoria, com a ordem nova); trocar a cor; mover (os destinos não têm a
    categoria de agora nem a arquivada);
  - arquivar: a categoria leva as subcategorias às arquivadas, recolhidas ("Arquivadas (3)"), e desarquivar as
    devolve; a subcategoria arquivada sozinha aparece com o caminho, e desarquivá-la sob uma categoria arquivada
    é recusado na linha (`A categoria "Saúde" está arquivada.`, da API de verdade);
  - excluir: a confirmação diz "3 subcategorias saem junto.", cancelar não exclui, confirmar exclui (categoria e
    subcategoria); a recusa de excluir com tarefa (ver Desvios);
  - a paleta, com o sistema em escuro e em claro: a amostra é o token do tema, diferente do outro (o escuro mais
    claro), e o contraste texto × fundo é de 4,5:1 ou mais nas dez cores, nos dois temas.

## TDD (etapa vermelha)

`categorias.spec.ts` rodou inteiro antes de qualquer código de produção: os 14 falharam porque a `list`
"Categorias ativas" não existia (a tela só tinha o título). Depois da árvore e do menu (sem as ações), a árvore,
as ações de cada linha e a paleta ficaram verdes, e os outros 10 falharam cada um no passo da ação ausente:

- criar (cor livre e subcategoria), nome vazio/longo, nome repetido, renomear, trocar a cor, excluir com
  confirmação: o `dialog` não abria (`getByRole('dialog').getByRole('heading')` sem elemento, ou o `fill` do
  "Nome" esgotando o tempo);
- excluir recusado: o botão "Excluir" do diálogo não existia;
- mover: "Arquivar" não fazia nada (`linha("FAR")` com 1 em vez de 0);
- arquivar e desarquivar: a árvore continuou com FAR (`Received + 3`); a subcategoria sozinha: o botão
  "Arquivadas (1)" não apareceu.

Mutações, cada uma desfeita, e o cenário que falhou:

| Mutação | Cenário (falha) |
|---|---|
| `--categoria-verde` do escuro igual ao do claro | a paleta, nos dois temas (`not.toBe("rgb(11, 128, 67)")`) |
| `--categoria-amarelo` do claro `#3a3a3a` (texto escuro sobre fundo escuro) | a paleta (`contraste de amarelo em light`: 1,45) |
| `corSugerida` sempre a primeira da paleta | criar (`Laranja` não marcada) |
| `problemaDoNome` sem o "longo" | nome vazio/longo (Salvar habilitado com 41) |
| a subcategoria arquivada sozinha sem o caminho | arquivada sozinha (`arvore` ≠ `["Saúde › Sono"]`) |
| `destinosDoMover` com as arquivadas | mover (destinos ≠ `["Saúde"]`) |
| `acoesDaLinha` com "Trocar a cor" na subcategoria | as ações de cada linha |
| excluir sem a contagem das subcategorias | excluir com confirmação (`3 subcategorias saem junto.`) |
| a seção das arquivadas começando aberta | arquivar (`aria-expanded` "true") |
| o serviço sem a mensagem do 409 | excluir recusado (recebeu "Não foi possível excluir a categoria.") |
| a subcategoria sem o erro da linha | arquivada sozinha (o `alert` não apareceu) |
| a ação sem o `recarregar` depois | renomear (a árvore não mudou) |
| "Desarquivar" mandando `arquivada: true` | arquivar (FAR não voltou) |

## Decisões que tomei

- **Os textos e a forma das ações** (o contrato não dizia): um ⋮ "Ações de <nome>" por linha com as ações que
  valem para ela; arquivar e desarquivar valem na hora (são reversíveis um pelo outro); as outras abrem um
  diálogo pequeno, no molde dos da agenda ("Nova categoria", `Renomear "Trabalho"`, `Cor de "Saúde"`, `Mover
  "Concursos"`, `Excluir "Carreira"?`). "Nova categoria" e "Nova subcategoria" no lugar de "+ Categoria" e
  "+ Subcategoria" (o "+" é o ícone; o nome diz a ação).
- **O menu oferece o que a API ainda pode recusar** (desarquivar a subcategoria de uma categoria arquivada, mover
  uma subcategoria arquivada): o app não decide a regra da árvore; a recusa aparece na linha ou no diálogo.
- **A subcategoria arquivada de uma categoria ativa aparece sozinha nas arquivadas, com o caminho** ("Saúde ›
  Sono"); a de uma categoria arquivada aparece embaixo dela. "Arquivadas (N)" conta categorias e subcategorias
  (arquivar FAR dá 3). A seção só aparece com alguma arquivada e volta recolhida quando reaparece.
- **A subcategoria não tem amostra de cor na lista.** A cor é só da categoria (escopo §1); com uma amostra por
  linha, a de uma categoria se confundiria com as das filhas. `buscar(id).cor` dá a cor do pai para quem pinta.
- **O nome longo não é cortado pelo campo** (sem `maxLength`): Salvar fica desabilitado e o campo avisa "O nome
  tem no máximo 40 caracteres.", contando sem os espaços das pontas, como a API. Assim colar um nome longo não o
  trunca em silêncio.
- **O nome vai à API como foi digitado:** quem tira os espaços das pontas é ela.
- **A amostra e o bloco usam variável CSS** (`tokensDaCor`), e as classes `bg-categoria-*` existem para quem a
  escreve por extenso.
- **A paleta escura tem texto escuro** (`#1f1f1f`) sobre tons claros, como os eventos do Google no escuro; a clara
  tem texto branco, menos o amarelo. Os valores e o contraste estão no design §6.
- **O seletor de cor é o `RadioGroup` do Radix** direto (`radix-ui`), não o `RadioGroupItem` do shadcn, cujo
  visual (um anel com um ponto) teria de ser todo sobrescrito. O nome da cor é o nome acessível e a dica (`title`)
  de cada círculo (CLAUDE.md: o E2E acha a amostra por ele).
- **O `ProvedorCategorias` fica dentro do `ProvedorAlteracoes`**, num `DadosDaSessao` (era `AlteracoesDaSessao`)
  que lê a sessão uma vez para os dois.
- **O menu não muda quando a ação está em curso.** Clicar duas vezes em "Arquivar" manda dois pedidos iguais; o
  segundo não muda nada na API.

## Desvios do contrato

- **"Excluir uma categoria com tarefa é recusado" não usa uma tarefa da massa.** Neste branch nenhuma tarefa tem
  categoria (a fase 22 dá) e a API ainda não aceita `categoriaId`. Por decisão do subcoordenador, o cenário
  intercepta o `DELETE /categorias/:id` com `page.route` e responde o 409 com o corpo exato da API
  (`{ codigo: "RegraNegocioException", errors: ['"Sono" tem tarefas e não pode ser excluída.'] }`), como o
  `editar-tarefa.spec.ts` faz com um 422. `api/sql/teste/` não mudou. Para trocar por uma tarefa real: tire o
  `page.route` e ponha na massa uma tarefa do usuário 1 em "Sono" (`(select id from categoria where usuario_id =
  1 and nome = 'Sono')`); a asserção continua a mesma.
- **A recusa de "pai arquivado" testada é a do desarquivar**, na linha. A de criar subcategoria sob uma categoria
  arquivada não tem como acontecer pela tela (a categoria arquivada não tem "Nova subcategoria", e o mover só
  oferece as ativas).

## Arquivos fora do "Você possui"

Nenhum. `app/src/app/App.tsx` (o provedor), `app/src/index.css` (os tokens), `app/src/shared/config/constantes.ts`
(só acrescentado, num bloco no fim), `app/src/routes/categorias/RotaCategorias.tsx`, `app/spec/e2e/**` (dois
arquivos novos; nenhum existente mudou) e o `docs/design.md` (§5.10 nova e um item no §6).

## Pendente

- Trocar o `page.route` do cenário "excluir com tarefa" por uma tarefa real da massa, quando a massa tiver
  categoria (ver Desvios).
- A pendência "Corridas nas categorias" (handoff 20) continua: é da API.

## Números

- E2E: 185 → 199 testes com o setup (+14, todos em `categorias.spec.ts`); a suíte inteira em 10,9 min. O
  `categorias.spec.ts` sozinho: 14 cenários e o setup em ~1 min.
- API: 27 arquivos, 708 testes, sem mudança.
- Contraste texto × fundo da paleta: de 5,0 (laranja e verde, no claro) a 11,8 (amarelo, no escuro); a tabela
  inteira no design §6.
- Diferença: 2 arquivos de spec novos, 42 arquivos novos em `app/src` (entidade e feature, com os READMEs) e 5
  alterados (`App.tsx`, `index.css`, `constantes.ts`, `RotaCategorias.tsx`, `design.md`).

## Surpresas

- **O Postgres entrou em recuperação no meio da primeira rodada completa do E2E** (o servidor é o mesmo das três
  vagas): o `restaurarMassa` de `desfazer.spec.ts` recebeu `ECONNRESET` e depois `57P03` ("the database system
  is in recovery mode" / "not yet accepting connections"), e os testes seguintes falharam sem achar a grade (a
  API de teste ficou sem banco). Até ali, 56 tinham passado, `categorias.spec.ts` inteiro entre eles. Parei a
  rodada (só os processos desta vaga), rodei a suíte da API (verde, o banco já tinha voltado) e o E2E inteiro de
  novo.
- **O `FieldError` do shadcn já é `role="alert"`:** serve para a recusa da API e para o nome longo, e o page
  object acha os dois pelo mesmo `alert` do diálogo (nunca há os dois ao mesmo tempo: mudar o nome apaga a
  recusa).
- **Li além da lista do "Leia"** (o contrato não estava errado, só não dava para escrever sem): o provedor de
  `entities/alteracao` (o molde do que vive acima das rotas, por sessão) e o de `entities/ocorrencia` (o
  `recarregar` estável), o `RequisicaoService`, o `useSessao` (só o formato do `estado`), os vendorizados do
  shadcn que usei (`dialog`, `dropdown-menu`, `field`, `input`, `native-select`, `radio-group`), os diálogos da
  agenda (`DialogoEscopo`, `_DialogoDescartar`) e o formulário de criação (o molde visual e o `role="alert"`), os
  page objects e specs de apoio (`Casca`, `Gaveta`, `Cabecalho`, `DialogoEscopo`, `PopoverCriacao`, `cor`,
  `massa`, `relogio`, `sessao`, `tema.spec`, `gaveta.spec`, o `page.route` do `editar-tarefa.spec`), o
  `eslint.config.js`, o `playwright.config.ts` e, na massa da API, só `005-usuarios-login.sql` e
  `007-categorias.sql` (o id do usuário ativo e as categorias dele).
