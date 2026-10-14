# Handoff 27 — Categoria obrigatória

Estado: **completa**, com a emenda da fase 29 e a parte da fase 28. O trabalho foi rebaseado sobre a `main` em
`67214ba` (só o conflito da `Ocorrencia.ts` era meu) e, por fim, pelo subcoordenador, sobre `d950875` (a fase 30;
só o `decisoes.md` conflitou). A verificação está no fim deste arquivo e rodou depois da última mudança no código.

## O que ficou pronto

A categoria é obrigatória nos três lados ao mesmo tempo: a migração `007` (com a guarda do escopo §7) torna
`tarefa.categoria_id` obrigatória e a exige na ocorrência editada, a API recusa o `POST` sem `categoriaId` e os
tipos deixaram de ser nulos, e o popover e a página ganharam o campo Categoria, uma caixa de combinação que filtra
por trecho do caminho, sem diferença de maiúsculas e acentos, com o Salvar desabilitado sem ela.

## Contratos para a próxima fase

### A migração 007 e a mensagem da guarda (para o coordenador repassar)

Com qualquer tarefa no banco, `pnpm db:migrar` para na 007, não muda nada (a transação do migrador volta
inteira) e diz, por exemplo com 2 tarefas:

```
Erro ao aplicar 007-categoria-obrigatoria.sql: A migração 007 exige a agenda sem tarefas (v2): o banco tem 2 tarefas. Na v2 toda tarefa tem categoria, e a agenda começa vazia, com as categorias prontas. Apague as tarefas (delete from tarefa; as ocorrências vão junto) e rode pnpm db:migrar de novo. Nada foi alterado.
```

Com 1, "o banco tem 1 tarefa". Sem tarefas, a 007: `tarefa.categoria_id` vira `not null`; a `ocorrencia` ganha
o check `ocorrencia_categoria_na_editada` (`not editada or categoria_id is not null`); o diário `alteracao` é
apagado. A linha só excluída ou só concluída continua sem categoria (o check da 005).

**Atenção, bancos de teste:** o seed (`popular-dados-teste.cjs`) aplica as pendentes **antes** de limpar a massa.
Num banco de teste que está na 006 com a massa (o da worktree principal, e o de cada vaga depois do rebase), a
guarda para o seed com essa mensagem. Basta, uma vez, `pnpm -C api db:recriar:teste`: o banco volta vazio e o
seed aplica a 007 e carrega a massa. No banco de desenvolvimento, se o usuário tiver tarefas, a migração para e a
decisão é dele.

### A API

| Rota | `categoriaId` |
|---|---|
| `POST /tarefas` (corpo) | **obrigatório**. Ausente: 422 `categoriaId: categoriaId e obrigatorio`; nulo: 422 `categoriaId: categoriaId deve ser o id de uma categoria`. O resto como na fase 22 (formato, `categoria nao encontrada`, 409 da arquivada) |
| `PATCH /tarefas/:id` (corpo) | sem mudança: opcional (ausente não muda), nulo é 422 |
| respostas (`tarefa`, `GET /ocorrencias`) | `number`, nunca nulo |

- Tipos: `categoriaId: number` em `Tarefa`, `TarefaDto`, `Ocorrencia`, `EdicaoOcorrencia` e `DadosTarefa`;
  `LinhaTarefa.categoriaId: string | number` (o `idOuNulo` saiu; `Number(...)`). Na `LinhaExcecao` continua
  nulável (a linha não editada), e a edição só se monta com ela presente.
- `GestorTarefa.exigirCategoria(usuarioId, categoriaId: number | undefined, atuais: readonly number[])`; a
  leitura da categoria ficou onde estava (fora da transação; pendência da fase 22, sem conserto).
- `ValidadorTarefa`: `categoriaId` sem `nullable().default(null)` no criar; a mensagem de ausente é nova.
- OpenAPI **0.10.0** (a fase 29 levou a 0.9.0): `categoriaId` em `required` do `CriarTarefa`, sem `"null"` em `Tarefa`, `Ocorrencia` e
  `CriarTarefa`, e a descrição do `POST` com os dois 422.

### O app: os tipos

- `Tarefa.categoriaId: number` e `Ocorrencia.categoriaId: number`, os dois **logo depois de `peso`** no construtor
  (o `deObjeto` lê `categoriaId`). A `comMovimento` do `mover-tarefa` passa o da ocorrência.
- `DadosNovaTarefa.categoriaId: number`; `MudancasTarefa.categoriaId?: number`.
- `criar-tarefa`: `FormularioCriacao.categoriaId: number | null` (`null` ao abrir; não há padrão);
  `dadosDaTarefa` devolve `null` sem ela.
- `editar-tarefa`: `FormularioEdicao.categoriaId: number | null` e `CamposDigitados.categoriaId`;
  `DadosFormulario.categoriaId: number`. `formularioDaTarefa` abre com a da ocorrência (ou da tarefa);
  `formularioNovo`, com a que veio digitada, ou `null`. `dadosDoFormulario` devolve `null` sem ela;
  `formularioMudou` conta a categoria (sair com ela mudada pergunta); `mudancasEntre` manda `categoriaId` só
  quando ela mudou. Mudar só a categoria numa repetida oferece os três escopos (a regra dos escopos olha só a
  repetição); com "Esta tarefa", ela vai (só a `repeticao` sai).
- "Mais opções": o `digitado` do estado da navegação leva `categoriaId`; `digitadoDoEstado`
  (`routes/tarefa/_estadoDaNavegacao.ts`) a lê como número, e o que não for número vira `null` (sem descartar o
  resto).

### O campo Categoria (`@/entities/tarefa`)

- **`CampoCategoria({ categoriaId, aoMudar })`** (`entities/tarefa/ui/CampoCategoria.tsx`), o único lugar do
  campo: o popover o põe depois do Início/Término, antes do Peso; a página, depois da linha, antes do Peso. Não
  guarda a escolha: quem usa a controla e desabilita o Salvar sem ela. Lê `useCategorias()` (`ativas` e
  `buscar`), então fica sob o `ProvedorCategorias`.
- O gatilho é um botão `combobox` com o rótulo visível **"Categoria"** (ícone `Tag` e `Label`, como o Peso).
  Mostra a cor e o caminho da escolhida ("Saúde › Sono"), ou **"Escolha a categoria"**; a categoria da tarefa
  que foi arquivada depois aparece como **"Saúde › Sono (arquivada)"** (`textoDaCategoria` e
  `ESCOLHA_A_CATEGORIA`, em `entities/tarefa/ui/textos.ts`, não exportados).
- O clique abre, num `Popover` do Radix, o `Command` do shadcn (`_ListaCategorias.tsx`): o filtro
  (**`combobox` "Filtrar categorias"**, placeholder "Filtrar") e a lista (**`listbox` "Categorias"**, uma
  `option` por categoria ativa, com a amostra da cor e o caminho, na ordem da árvore; a escolhida vem marcada).
  Sem resultado: "Nenhuma categoria encontrada.". O filtro é `shouldFilter={false}` + `filtrarCategorias`.
  Clique, setas e Enter escolhem (cmdk); o Enter não envia o formulário (o cmdk faz `preventDefault`, e a lista
  está num portal, fora do `<form>`). Esc fecha só a lista (o Radix só fecha a camada mais alta). O trecho
  recomeça vazio a cada abertura.
- **`filtrarCategorias(categorias, trecho)`** (`@/entities/categoria`, `model/filtro.ts`, puro): as que têm o
  trecho em qualquer parte do `caminho`, sem acentos (NFD sem as marcas) e em minúsculas, na ordem recebida;
  os espaços das pontas do trecho não contam; sem trecho, todas. Com a lista inicial: "so" → "Carreira ›
  Concursos", "FAR › Habilidades sociais", "Saúde › Sono"; "sau" e "saú" → "Saúde" e as quatro filhas.
- Vendorizados (novos): `shared/shadcn/command.tsx` e `shared/shadcn/input-group.tsx` (o `CommandInput` usa o
  `InputGroup`). Dependência nova: **`cmdk` 1.1.1** (exata), em `app/package.json` e `app/pnpm-lock.yaml`.

### Page objects (`app/spec/e2e/suporte/`)

- **`CampoCategoria.ts`** (novo): `new CampoCategoria(page, onde)` com `campo` (o `combobox` "Categoria" dentro de
  `onde`), `filtro`, `lista` e `opcoes` (procurados na página: a lista abre num portal), `opcao(caminho)`,
  `corDaOpcao(caminho)` (a cor computada da amostra), `abrir()`, `filtrar(texto)` e `escolher(caminho)` (clica,
  espera a lista fechar e o campo mostrar o caminho). Exporta `ESCOLHA_A_CATEGORIA` e
  **`CATEGORIA_PADRAO_DOS_TESTES = "Saúde › Alimentação"`**.
- `PopoverCriacao`: `categoria` (`CampoCategoria`), `escolherCategoriaPadrao()`; **`criar(titulo)` escolhe a
  padrão** antes de salvar.
- `PaginaEdicao`: `categoria` e `escolherCategoriaPadrao()`.

### A fase 28 (feito no rebase sobre `67214ba`)

- **O conflito em `app/src/entities/ocorrencia/model/Ocorrencia.ts`:** a 28 tinha `categoriaId: number | null`
  (com `categoria === null ? null : Number(categoria)` no `deObjeto`) e o comentário "nula só enquanto a API a
  aceita opcional (até a fase 27)". Ficou `categoriaId: number`, logo depois de `peso`, com `Number(categoriaId)`
  no `deObjeto`, e o comentário diz que toda tarefa tem uma. A `comMovimento` (`mover-tarefa/model/movimento.ts`)
  juntou sozinha, com uma linha só de `atual.categoriaId` (conferi).
- **O ramo neutro da tarefa sem categoria saiu** (contrato, tarefa 2): `useCategoriaDaTarefa(categoriaId: number)`
  é só o `buscar(categoriaId)`, e `TarefaPintada.categoriaId` é `number`. O `COR_NEUTRA` da `paleta.ts` ficou: é
  a cor enquanto as categorias da sessão não chegaram, ou se a carga delas falhou (o `buscar` dá `null`). Todos
  os que pintam já passavam a `Ocorrencia`, então nenhum chamador mudou.
- **Os textos velhos:** os comentários de `useCategoriaDaTarefa.ts`, `useCorDaTarefa.ts` e `paleta.ts` (o
  `COR_NEUTRA`), o README de `entities/categoria` (a cor das tarefas e o `useCategoriaDaTarefa`) e o
  **design §6**, "A cor na agenda": saiu "Sem categoria (o `categoriaId` nulo, só até a fase 27)", e a frase diz
  que a neutra vale antes de as categorias chegarem ou se a carga falhou. O §6 não está no que a fase possui:
  mudei só essa frase.
- **Os E2E da 28** (`cores-agenda.spec.ts`, `virada-do-dia.spec.ts` e os page objects `cor.ts`,
  `GradeMensal.ts` e `PopoverDetalhes.ts`) não criam tarefa nem contavam com a cor neutra: nenhum setup mudou. A
  massa não mudou (nada do usuário 1 em 12/10).
- **A pendência da 28 do `lerToken` repetido:** `PaginaCategorias.lerToken(cor)` passou a ser o
  `lerTokenDaCategoria(page, cor)` de `suporte/cor.ts` (uma linha; as duas liam os mesmos tokens por uma sonda, no
  mesmo formato `rgb(...)`), e o `categoria-tarefa.spec.ts` usa o de `cor.ts` direto. O `categorias.spec.ts`
  continua chamando `pagina.lerToken`, sem mudança.

## A categoria padrão dos testes e os cenários que passaram a escolher uma

`CATEGORIA_PADRAO_DOS_TESTES` é **"Saúde › Alimentação"**, uma das sete em que a massa do usuário 1 pode ter
tarefa (nunca Carreira, as filhas, nem Sono). Passaram a escolher a padrão, sem mudar o que afirmam:

- pelo `criar(titulo)` do `PopoverCriacao`: todos os que já o usavam (`criar-tarefa`, `desfazer`);
- com `escolherCategoriaPadrao()` no popover: `criar-tarefa` (o da Semana, o do Mês e o do título vazio, em que a
  categoria vem escolhida antes, para só o título decidir), `arrastar-tarefa` (a tarefa fora da grade), `termino`
  (o "Ligar para o banco", a "Viagem noturna", o término igual ao início, o "Mais opções" do término e o Plantão)
  e `editar-tarefa` (o "Mais opções" do popover rápido);
- com `escolherCategoriaPadrao()` na página nova: os `criarSerie` de `editar-data-serie` e `repeticao-gravada`, e
  o `abrirNova` de `repeticao` (escolhe ao abrir).

A **jornada** escolhe de propósito: o orçamento e o relatório em "Carreira › Trabalho", a escola em "FAR", e os
exercícios na página do "Mais opções" (que abre com "Escolha a categoria") em "Saúde › Atividade física", que a
página de edição mostra no `passo6` (`jornada.spec.ts:365`). O usuário da jornada (4) não entra na regra da massa do usuário 1.

No `categorias.spec.ts`, "excluir uma categoria com tarefa é recusado" deixou o `page.route`: exclui de verdade
"Atividade física" (B, a Caminhada e as da `040`) e espera a mensagem da API, `"Atividade física" tem tarefas e
não pode ser excluída.`. A massa não mudou.

## E2E novo: `categoria-tarefa.spec.ts` (9 cenários)

- o campo começa com "Escolha a categoria" e o Salvar fica desabilitado sem categoria, no popover e na página nova;
- Enter na lista filtrada escolhe a primeira sem salvar (o popover continua aberto, com o título preenchido), e
  Esc fecha só a lista;
- a lista: as 12 ativas na ordem da árvore, a cor de três opções igual ao token da paleta (verde, rosa, azul); o
  filtro com a lista exata da regra: "so" → Concursos, Habilidades sociais e Sono; "saú" e "sau" → Saúde e as
  filhas; "SONO" → Sono; "xyz" → nenhuma e "Nenhuma categoria encontrada.";
- arquivar Sono e FAR (pela tela Categorias, no próprio teste) tira as duas, e as filhas de FAR, da lista;
- criar numa subcategoria ("Saúde › Sono") e numa categoria ("FAR"), com o `POST` levando a categoria e a página
  de edição reabrindo com ela;
- "Mais opções" leva a categoria para a página, que a salva;
- mudar a categoria de uma avulsa (D): sair sem salvar pergunta, e o `PATCH` é exatamente `{ categoriaId }`;
- numa série (Água nas plantas), os três escopos oferecidos; "Esta tarefa" (`PATCH` `{ categoriaId, escopo:
  "esta", dataOriginal }`) muda só a de 14/10, e "Todas" a leva a toda a série;
- a tarefa numa categoria arquivada (B, com "Atividade física" arquivada no teste): a página abre com "Saúde ›
  Atividade física (arquivada)", ela não está na lista, e mudar o título manda só `{ titulo }` e a mantém.

## TDD (etapa vermelha, por comportamento)

API:

- **A guarda:** com a `007` escrita sem a guarda, os dois cenários da guarda falharam pelo comportamento
  (`expected undefined to be an instance of Error`; `promise resolved "{ …(2) }" instead of rejecting`). Antes, sem
  o arquivo, falhavam por `ENOENT` no `copyFile` (infraestrutura, não contei).
- **A editada sem categoria:** sem a `007`, `expected undefined to deeply equal ObjectContaining{…}`.
- **A tarefa sem categoria** (o teste "a categoria da tarefa nasce nula" da 005, invertido): escrito com a 007
  já aplicada; o vermelho veio da mutação "sem o `set not null`" (`expected undefined to deeply equal
  ObjectContaining{…}`).
- **`POST` sem categoria, ausente e nula** (o "cria sem categoria" da fase 22, invertido) e o HTTP novo:
  `expected RepositorioException: Erro ao criar tarefa { …(3) } to be an instance of EntradaInvalidaException` e
  `expected 500 to be 422` (o banco já recusava; a API respondia 500).

E2E (`categoria-tarefa.spec.ts`, antes de qualquer código do app): os 9 falharam porque o `combobox`
"Categoria" não existia (`element(s) not found`, ou o `click` esgotando os 30 s). O "sair sem salvar pergunta",
acrescentado depois do verde, teve o vermelho pela mutação "`formularioMudou` sem a categoria". A troca do
`page.route` por uma categoria de verdade no `categorias.spec.ts` passou de primeira: a recusa já vinha da API
(fase 22), e o serviço que mostra a mensagem já tinha a mutação da fase 26.

**Mutações**, uma de cada vez, cada uma desfeita pela cópia (script temporário, apagado):

| Mutação | Falhou |
|---|---|
| 007 sem a guarda (`total < 0`) | os dois da guarda |
| 007 sem o `set not null` | "sem tarefas, torna a categoria obrigatória…" e "recusa a tarefa sem categoria" |
| 007 sem apagar o diário | "sem tarefas…" (`expected 1 to be +0`) |
| o filtro sem tirar os acentos | a lista (o "sau") |
| `dadosDaTarefa` sem exigir a categoria | o Salvar desabilitado (popover) |
| `dadosDoFormulario` sem exigir a categoria | o Salvar desabilitado (página) |
| `mudancasEntre` sem a categoria | a avulsa (o `PATCH` nunca sai) |
| `mudancasEntre` sempre com a categoria | a arquivada (`PATCH` com `categoriaId`) |
| `textoDaCategoria` sem "(arquivada)" | a arquivada |
| `digitadoDoEstado` sem a categoria | "Mais opções" (a página com "Escolha a categoria") |
| `formularioDaTarefa` com a categoria da série | "Esta tarefa" (a de 14/10 reaberta com "Saúde") |
| `formularioMudou` sem a categoria | a avulsa (o diálogo de descartar não abriu) |
| a lista com as arquivadas | as arquivadas fora da lista (+4 opções) |

## Decisões que o contrato não determinava

1. **A caixa de combinação é o padrão Combobox do shadcn para Radix: um botão que abre um `Popover` com o
   `Command` (cmdk).** O Esc fechar só a lista vem de graça da pilha de camadas do Radix; o Enter que escolhe não
   salva porque o cmdk faz `preventDefault` e a lista está num portal, fora do `<form>`. O `combobox` novo do
   shadcn traz o `@base-ui/react` (dependência grande) e o Esc dele não conversa com a camada do Radix, que ouve o
   Esc em captura no `document`: fecharia o popover junto. Nenhuma linha de teclado própria.
2. **Digitar filtra dentro da lista aberta** (o filtro em cima, como no Combobox do shadcn), e não no próprio
   gatilho: o clique no campo abre a lista com o foco no filtro.
3. **O filtro é nosso** (`shouldFilter={false}`), a função pura `filtrarCategorias` em
   `entities/categoria/model` (a regra é sobre o caminho das categorias). Os espaços das pontas não contam.
4. **O campo tem rótulo visível "Categoria" e o ícone `Tag`**, no molde do Peso; o nome acessível vem do
   `Label`. A opção escolhida vem marcada (o `CheckIcon` do `CommandItem` vendorizado, por `data-checked`).
5. **Os vendorizados foram escritos à mão a partir do `--view` da CLI.** O `shadcn add command` queria
   sobrescrever `button`, `input`, `textarea` e `dialog`, e escrevia `import { cn } from "cn"` (a CLI leu o alias
   `utils` como pacote). Só o import do `cn` mudou (para `@/shared/lib/tailwind`), e saiu o `"use client"` do
   `input-group`, como nos outros vendorizados.
6. **A mensagem de ausente é `categoriaId e obrigatorio`**, em ASCII como os 422 das tarefas (o molde é
   `horaFim e obrigatorio quando ha hora`). Nula no `POST` dá a mesma do `PATCH`.
7. **A mensagem da guarda** diz quantas tarefas, por que (a v2 começa vazia, com as categorias prontas), o que
   fazer (apagar as tarefas, com o SQL, e migrar de novo) e que nada mudou. Com acento: o `raise` é texto do
   usuário, como as mensagens de 409.
8. **Sair com só a categoria mudada pergunta se descarta**, como o término (`formularioMudou`). O design §5.7 diz.
9. **`digitadoDoEstado` aceita o `digitado` sem categoria** (vira `null`), em vez de descartar o resto: um estado
   velho do histórico ainda abre a página com o título.
10. **`_CampoDescricao.tsx`** (privado, em `features/criar-tarefa/ui`, dentro do que a fase possui) saiu do `_FormularioCriacao` para ele caber nas 80
    linhas do lint com o campo novo. A descrição da página continua duplicada (pendência da fase 13).

## Arquivos fora do "Você possui" (mudança mínima)

- `app/src/features/mover-tarefa/model/movimento.ts`: uma linha (`atual.categoriaId` na cópia otimista), porque
  o construtor da `Ocorrencia` ganhou o campo.
- `app/src/routes/tarefa/_estadoDaNavegacao.ts`: o `digitadoDoEstado` lê a `categoriaId` (sem isso, o "Mais
  opções" a perdia). Como a fase 25 fez com o `horaFim`.
- `app/src/shared/shadcn/command.tsx` e `input-group.tsx` (novos, vendorizados), `app/package.json` e
  `app/pnpm-lock.yaml` (o `cmdk`).
- READMEs de `entities/tarefa`, `entities/categoria`, `criar-tarefa` e `editar-tarefa`.
- No rebase sobre a 28: o `docs/design.md` §6 (só a frase da cor neutra, que dizia que a tarefa sem categoria
  ficava neutra) e o tipo da chave do `Map` em `api/src/modulos/analise/Fatias.ts` (a pedido do subcoordenador,
  como parte da emenda da 29). O resto da parte da 28 (`entities/categoria/ui`, `suporte/cor.ts`,
  `suporte/PaginaCategorias.ts`) está no que a fase possui.

**Contrato incompleto na seção "Leia":** li também o que a fase altera e o que os specs usam: os specs de migração
(`MigracaoCategoria`, `MigracaoHoraFim`, o começo do `MigracaoOcorrencia`), as partes do `GestorTarefa.spec` e do
`TarefaControlador.spec` que mudei, `migrar.cjs`, `recriar-banco-teste.cjs` e `popular-dados-teste.cjs`, as
migrações 001 a 006, a massa `010`, `006` e `007`, o `ValidadorTarefa`, partes do `GestorTarefa` e do
`RepositorioTarefaEmBDR`, os tipos da tarefa (API e app), a entidade de categorias e os formulários das duas
features, o `_estadoDaNavegacao.ts`, a `comMovimento`, o `eslint.config.js`, os vendorizados `popover`, `label`,
`button` e `dialog`, e, no E2E, os page objects que usei (`PopoverCriacao`, `PaginaEdicao`, `PaginaCategorias`,
`DialogoEscopo`, `PopoverDetalhes`, `GradeHorarios`, `rede`, `sessao`, `relogio`, `massa`) e os trechos dos specs
que passaram a escolher a categoria.

## A emenda da fase 29 e o rebase

O subcoordenador rebaseou o trabalho sobre a `main` em `e75f25f` (fase 29, a Análise na API), sem conflito. A
emenda do contrato (tarefa 2) pediu tirar o que a Análise fazia com a ocorrência sem categoria:

- `api/src/modulos/analise/Analise.ts`: o `Map` da `SomaDaAnalise` e o `daCategoria` passaram de
  `number | null` a `number`; o comentário "o total soma tudo, também a ocorrência sem categoria (até a fase 27)"
  virou "toda ocorrência tem categoria: o total é a soma delas, o do painel". O total continua a soma de todas.
- `api/spec/modulos/analise/Analise.spec.ts`: **tirei o teste "as categorias somam o painel, e a ocorrencia sem
  categoria entra so no total"**, como o contrato manda: o comportamento deixou de existir (a ocorrência sem
  categoria não existe mais). A igualdade com o painel continua coberta pelo `AnaliseControlador.spec.ts` ("as
  categorias somam o painel do mesmo período nos N cenários") e pelo `GestorAnalise.spec.ts` ("soma o mesmo que o
  painel…"). Saiu junto o import do `calcular`, que só ele usava.
- `docs/design.md` §4.4: saiu a ressalva "(Enquanto a categoria da tarefa for opcional, até a fase 27…)".
- OpenAPI: a 29 já o tinha levado a 0.9.0 (o git juntou as duas mudanças na mesma linha); a desta fase passou a
  **0.10.0**.

**Specs da 29 que a obrigatoriedade quebrou:** só o tipo do auxiliar `o(data, categoriaId, …)` de
`api/spec/modulos/analise/arvoreDeExemplo.ts` (`categoriaId: number | null` → `number`; o `tsc` do
`spec/tsconfig.json` apontava o erro, e o único uso de `null` era o teste tirado). O `massaGerada.ts`, o
`GestorAnalise.spec.ts`, o `AnaliseControlador.spec.ts` e o `referenciaDaAnalise.ts` já punham categoria em toda
tarefa e editada: os 4 arquivos da Análise passaram sem mudança no setup (37 testes).

No rebase sobre a 28, a pedido do subcoordenador, como parte da mesma emenda: o `Map` da `SomaDasFatias`
(`api/src/modulos/analise/Fatias.ts`) passou de `Map<number | null, Concluido>` a `Map<number, Concluido>`. Era só
o tipo da chave: o arquivo não tinha ramo para a categoria nula (os outros `null` dele são a categoria pedida no
detalhe e a fatia fora do período).

Surpresa do rebase: o `tsc -p api/spec/tsconfig.json` aponta um erro antigo, que não é desta fase, em
`api/spec/modulos/alteracao/GestorAlteracao.spec.ts:421` (`TS2352`, a conversão de `DataCivil[]` para uma tupla
de `string`). O Vitest e o `check:static` não olham os tipos dos specs, por isso ele não aparece na verificação.

## Pendências recebidas

- *Regra da massa do usuário 1:* a massa não mudou; os cenários novos põem tarefa em Sono e FAR dentro do próprio
  teste, e cada cenário restaura a massa antes e o arquivo, no fim.
- *Página de edição duplica a criação:* o campo nasceu uma vez só, em `entities/tarefa/ui`.
- *Frase do 409 da arquivada duplicada:* não há terceira cópia. A lista não oferece arquivada, então esse 409 só
  viria de uma corrida; se vier, o formulário mostra o "Não foi possível salvar a tarefa." de sempre.
- *Categoria conferida fora da transação:* a leitura ficou onde estava; só os tipos mudaram.

## O que ficou pendente

- `api/docs/openapi.html` não foi regenerado, como nas fases anteriores; o YAML foi conferido com o `js-yaml`.
- Nada no banco de desenvolvimento (a 007 vai pelo coordenador, com a mensagem acima se houver tarefas).

## Números medidos

O contrato não pediu medição.

- API: 741 → **748** testes antes do rebase (+5 do `MigracaoCategoriaObrigatoria.spec.ts`, +1 HTTP do `POST`
  sem categoria, +1 porque o "cria sem categoria" virou um `it.each` de dois), 28 arquivos. Sobre a `main` com a
  29 e a 28: **785** testes em 32 arquivos (com os da 29, e −1, o teste da Análise que a emenda tirou).
- E2E: 223 → **232** antes do rebase (com o setup; +9 do `categoria-tarefa.spec.ts`); sobre a `main` com a 28,
  **246** (com o setup; a 28 trouxe os dela). O `categoria-tarefa.spec.ts` sozinho: ~1,2 min.

## Verificação

**A verificação final, sobre a `main` da 30 (`d950875`)**, rodada pelo subcoordenador depois do último rebase.
Nesse rebase só o `decisoes.md` conflitou, e nenhum código mudou além da junção. Os comandos rodaram um de cada
vez:

- `pnpm -C api check:static`: código 0; Semgrep com 0 achados em 83 arquivos.
- `pnpm -C api test`: código 0; 32 arquivos, **785 testes**.
- `pnpm -C app typecheck` e `typecheck:e2e`: código 0.
- `pnpm -C app lint`: código 0.
- `pnpm -C app test:e2e`: código 0; **256 passaram** (com o setup e os cenários da 30) em 10,2 min, numa rodada só.

**Antes, sobre `67214ba` (a 28)**, com a emenda da 29 e a parte da 28, depois da última mudança no
código (depois dela, só este handoff mudou), um comando de cada vez, com tudo no índice (`git add -A`):

- O banco de testes da vaga já tinha a 007 (o seed de cada spec aplica e carrega a massa sem erro).
- `pnpm -C api check:static`: código 0; type-coverage 100 % (11322 / 11322); dependency-cruiser sem violação
  (96 módulos); Semgrep com 0 achados em 83 arquivos e o `semgrep:test` com 8 de 8, sem erro intermitente.
- `pnpm -C api test`: código 0; 32 arquivos, **785 testes**, todos verdes (96 s).
- `pnpm -C app typecheck`: código 0 (e `typecheck:e2e` também).
- `pnpm -C app lint`: código 0, 0 erros e 0 avisos.
- `pnpm -C app test:e2e`: código 0; **246 passaram** (245 cenários e o setup) em 20,1 min, numa rodada só, sem
  falha intermitente.

**Sobre a `main` da 29 (`e75f25f`), com a emenda, antes da 28** (sem o E2E: o subcoordenador pediu para parar
antes dele): `pnpm -C api check:static` (código 0; type-coverage 100 %, 11322 / 11322; dependency-cruiser sem
violação; Semgrep com 0 achados em 83 arquivos, `semgrep:test` 8 de 8, sem erro), `pnpm -C api test` (código 0;
32 arquivos, **785 testes**), `pnpm -C app typecheck` (e `typecheck:e2e`) e `pnpm -C app lint` (código 0, 0
avisos).

**Antes do rebase** (sobre `45d1b59`), os cinco comandos rodaram nesta vaga, um de cada vez, depois da última
mudança no código de então. Os arquivos novos estavam no índice (`git add`, sem commit).

- `pnpm -C api db:recriar:teste` e o seed: o banco volta vazio, o seed aplica da 001 à
  **007-categoria-obrigatoria.sql** e carrega a massa (38 tarefas; `tarefa.categoria_id` com `is_nullable = NO`).
- `pnpm -C api check:static`: código 0; type-coverage 100 % (10092 / 10092); dependency-cruiser sem violação;
  Semgrep com 0 achados em 78 arquivos e o `semgrep:test` com 8 de 8. As duas primeiras rodadas imprimiram o
  `PermissionError` intermitente do Semgrep ("config files produced errors", código 0); a terceira saiu limpa.
- `pnpm -C api test`: código 0; 28 arquivos, **748 testes**, todos verdes (78 s).
- `pnpm -C app typecheck`: código 0 (e `typecheck:e2e` também).
- `pnpm -C app lint`: código 0, 0 erros e 0 avisos.
- `pnpm -C app test:e2e`: **231 passaram e 1 falhou em 21,3 min** (232 com o setup). A falha foi a página em
  branco depois do `page.goto("/tarefas/nova")` (`repeticao.spec.ts:264`, o print é uma página toda branca; a
  falha conhecida de carga com as outras vagas). O arquivo, rodado de novo sozinho: **15 passaram** (14 cenários e
  o setup) em 3,2 min. Antes, uma rodada completa sobre o mesmo código, menos o "sair sem salvar pergunta" do
  cenário da avulsa, passou inteira: 232 em 18,1 min.

## Surpresas

- **A guarda para o seed de qualquer banco de teste que já tem a massa** (ver o contrato da 007). Nesta vaga,
  além disso, o banco tinha uma ocorrência editada sem categoria deixada por um spec anterior: mesmo sem a guarda,
  o check novo da 007 teria parado o seed. Recriei o banco da vaga (vazio) antes da etapa vermelha e de novo a
  cada versão da 007 (o hash muda).
- **A CLI do shadcn escreve `import { cn } from "cn"`** neste projeto (o alias `utils` aponta para
  `@/shared/lib/tailwind`) e lista `cn` como dependência a instalar; e o `add command` queria sobrescrever quatro
  vendorizados. Não rodei o `add`; ver a decisão 5.
- **O texto do `radio` do diálogo de escopo é vazio** (o nome vem do `Label`): o cenário dos escopos confere a
  contagem e a opção "Esta tarefa" pelo nome, como os outros specs.
- **O E2E levou 18 min**, contra os 12 da fase 25, com as outras vagas rodando.
- O `check:static` saiu duas vezes com o `PermissionError` do Semgrep em `~/.semgrep/settings.yml` ("config
  files produced errors", código 0); a terceira rodada saiu limpa.
