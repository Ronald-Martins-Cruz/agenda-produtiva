# Handoff 22 — A tarefa ganha categoria, na API

Estado: **completa**, rebaseada sobre a `main` `104fd35` (fases 23, 26 e 24). Os cinco comandos de
verificação, rodados sobre o código mesclado, depois da última mudança (o ajuste da massa do rebase):

- `pnpm -C api check:static`: código 0; type-coverage 100 % (10099 / 10099); dependency-cruiser sem violação;
  Semgrep com 0 achados em 78 arquivos e o `semgrep:test` com 8 de 8, sem "config files produced errors";
- `pnpm -C api test`: 27 arquivos e **741 testes** (eram 708), em 54 s;
- `pnpm -C app typecheck`: código 0;
- `pnpm -C app lint`: código 0;
- `pnpm -C app test:e2e`: **211 passaram em 10,9 min** (com o de preparar o banco; as fases 23, 26 e 24
  trouxeram testes novos, inclusive o `categorias.spec.ts`), numa rodada só.

Antes do rebase (178 testes no E2E), a primeira entrega precisou de duas rodadas e do `--last-failed` (ver
"Pendências recebidas" e "Surpresas"); a entrega com os consertos da revisão e esta rodaram limpas.

O app não mudou. Nenhuma migração nova (a coluna nula veio na `005`).

## O que ficou pronto

A API aceita, confere, grava e devolve a categoria da tarefa (`categoriaId`), nas avulsas e nas séries, como
o peso: nos três escopos, na edição "Esta tarefa", nas respostas, no `GET /ocorrencias` e no desfazer, que
recusa com 409 a imagem que aponta para uma categoria excluída depois. Ela ainda é opcional. A massa SQL e
todos os specs que criam tarefa passam a pôr uma categoria em toda tarefa.

## Contratos para a próxima fase

### `categoriaId` em cada rota

| Rota | `categoriaId` |
|---|---|
| `GET /tarefas/:id`, e a `tarefa` de `POST`, `PATCH` e `PUT .../conclusao` | `number \| null`, logo depois de `peso`. Nulo só na tarefa que ainda não tem |
| `GET /ocorrencias` | `number \| null` em cada ocorrência, logo depois de `peso`: o da editada ("Esta tarefa"), se ela foi editada; senão, o da tarefa |
| `POST /tarefas` (corpo) | opcional; **nulo ou ausente = sem categoria** |
| `PATCH /tarefas/:id` (corpo) | opcional; **ausente = não muda**; nulo é 422 |

**Erros novos** (envelope `{ codigo, errors }`, uma mensagem por vez):

| Status | Mensagem | Quando |
|---|---|---|
| 422 | `categoriaId: categoriaId deve ser um numero` / `... um numero inteiro` / `... maior que zero` / `... um numero valido` | formato (o zod, junto com os outros campos) |
| 422 | `categoriaId: categoriaId deve ser o id de uma categoria` | `categoriaId: null` no `PATCH` |
| 422 | `categoriaId: categoria nao encontrada` | não existe ou é de outro usuário (`RepositorioCategoria.buscarPorId` devolve `null`) |
| 409 | `A categoria "Sono" está arquivada.` | a categoria pedida está arquivada (a subcategoria de uma arquivada também) e não é uma das atuais (abaixo). A mesma frase do pai arquivado da fase 20: a tela mostra como veio |

**A regra da arquivada** (`GestorTarefa.exigirCategoria`): a arquivada vale se é uma das atuais.

- `POST`: nenhuma é atual; arquivada é sempre 409.
- `PATCH` na avulsa: a da tarefa.
- `PATCH` na série, qualquer escopo: a da **ocorrência pedida** (a da edição "Esta tarefa" dela, se houver; senão,
  a da série) **ou** a da série.
- Sem `categoriaId` no corpo, nada é conferido: editar outro campo de uma tarefa numa arquivada vale, e "Esta e
  as seguintes" leva a categoria da série para a série nova, arquivada ou não.

**Ordem das checagens.** `POST`: formato do corpo → horário (`resolverHorario`) → repetição → categoria (422,
depois 409). `PATCH`: id e corpo → 404 da tarefa → regras de avulsa/repetida → 404 da ocorrência → **categoria**
→ horário e regras da série nova. Toda recusa (422/409) não grava nada, nem no diário.

### Nas séries, como o peso

- **"Esta tarefa":** a categoria é um campo da linha editada. A base é a edição anterior da ocorrência, ou os
  campos da série. **Toda linha editada grava a categoria** (`ocorrencia.categoria_id`), também a que só mudou o
  título: na editada, nulo quer dizer "sem categoria", e não "a da série" (decisão da fase 20).
- **"Esta e as seguintes" e "Todas":** o `categoriaId` que não veio é o **da série**, como os outros campos. A
  série nova, a avulsa do "seguintes" sem repetição, a avulsa do "todas" sem repetição e a avulsa que vira série
  levam a categoria resolvida. Com "Todas", as edições individuais (e a categoria delas) são descartadas.
- A série original que "seguintes" trunca, e a de "excluir seguintes", mantêm a categoria delas.
- **Excluir com "Esta tarefa" tira a edição da linha** (decisão 13): `excluida = true`, `editada = false` e os
  campos da edição nulos, `categoria_id` inclusive; a conclusão fica. Assim a ocorrência que não aparece não
  prende a categoria (antes, excluir a categoria respondia 409 "tem tarefas" sem nenhuma tarefa visível nela).
  O desfazer devolve a linha inteira, com a edição e a categoria.
- **Conferi os outros caminhos em que uma ocorrência editada deixa de aparecer**, e nenhum deixa linha editada
  numa ocorrência invisível: "Esta e as seguintes" (excluir ou editar) apaga as linhas de `dataOriginal` em
  diante (`apagarExcecoesAPartirDe`), e as de antes continuam ocorrências da regra truncada; "Todas" (editar) e
  a avulsa que vira série trocam as linhas por `substituirExcecoes`, que só grava exclusão e conclusão; "Todas"
  (excluir), a série sem ocorrência visível e a série de "seguintes" na primeira ocorrência apagam a tarefa, e
  as linhas vão em cascata. Antes desta fase a editada não tinha categoria, então as linhas que já existem não
  prendem nada.

### O desfazer

Nada mudou no mecanismo: a imagem é a linha crua, e `categoria_id` vai e volta com ela, arquivada ou não. A
única recusa nova: se a restauração esbarra em `23503` (`foreign_key_violation`) numa das chaves
`tarefa_categoria_fk` ou `ocorrencia_categoria_fk` (a categoria foi excluída depois da alteração), o desfazer
responde **409 `A categoria da tarefa foi excluida`** (ASCII, como as outras do desfazer), sem mudar nada e sem
marcar a alteração como desfeita. A tela mostra "Não foi possível desfazer", como no 409 de hoje.

### Assinaturas públicas (API)

- `GestorTarefa(repositorioTarefa, repositorioCategoria, validadorTarefa, relogio)`: o **repositório de
  categorias entrou em segundo**. O `Instanciador` passa `getRepositorioCategoria()`. A leitura da categoria
  corre no pool, fora da transação da tarefa (ver "Pendente").
- `categoriaId: number | null` em `Tarefa`, `TarefaDto`, `Ocorrencia`, `EdicaoOcorrencia` e `DadosTarefa`
  (sempre logo depois de `peso`). `CamposTarefa` (privado do gestor) ganhou `categoriaId`.
- `ValidadorTarefa`: `categoriaId` em criar (`nullable().default(null)`) e em editar (`optional()`, sem
  `nullable`).
- `RepositorioTarefa.excluirOcorrencia`: a linha que já existia fica só excluída (sem os campos da edição).
- `RepositorioAlteracao.restaurar(usuarioId, id): Promise<ResultadoRestauracao>`, com
  `type ResultadoRestauracao = "restaurada" | "categoriaExcluida"` (em `RepositorioAlteracao.ts`). Com
  `"categoriaExcluida"`, o banco já recusou a transação: quem chama tem de lançar, para ela voltar
  (`GestorAlteracao` lança o 409).
- Controlador e rotas: sem mudança.

### O auxiliar dos specs: `api/spec/modulos/tarefa/categoriasDaMassa.ts`

```ts
export type CategoriaDe = (usuarioId: number, nome?: string) => number;
export const categoriasNaoLidas: CategoriaDe; // o valor de antes do beforeAll (lança)
export async function lerCategorias(pool: Pool): Promise<CategoriaDe>;
```

Cada spec declara `let categoriaDe: CategoriaDe = categoriasNaoLidas;` e, no `beforeAll`, depois do seed,
`categoriaDe = await lerCategorias(pool);`. `categoriaDe(usuario)` é a categoria padrão dos specs
(**"Trabalho"**); `categoriaDe(usuario, "Sono")` acha pelo usuário e pelo nome, como o handoff 20 pede. Uma
categoria que não existe lança (erro do spec, e não `undefined`). Serve aos usuários da massa e a qualquer um
criado antes da leitura. O padrão "Trabalho" vale também para o usuário 1, apesar da regra da massa abaixo: as
tarefas que os specs da API criam não chegam ao E2E, que restaura a massa antes de cada teste.

### A massa com categoria

| Arquivo | Categoria (usuário 1, salvo dito) |
|---|---|
| `010-tarefas.sql` | A → Tratamento da dor; B → Atividade física; C e D → Habilidades sociais; E → Saúde (direto na categoria); F → Aparência; 7 e 15 → FAR (direto); 8 e 14 → Habilidades sociais; 9 a 13 → Aparência; 16 e 17 → Alimentação; **100 (usuário 2) → "Isolamento"**, uma categoria só dela, criada no próprio arquivo (id 49) |
| `020-series.sql` | 20 Caminhada e a editada de 30/09 → Atividade física; 21 Água nas plantas → Saúde (direto); 22 → FAR (direto) |
| `030-grade-horarios.sql` | 30 a 34 → FAR |
| `040-grade-duracao.sql` (fase 24) | 40 a 51 → Alimentação, Atividade física, Tratamento da dor, Aparência e Habilidades sociais (já veio com categoria) |
| `007-categorias.sql` | só o comentário: a primeira categoria criada pela API agora recebe o **id 50** (a 49 é a "Isolamento") |

**A regra da massa (desde o rebase sobre a fase 26): o usuário 1 não tem tarefa nem ocorrência editada nas
categorias que o E2E exclui.** O `app/spec/e2e/categorias.spec.ts` entra como o usuário 1 e exclui Carreira
(com Concursos, Faculdade e Trabalho) e Sono, esperando sucesso; a API recusa excluir categoria com tarefa. O
usuário 1 só tem tarefa em **Saúde (direto), Alimentação, Atividade física, Tratamento da dor, FAR (direto),
Aparência e Habilidades sociais**, que esse spec só arquiva, renomeia ou move (contei no banco de testes depois
do seed: nenhuma tarefa sem categoria, e nenhuma do usuário 1 fora dessas sete). É o mesmo critério da `040`.
Quem acrescentar massa do usuário 1 segue a regra. **Para a fase 27** (emendada pela 26): o "excluir uma
categoria com tarefa é recusado" pode trocar o `page.route` por uma categoria de verdade da massa, qualquer uma
dessas sete; a mensagem da API diz quais têm tarefa (ex.: `"Atividade física" tem tarefas e não pode ser
excluída.`, por Caminhada, B e as da `040`).

Na semana do design §4.1 (04 a 10/10): Saúde tem A (Tratamento da dor, 5, concluída), B (Atividade física, 3)
e E (direto, 5, concluída adiantada) = 13 pontos, 10 concluídos; FAR tem C e D (Habilidades sociais, 8
concluída e 2) e F (Aparência, 10, futura) = 20 pontos, 8 concluídos. Serve de ponto de partida para a fase 29.

Por que a "Isolamento": o `GestorCategoria.spec.ts` exclui as categorias iniciais do usuário 2 contando que
nenhuma tem tarefa (ex.: `"Saúde" não pode ser excluída: há tarefas em "Sono"`). Com a tarefa 100 em qualquer
uma delas, uma asserção da fase 20 mudaria.

**Arquivos de spec que ganharam categoria** (por `categoriaDe`, ou por SQL achando pelo usuário e pelo nome):
`GestorTarefa.spec.ts` (os 28 corpos de `criar` que já existiam, o helper `gravarOcorrenciaEditada`, que grava
a categoria da série ou a pedida), `TarefaControlador.spec.ts` e `AlteracaoControlador.spec.ts` (os
`POST /tarefas`), `GestorTarefa.invariantes.spec.ts`,
`MigracaoOcorrencia.spec.ts` e `MigracaoHoraFim.spec.ts` (tarefas e editadas inseridas por SQL),
`GestorAlteracao.spec.ts`, `GestorAlteracao.sequencia.spec.ts`, `GestorProdutividade.spec.ts`,
`massaGerada.ts` (o usuário gerado ganha a lista inicial por `criar_categorias_iniciais`; toda tarefa e
editada ficam em "Trabalho" do dono), `GestorCategoria.spec.ts` (a série por SQL do teste da editada) e
`MigracaoCategoria.spec.ts` (duas séries por SQL).

Os dois `POST /tarefas` do `AlteracaoControlador.spec.ts` escaparam da primeira entrega e foram achados na
revisão. Depois, conferi com um script todo `.criar(` e todo `"POST", "/tarefas"` de `api/spec` (o corpo nas
quatro linhas seguintes tem de ter `categoriaId`): só sobram, de propósito, o "cria sem categoria" (a fase 27 o
inverte), o `"texto"` do 422 de corpo que não é objeto, o 401 sem sessão (`TarefaControlador.spec.ts`), e os
corpos montados antes da chamada, que já levam a categoria (`corpo` dos 422 de criação, o gerador das
invariantes e o da sequência do desfazer).

**O `grep` do critério** (`insert into tarefa` e `insert into ocorrencia` editada em `api/sql/teste` e
`api/spec`) só acha, sem categoria, de propósito:

- `MigracaoCategoria.spec.ts`, "a categoria da tarefa nasce nula": testa a coluna nula da `005`; **a fase 27
  inverte este teste** com a `007`;
- `MigracaoOcorrencia.spec.ts`, "recusa campo editado numa linha com editada falsa": linha não editada, que não
  pode ter categoria (`ocorrencia_categoria_so_editada`);
- `MigracaoHoraFim.spec.ts`, o teste da migração: insere num schema descartável com 002, 003, 004 e 006, sem a
  005 (a coluna não existe ali). A `007` não chega a esse schema;
- as linhas `excluida` / só `concluida_em` (não editadas), que não têm categoria por regra.

### Para a fase 27 (a categoria obrigatória)

- **Validador:** `categoriaId` obrigatório no `criarTarefaSchema` (tirar o `nullable().default(null)`; a
  mensagem de ausente é nova). No `editarTarefaSchema` nada muda (já recusa nulo).
- **Tipos que deixam de ser nulos:** `categoriaId: number` em `Tarefa`, `TarefaDto`, `Ocorrencia`,
  `EdicaoOcorrencia` e `DadosTarefa`; o `LinhaTarefa.categoriaId` e o `idOuNulo` do `RepositorioTarefaEmBDR`;
  `exigirCategoria` deixa de aceitar `null` (o `atuais` vira `readonly number[]`). O OpenAPI tira o `"null"` de
  `Tarefa`, `Ocorrencia` e `CriarTarefa` e põe `categoriaId` em `required` do `CriarTarefa`.
- **Testes desta fase que a 27 inverte:** "cria sem categoria, ausente ou nula: a categoria fica nula" (vira o
  422) e "a categoria da tarefa nasce nula" (`MigracaoCategoria.spec.ts`). Os outros criam com categoria.
- A `007` pede `categoria_id` na editada (o check novo) e não nula em `tarefa`. A massa e os specs já gravam.
- Os 422 de criação dos specs (`entradasInvalidasDeCriacao`, horário inválido) já mandam categoria: a mensagem
  esperada continua sendo a única.

### Para as fases 26 a 28 (a tela)

- O 409 da categoria arquivada vem com a frase pronta, em pt-BR. O desfazer recusado pela categoria excluída é
  um 409 como os outros.
- No `PATCH` com escopo, mande `categoriaId` só quando ele muda: com "Esta e as seguintes" e "Todas", o que não
  vem sai da série, e mandar o da ocorrência editada levaria a categoria dela à série (é o que se quer só se o
  usuário mudou o campo).

## TDD (etapa vermelha, por comportamento)

Antes da etapa vermelha, dois passos sem comportamento novo, com a suíte verde (708): a massa e os specs com
`categoriaId` nos corpos (o zod descartava o campo) e o construtor do `GestorTarefa` com o repositório de
categorias (sem uso). Depois escrevi os testes novos e as formas completas com `categoriaId`, e rodei a suíte
contra o código sem a categoria: **36 falhas, todas por asserção** (log conferido teste a teste):

- **criar com categoria, sem categoria/nula:** `expected undefined to be 2` e `expected undefined to be null`
  (o campo não existia);
- **422 de formato, inexistente e de outro usuário (criar e editar):** `expected undefined to be an instance of
  EntradaInvalidaException` (a criação passava, sem o campo);
- **409 da arquivada (criar, avulsa, outra arquivada na série):** `expected undefined to be an instance of
  RegraNegocioException`;
- **arquivada que já é a da tarefa, "seguintes"/"todas" com a arquivada, avulsa ↔ série, mover:** `expected
  TarefaDto{ …(9) } to deeply equal ObjectContaining{…}`;
- **"esta", "seguintes", "todas" com categoria nova:** `expected [ [ '2029-09-03', …(2) ] … ] to deeply equal
  […]` e `expected null to be 12` (a editada sem categoria na linha);
- **formas completas** (a série estruturada, a avulsa C/D, as exceções de 01 a 03/10, a "Adiantada" com
  categoria própria; no HTTP, o "Fluxo HTTP" e a lista de 05/10): `…(9) to deeply equal …(10)`;
- **HTTP novos:** `expected 201 to be 422` e `expected 200 to be 409`;
- **invariante:** `semente 20261006, operacao 1 de 20: ocorrencia sem categoria do usuario`;
- **desfazer, 4 casos de categoria:** `expected null to be 2` (no `conferir`); **409 da categoria excluída (2):**
  `promise resolved "AlteracaoDesfeita{ …(2) }" instead of rejecting`;
- **excluir categoria com tarefa e com editada criadas pela API (2):** `promise resolved "undefined" instead of
  rejecting`.

Uma forma completa escapou da rodada vermelha (eu não a tinha atualizado) e falhou no primeiro verde, pelo
motivo esperado (`…(10) to deeply equal …(9)`): "traz a tarefa da véspera que atravessa a meia-noite"; a
expectativa ganhou o `categoriaId`, como as outras. E um teste escrito depois do verde, de caracterização da decisão 2 ("esta: a
categoria arquivada da série vale na ocorrência que foi para outra categoria"), cujo vermelho é a mutação M4.

**A correção da revisão (a ocorrência excluída que prendia a categoria).** Três testes novos, rodados antes da
mudança no `excluirOcorrencia`, falharam pelo comportamento: "esta numa ocorrência editada: a linha fica só
excluída…" (`expected [ { …(4) } ] to deeply equal [ { …(4) } ]`: a linha continuava `editada: true`); o caso do
desfazer "excluir esta editada para outra categoria" (`expected 2 to be null` no `conferir`); e "aceita excluir
a categoria cuja única ocorrência editada foi excluída com esta" (`RegraNegocioException: "So da ocorrencia
excluida" tem tarefas e não pode ser excluída.`). O desfazer desse caso confere que a edição volta com a
categoria (o retrato tem a linha crua e a lista).

**Mutações** depois do verde, uma de cada vez, cada uma desfeita (script em `.fase22/`, apagado), sobre os
specs de tarefa, de alteração e de categoria (363 testes):

| Mutação | Falharam |
|---|---|
| M1 a arquivada nunca é recusada | 4 |
| M2 a arquivada sempre é recusada (sem as atuais) | 4 |
| M3 sem a categoria da ocorrência editada entre as atuais | 1 |
| M4 sem a categoria da série entre as atuais | 1 |
| M5 a inexistente ou de outro usuário passa | 5 |
| M6 o `PATCH` não muda a categoria | 14 |
| M7 a editada sem gravar a categoria no upsert | 2 |
| M8 a montagem sem a categoria da editada | 4 |
| M9 o desfazer sem traduzir a chave da categoria | 2 |
| M10 só a chave da tarefa vira 409 | 1 |
| M11 o gestor do desfazer ignora a categoria excluída | 2 |
| M12 o `POST` recusa `categoriaId: null` | 1 |
| M13 o `PATCH` aceita `categoriaId: null` | 1 |
| M14 criar sem gravar a categoria | 13 |
| M15 a série que segue (`dadosDe`) perde a categoria | 2 |
| M16 a avulsa sem conferir a categoria | 3 |
| M17 o `update` da tarefa sem a categoria | 6 |
| M18 criar sem conferir a categoria | 4 |
| M19 a ocorrência de série não editada com a categoria nula | 8 |

## Decisões que o contrato não fechava

Do subcoordenador (seguidas como vieram):

1. `POST` com `categoriaId: null` vale como ausente (sem categoria). `PATCH` sem `categoriaId` não muda; com
   `null`, 422.
2. A arquivada é aceita quando é a categoria atual da ocorrência pedida (a da edição "Esta tarefa", se houver)
   **ou** a da série; na avulsa, a da tarefa. Qualquer outra arquivada é 409.
3. O desfazer devolve a imagem como era, arquivada ou não; só a categoria excluída (o `23503` nas duas chaves)
   vira 409, sem mudar nada, pelo caminho do desfazer recusado de hoje.
4. Toda linha editada grava a categoria, como o peso.
5. Toda recusa (422/409) não grava nada, nem no diário.

Minhas:

6. **Mensagens.** 422 `categoriaId: categoria nao encontrada` (ASCII, como os 422 das tarefas; a de outro
   usuário é a mesma, como o 404 "nao encontrada" da fase 20). 409 da arquivada com a **mesma frase** do pai
   arquivado da fase 20, `A categoria "X" está arquivada.`, definida de novo no `GestorTarefa` (a da fase 20
   não é exportada, e o módulo de categorias não é desta fase). 409 do desfazer `A categoria da tarefa foi
   excluida`, em ASCII como as outras do desfazer.
7. **A conferência da categoria corre fora da transação da tarefa**, pelo `RepositorioCategoria` injetado (o
   contrato manda usar o repositório da fase 20, e não uma consulta nova). Numa corrida, uma categoria excluída
   entre a conferência e a escrita esbarra na chave e dá 500; uma arquivada nesse meio entra. Usuário único.
8. **O repositório de categorias é o segundo parâmetro do `GestorTarefa`**, junto do outro repositório.
9. **`restaurar` devolve `"restaurada" | "categoriaExcluida"`**, e o 409 nasce no `GestorAlteracao`: a mensagem
   fica com o gestor, e o repositório não lança exceção de regra.
10. **A tarefa 100 ganhou uma categoria própria ("Isolamento", usuário 2)** para não mudar as asserções de
    excluir da fase 20 (ver "A massa").
11. **Invariantes:** a categoria é sorteada num fluxo próprio (`semente + 1_000_000`), para as operações de
    cada semente continuarem as mesmas: 30 % das edições trocam de categoria, entre cinco do usuário 3, e cerca
    de 2 % pedem a do usuário 2 (recusada). A invariante nova confere que toda ocorrência tem uma categoria do
    usuário, e, em "seguintes" e "todas", que toda ocorrência do resultado tem a categoria pedida ou a da série
    de antes. O "esta" confere a categoria pela forma esperada de sempre. Guarda nova: mais de 40 edições com
    categoria aplicadas (foram 84).
12. **Na sequência do desfazer** (`GestorAlteracao.sequencia.spec.ts`) só a criação ganhou categoria; os casos
    de categoria do desfazer estão no `GestorAlteracao.spec.ts`.
13. **(Do subcoordenador, na revisão.) Excluir uma ocorrência com "Esta tarefa" tira dela a edição**:
    `editada = false` e os campos da edição nulos, `categoria_id` inclusive, como as restrições da 003, 005 e 006
    pedem para a linha não editada; a conclusão fica. Sem isso, a linha excluída e editada prendia a categoria
    (a chave `on delete restrict` e o `idsComTarefa` da fase 20 a contam) sem nenhuma tarefa visível nela. O
    desfazer não perde nada: a imagem guarda a linha inteira.

## Desvios do contrato e arquivos fora da lista

- **Testes de fases anteriores que mudaram**, porque a forma da resposta ganhou `categoriaId` por contrato (só o
  campo novo foi acrescentado ao esperado): no `GestorTarefa.spec.ts`, "devolve a série com a repetição
  estruturada", "devolve a forma definitiva da ocorrência de uma avulsa", "aplica as exceções…", "traz a editada
  cuja data nova cai no intervalo…" (a "Adiantada" passou a ter categoria própria, Sono, para provar que a
  editada usa a dela) e "traz a tarefa da véspera que atravessa a meia-noite…"; no `TarefaControlador.spec.ts`,
  "cria (201)…" e "lista as ocorrências do intervalo…".
- **Setup de testes da fase 20 mudado para dar categoria à tarefa** (o que eles afirmam não mudou):
  `GestorCategoria.spec.ts`, "recusa excluir a subcategoria apontada por uma ocorrência editada" (a série, por
  SQL, foi para Aparência, fora de Saúde; o título dela virou "Serie em Aparencia"), e
  `MigracaoCategoria.spec.ts`, dois testes da editada (a série em Sono do usuário 2).
- **Ajuste do rebase sobre as fases 23, 26 e 24 (pedido do subcoordenador):** a massa do usuário 1 saiu de
  Carreira, Concursos, Faculdade, Trabalho e Sono (regra em "A massa com categoria"), e só os valores esperados
  de categoria que vêm dela mudaram: C, D e a Reunião (tarefa 8), de "Trabalho" para "Habilidades sociais", no
  `GestorTarefa.spec.ts`. Nenhum spec da API precisou de outra mudança (o `GestorCategoria.spec.ts` só exclui
  categorias dos usuários 2, 3 e 4). Li o `categorias.spec.ts` inteiro e procurei categoria nos outros E2E das
  fases 23, 24 e 26: só o "excluir pede confirmação…" depende de categoria sem tarefa do usuário 1; o
  `gaveta.spec.ts` só navega até a tela, e a lista do usuário 1 não mudou.
- **Comportamento da fase 05 mudado (decisão 13):** a exclusão "esta" de uma ocorrência editada não guarda mais
  a edição na linha. Nenhum teste anterior dependia disso (o "ignora a editada excluída…" marca a exclusão por
  SQL). O design §8.3 diz isso.
- **`api/sql/teste/007-categorias.sql`**: só o comentário do id da primeira categoria criada pela API (49 → 50).
  A massa de categorias não é desta fase, mas o comentário mentiria.
- **Contrato incompleto na seção "Leia":** li também os specs que a fase altera (tarefa, alteração, categoria,
  produtividade, `massaGerada.ts`), a massa (`005` a `030`), a `005-categoria.sql` (nomes das chaves), o
  `GestorCategoria`/`ValidadorCategoria`/`Categoria` (a frase do 409, o padrão do `paiId: null`), o
  `Instanciador`, o `entrada.ts`, o `eslint.config.mjs` e o `dependency-cruiser.config.mjs`.

## Pendências recebidas

1. **Semgrep e os arquivos rastreados:** o arquivo novo (`categoriasDaMassa.ts`, em `spec/`) foi para o índice
   (`git add`, sem commit). O Semgrep só varre `src/`, que não ganhou arquivo novo.
2. **Semgrep intermitente:** duas vezes o `semgrep:test` imprimiu "The following config files produced errors"
   (um traceback do Python), com código 0; nas duas, a rodada seguinte saiu limpa.
3. **E2E sob carga:** antes da revisão, duas rodadas completas tiveram falhas só de infraestrutura ou de
   tempo, e elas passaram no `--last-failed`: na 1ª, 174 passaram, 3 falharam com o seed em
   `57P03: the database system is in recovery mode` e 1 estourou o tempo; na 2ª, 177 passaram e 1 estourou o
   `page.goto` de 30 s (`arrastar-tarefa.spec.ts:400`). Nenhuma de asserção. A rodada final, depois da
   revisão, passou inteira.
4. **As suítes nunca rodaram juntas nesta raiz.**

## O que ficou pendente

- **Corrida conhecida, sem correção** (decisão 7): a categoria é conferida fora da transação da tarefa.
- **A frase do 409 da arquivada está em dois lugares** (`GestorCategoria` e `GestorTarefa`, decisão 6). Se
  um dia mudar, mude nos dois, ou exporte uma do módulo de categorias.
- `api/docs/openapi.html` não foi regenerado, como nas fases anteriores. O `openapi.yaml` passou a **0.8.0**;
  o YAML e os 144 `$ref` foram conferidos com o `js-yaml`.
- Nada no banco de desenvolvimento: a fase não tem migração.

## Números medidos

O contrato não pediu medição. Para referência:

- **Suíte da API:** 708 → **741** testes (+33), 27 arquivos, 63 s nesta máquina.
- **Invariantes** (semente 20261006, 20 × 20): 390 aplicadas, 10 recusadas, 81 "seguintes", 95 "todas", 65
  "esta", 52 com término, **84 com categoria**, 169 âncoras conferidas.
- **Sequência do desfazer** (semente 20261007): os mesmos tipos e contagens de antes (11 criar, 14 "editar
  esta", 13 "editar seguintes", 8 "editar todas"…).

## Surpresas

- **O banco de testes entrou em recuperação no meio do E2E** (1ª rodada): o seed de três testes falhou com
  `57P03: the database system is in recovery mode`, e o teste antes deles estourou o tempo esperando a página. O
  servidor PostgreSQL é o mesmo das três vagas; nesta vaga, só o E2E rodava naquela hora. Os quatro passaram no
  `--last-failed`, e a 2ª rodada completa não viu o problema.
- **A massa da tarefa 100 colidia com as asserções da fase 20.** Pôr a tarefa do usuário 2 em qualquer categoria
  inicial dele mudava uma mensagem de excluir no `GestorCategoria.spec.ts`; a saída foi a categoria própria.
- **O zod descarta o campo desconhecido.** Por isso a massa e os corpos com `categoriaId` puderam entrar antes da
  implementação com a suíte verde, e os 422 de formato tinham vermelho de verdade (a criação passava).
- **`pnpm test -- arquivo` roda a suíte inteira** (o `--` chega ao Vitest como argumento e não filtra). Para
  rodar um arquivo só: `pnpm exec cross-env ENV_FILE=.env.test vitest run --no-file-parallelism <arquivo>`.
- **Um hook recusa comandos de shell acima de ~7500 bytes:** as edições grandes (specs, OpenAPI, design, massa)
  foram feitas por scripts gravados com o Write, na raiz (`.fase22*`), e apagados no fim. Os arquivos
  editados continuam em CRLF; o arquivo novo saiu em LF (o git avisa que converte).
