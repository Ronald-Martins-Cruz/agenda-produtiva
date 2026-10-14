# Handoff 20 — Categorias na API

Estado: **completa**. `pnpm -C api check:static` passa; `pnpm -C api test` passa (26 arquivos, 652 testes; 83
novos em `spec/modulos/categoria/`). `pnpm -C app typecheck` e `lint` passam sem mudar o app. O `test:e2e`
passou em todos os testes, mas não numa rodada só (ver Surpresas): com as três vagas rodando juntas, duas rodadas
completas deram 176 de 178, com 2 testes diferentes em cada uma reprovando por tempo (`page.goto` estourando os
30 s, ou página em branco), e os arquivos desses testes, rodados de novo, passaram inteiros.
`pnpm -C api db:recriar:teste` + `db:seed` aplicam a `005` num banco vazio e carregam a massa. A `005` não foi
aplicada no banco de desenvolvimento (fica para o coordenador).

## O que ficou pronto

A migração `005-categoria.sql` (tabela `categoria`, `categoria_id` nula em `tarefa` e `ocorrencia`, a função da
lista inicial e a chamada dela para quem já existe), o módulo `api/src/modulos/categoria/` com as quatro rotas e as
regras de árvore, arquivamento, mover e excluir, a lista inicial no `POST /usuarios` e no `pnpm usuario:criar`, a
massa `007-categorias.sql`, as constantes, o OpenAPI e o design (§8.3, §8.4, §9).

## Contratos para a próxima fase

**Rotas** (todas com o autenticador; sem sessão: 401 `SessaoInvalidaException`). Erros sempre
`{ codigo, errors: string[] }`. Sem desfazer e sem diário `alteracao` (decisão 22).

| Rota | Sucesso | Erros |
|---|---|---|
| `GET /categorias` | 200, **array** de `Categoria` (só as categorias; as subcategorias dentro) | — |
| `POST /categorias` `{ nome, cor }` ou `{ nome, paiId }` | **201**, a `Categoria` criada | 404, 409, 422 |
| `PATCH /categorias/:id` `{ nome?, cor?, paiId?, arquivada? }` | 200, a `Categoria` editada (a categoria vem com as subcategorias) | 404, 409, 422 |
| `DELETE /categorias/:id` | **204** sem corpo | 404, 409, 422 |

`Categoria` (`CategoriaDto`): `{ id, nome, cor: CorCategoria | null, paiId: number | null, arquivada: boolean,
subcategorias: Categoria[] }`. Na subcategoria, `cor` é `null` e `subcategorias` é `[]`. O `GET` traz ativas e
arquivadas juntas (a tela separa por `arquivada`). Ordem: `Intl.Collator("pt-BR")` sobre o nome, desempate pelo id,
nos dois níveis (`ordenarPorNome` em `Categoria.ts`); não depende da colação do banco (a do banco de teste é
`English_United States.1252`).

No `POST`, `cor: null` e `paiId: null` valem como ausentes (é a forma em que o `GET` mostra). No `PATCH`, o campo
ausente não muda e o corpo vazio não muda nada (nem o `atualizado_em`).

**Erros 422** (`EntradaInvalidaException`, `campo: texto`, ASCII como nas tarefas):
`nome: nome deve ser um texto` · `nome: nome nao pode ser vazio` · `nome: nome deve ter no maximo 40 caracteres` ·
`cor: cor deve ser uma das cores da paleta` · `cor: a categoria precisa de uma cor` (POST sem cor nem paiId) ·
`cor: a subcategoria nao tem cor` (POST com os dois, ou PATCH de cor numa subcategoria) ·
`paiId: a categoria nao vira subcategoria` (PATCH de paiId numa categoria) ·
`paiId: paiId deve ser o id de uma categoria` (PATCH com `paiId: null`, na categoria ou na subcategoria) ·
`paiId: paiId deve ser um numero` /
`... um numero inteiro` / `... maior que zero` · `arquivada: arquivada deve ser verdadeiro ou falso` ·
`id: id deve ser um numero` / `... maior que zero` · `Dados da categoria devem formar um objeto`.

**Erros 404** (`NaoEncontradoException`): `Categoria nao encontrada`, para o `:id` e para o `paiId` que não existe
ou é de outro usuário.

**Erros 409** (`RegraNegocioException`), em pt-BR com acento, para a tela mostrar como vieram:

| Caso | Mensagem |
|---|---|
| nome repetido entre categorias | `Já existe uma categoria chamada "Saúde".` |
| nome repetido entre subcategorias (criar, renomear ou mover) | `"Saúde" já tem uma subcategoria chamada "Sono".` |
| pai arquivado (criar subcategoria, mover para ele, desarquivar subcategoria dele) | `A categoria "Saúde" está arquivada.` |
| pai que é subcategoria (criar ou mover) | `"Sono" é uma subcategoria e não pode ter subcategorias.` |
| excluir, só a própria tem tarefa | `"Sono" tem tarefas e não pode ser excluída.` |
| excluir, alguma subcategoria tem tarefa | `"Saúde" não pode ser excluída: há tarefas em "Saúde", "Alimentação" e "Sono".` |

Na mensagem de nome repetido sai o nome **gravado** da irmã (pedir "SONO" responde `... chamada "Sono".`). Na de
excluir, a lista começa pela própria (se ela tem tarefa) e segue as subcategorias em ordem de pt-BR.

**Ordem das checagens:** id da rota (422) → corpo (422) → existência (404) → nível (422: cor na subcategoria,
paiId na categoria) → pai (404, 409) → nome (409) → desarquivar sob pai arquivado (409).

**Função da lista inicial:** `criar_categorias_iniciais(usuario_alvo bigint) returns void`, na `005`. Insere uma
linha por vez, nesta ordem: Saúde (verde), Sono, Tratamento da dor, Atividade física, Alimentação, FAR (rosa),
Aparência, Habilidades sociais, Carreira (azul), Faculdade, Concursos, Trabalho. Chamada pela `005` para cada
usuário existente (em ordem de id), por `RepositorioUsuarioEmBDR.cadastrar` (`POST /usuarios`) e por
`scripts/criar-usuario.cjs`, os dois na transação do insert, e pela massa.

**Para a fase 22 (validar a categoria de uma tarefa):**
`RepositorioCategoria.buscarPorId(usuarioId, id): Promise<Categoria | null>` diz se existe e é do usuário (`null`
nos dois casos contrários); `categoria.arquivada` diz se está arquivada (a subcategoria de uma categoria arquivada
também está, porque arquivar leva as ativas junto e não se desarquiva uma subcategoria sob pai arquivado). Também há
`ehSubcategoria`, `paiId` e `cor`. O `Instanciador` expõe `getRepositorioCategoria()` (público, como os outros
repositórios) para injetar no `GestorTarefa`. O repositório aceita um `PoolClient` no construtor
(`new RepositorioCategoriaEmBDR(pool, cliente)`), se a fase 22 quiser ler dentro da transação da tarefa.
Desfazer que reinsere uma tarefa cuja categoria foi excluída esbarra na chave: `23503` (`foreign_key_violation`),
`constraint = "tarefa_categoria_fk"` (ou `ocorrencia_categoria_fk`).

**Instanciador:** `getGestorCategoria()`, `getRepositorioCategoria()`, `getValidadorCategoria()`.

## A massa (`api/sql/teste/007-categorias.sql`)

A lista inicial para os usuários 1 a 4, um por vez, 12 ids seguidos cada:

| Usuário | Saúde | Sono | Trat. da dor | Ativ. física | Alimentação | FAR | Aparência | Hab. sociais | Carreira | Faculdade | Concursos | Trabalho |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| 2 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 |
| 3 | 25 | … | | | | 30 | | | 33 | | | 36 |
| 4 | 37 | 38 | 39 | 40 | 41 | 42 | 43 | 44 | 45 | 46 | 47 | 48 |

A primeira categoria criada pela API recebe o id 49. Nas fases seguintes, ache pela dupla usuário + nome:
`(select id from categoria where usuario_id = 1 and nome = 'Sono')` no SQL. O nome tem acento ("Saúde",
"Atividade física", "Alimentação", "Aparência"); o arquivo da massa precisa ser UTF-8 (o seed e o migrador leem
como UTF-8). O `001-limpar-tabelas.sql` agora trunca `categoria` (o `restart identity` reinicia a sequência). A
massa de tarefas (`010`, `020`, `030`) segue sem categoria: `categoria_id` nulo em todas.

## Restrições: banco × API

**O banco garante** (`005`): `categoria_cor_so_na_categoria` (cor não nula se e só se `pai_id` nulo);
`categoria_cor_da_paleta` (a lista repete `PALETA_CATEGORIAS`); `categoria_nome_nao_vazio` (`length(trim(nome)) >
0`); os índices únicos `categoria_nome_unico_entre_categorias` (`usuario_id, lower(nome)` onde `pai_id` nulo) e
`categoria_nome_unico_entre_subcategorias` (`pai_id, lower(nome)` onde não nulo), que contam as arquivadas;
`categoria_pai_do_mesmo_usuario` (chave composta `(usuario_id, pai_id) → (usuario_id, id)`, `on delete cascade`:
o pai é do mesmo usuário, e apagar a categoria apaga as subcategorias); `usuario_id` com `on delete cascade` (apagar
o usuário apaga as categorias; as tarefas continuam segurando o usuário); `tarefa_categoria_fk` e
`ocorrencia_categoria_fk`, `on delete restrict` (apagar uma categoria em uso dá `23001`); e
`ocorrencia_categoria_so_editada` (`editada or categoria_id is null`). Índices: `tarefa_categoria` e
`ocorrencia_categoria` (parcial, não nula).

**Só a API garante:** dois níveis (a subcategoria não tem filhas; mover só para uma categoria); pai ativo ao criar
ou mover; o trim e o máximo de 40 do nome; a mensagem do nome repetido (a checagem prévia em
`buscarIrmaPorNome`; numa corrida, o índice único decide e sai 500); a cascata do arquivamento com o mesmo instante
e o desarquivamento do que saiu junto; a recusa de desarquivar sob pai arquivado; e dizer qual tem tarefa ao
excluir (a chave só recusaria, sem nome).

## TDD (etapa vermelha)

- **Migração (`MigracaoCategoria.spec.ts`):** com uma `005` esqueleto (tabela e colunas sem checks, chaves nem
  índices únicos, e a função vazia), 13 de 16 testes falharam por asserção: `expected undefined to deeply equal
  ObjectContaining{code, constraint}` nos checks, índices e chaves; `expected [ { id: '15' } ] to have a length of
  +0` na cascata; `expected [] to deeply equal [ 1, 2, …, 12 ]` na massa e na função. Os 3 que passaram são de
  aceitação (mesmo nome em pais e usuários diferentes; a coluna nasce nula).
- **Correção do meu teste antes do primeiro verde:** eu esperava `23503` ao apagar uma categoria em uso, mas a
  chave `on delete restrict` responde `23001` (`restrict_violation`). Mantive o `restrict` e corrigi a expectativa.
- **Gestor (`GestorCategoria.spec.ts`):** com os quatro métodos rejeitando `nao implementado`, 55 de 55 falharam
  (`expected Error: nao implementado to be an instance of RegraNegocioException` etc.).
- **HTTP (`CategoriaControlador.spec.ts`):** sem as rotas registradas, 11 de 11 falharam (o Express respondeu a
  página 404 em HTML). Com as rotas, sobrou 1: o usuário criado pelo `POST /usuarios` tinha `[]` como categorias.
  A chamada da função no `RepositorioUsuarioEmBDR.cadastrar` o deixou verde.
- **`criar-usuario.cjs`:** não há spec do script. Verifiquei à mão no banco de teste: o usuário criado veio com as
  12 categorias, e o e-mail repetido ainda dá `Ja existe um usuario com o email ...` (o `rollback` vem antes da
  tradução).
- **Mutações vistas falhar (cada uma desfeita):** trocar o `Intl.Collator` por `<` (1 teste: a ordem);
  tirar `arquivada_em is null` do arquivar (2); trocar o `=` do instante no desarquivar (1); tirar a ocorrência do
  `idsComTarefa` (1); trocar `lower(nome) = lower($3)` por `nome = $3` (6); tirar o filtro de dono do
  `buscarPorId` (4); tirar `irma.id !== proprioId` (1); tirar a recusa de desarquivar sob pai
  arquivado (1); tirar a recusa do pai arquivado (2) e do pai subcategoria (2); trocar a escolha entre as duas
  mensagens de excluir (1). O laço da `005` sobre os usuários existentes foi exercido à mão, numa transação
  desfeita no banco de teste: 12 categorias por usuário, em ordem de id.
- **Ajustes da revisão:** (1) a mensagem do `PATCH` com `paiId: null` passou a ser neutra,
  `paiId: paiId deve ser o id de uma categoria`, e vale para a categoria e para a subcategoria (antes era
  `a subcategoria nao vira categoria`, que não servia quando o alvo é categoria). Mudei a expectativa primeiro e vi
  os 2 casos falharem (`expected ... 'paiId: paiId deve ser o id de uma cat…' but got 'paiId: a subcategoria nao
  vira catego…'`); depois, o validador. (2) O teste "recusa excluir a categoria que tem tarefa nela e em
  subcategorias" dependia do renomear para "CARREIRA" de outro `describe`; agora monta a própria categoria
  ("Estudos", com Cursos, Idiomas e Leitura), passa sozinho com `-t` e falha com a mutação da escolha de mensagem.

## Decisões

- **Formato das respostas:** `GET` devolve o array puro (como `/ocorrencias`); `POST` e `PATCH` devolvem a
  `Categoria` sem envelope (não há `alteracaoId` para acompanhar); `DELETE` responde 204 sem corpo, como o
  `DELETE /usuarios/:id`.
- **`paiId` inexistente ou de outro usuário é 404**, como o `:id` (o contrato diz "a categoria de outro usuário
  responde 404"); não 409 nem 422.
- **Mensagens de 409 com acento e as de 422/404 sem**, seguindo a convenção ASCII das tarefas para o que a tela
  não mostra como veio.
- **Excluir lista todas as que têm tarefa**, e não só a primeira (decisão 21: "diz qual").
- **`PATCH` sem mudança efetiva não grava** (nem `atualizado_em`). Arquivar o que já está arquivado não troca o
  instante (o instante é o que liga as subcategorias no desarquivar).
- **`usuario_id` da categoria com `on delete cascade`:** sem isso, todo usuário nasce com 12 linhas que o
  seguram, e `DELETE /usuarios/:id` passaria a responder 409 sempre (o spec do `GestorUsuario` exclui um usuário
  recém-cadastrado).
- **Chave do pai composta com o usuário** (`categoria_pai_do_mesmo_usuario`): impede no banco uma subcategoria sob
  a categoria de outro usuário, ao custo do `unique (usuario_id, id)`, que serve também de índice por usuário.
- **`tarefa.categoria_id` com chave simples**, não composta com o usuário: a `ocorrencia` não tem `usuario_id`, e
  a fase 22 valida o dono pela API.
- **Testes do schema num spec próprio** (`MigracaoCategoria.spec.ts`), como o `MigracaoOcorrencia.spec.ts` da 003.
- **OpenAPI:** versão 0.6.0 (a da fase 21) → 0.7.0 e a descrição do `info` cita as categorias; o `POST /usuarios` diz que o
  usuário nasce com a lista inicial.

## Arquivos fora da lista do contrato

- `api/spec/modulos/categoria/MigracaoCategoria.spec.ts` e `CategoriaControlador.spec.ts` estão dentro de
  `api/spec/modulos/categoria/**`, então dentro da lista; menciono só porque o contrato fala em "testes de
  exemplo" sem citar spec HTTP nem de schema.
- Nenhum arquivo fora da lista foi tocado. O teste do `POST /usuarios` ficou no `CategoriaControlador.spec.ts`,
  para não mexer no `spec/modulos/usuario/`.

## Pendente

- Aplicar a `005` no banco de desenvolvimento (`pnpm -C api db:migrar`, coordenador). Ela dá a lista inicial ao
  usuário que já existe lá.
- **Limite conhecido, sem correção (um usuário, chamadas em sequência):** as checagens do `GestorCategoria`
  correm fora da transação da escrita. Numa corrida, mover a subcategoria X para A e arquivar A ao mesmo tempo
  podem deixar X ativa sob A arquivada; um nome repetido passa da checagem e esbarra no índice único (500); e uma
  tarefa criada entre a checagem de excluir e o `delete` esbarra na chave `restrict` (500). Se um dia importar,
  o caminho é ler com `for update` dentro da `emTransacao` e traduzir `23505`/`23001` para 409.

## Números

- Testes da API: 569 → 652 (+83: 16 de schema, 56 do gestor, 11 HTTP).

## Surpresas

- `on delete restrict` responde `23001`, não `23503` (que é o do `no action` e o do insert com chave inválida).
- A colação do banco de teste é `English_United States.1252`; a ordem de pt-BR ficou toda no código da API (`Intl.Collator`), e não no `order by`.
- O hook do ambiente barra comandos de shell acima de ~7500 bytes (já visto na fase 02): os trechos do OpenAPI
  foram gravados com Write numa pasta temporária dentro da vaga e inseridos por script; a pasta foi apagada.
- O E2E sob a carga das três vagas: rodada 1, `repeticao-gravada.spec.ts:169` e `:238` (página em branco);
  rodada 2, `area-principal.spec.ts:10` e `desfazer.spec.ts:198` (`page.goto` e o teste estourando 30 s). Nenhum
  deles toca categoria (o app não chama `/categorias`, e a tarefa não mudou na API). Rodados de novo: 11 de 11 em
  `repeticao-gravada` (na terceira tentativa; a segunda teve outro `page.goto` estourando) e 18 de 18 em
  `area-principal` + `desfazer`. Vale o coordenador rodar o E2E inteiro de novo na integração, com a máquina
  mais livre.
- Os arquivos da cópia de trabalho estão em CRLF (`core.autocrlf = true`); os novos saíram em LF, e o git avisa
  que converte. Os existentes que editei continuam em CRLF.
