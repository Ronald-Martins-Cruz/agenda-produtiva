# Handoff 02 — Tarefas avulsas na API

Estado: **completa**. `pnpm -C api check:static` passa; `pnpm -C api test` passa (12 arquivos, 192 testes; 72 novos
em `GestorTarefa.spec.ts` e `TarefaControlador.spec.ts`). Não rodei nada do app (fase só de API). Não rodei
`db:migrar` no banco de desenvolvimento: a 002 fica para o coordenador na integração.

## O que ficou pronto

Migração `002-tarefa.sql`, domínio `api/src/modulos/tarefa/` (entidade, validador zod, repositório em BDR,
gestor, controlador), módulo `relogio`, as 6 rotas protegidas, a massa de teste de outubro de 2026 (com o exemplo
do design §4.1) e o OpenAPI. Cada usuário só enxerga as suas tarefas (404 igual a "não existe").

## Contratos para a próxima fase

**Rotas** (todas com o autenticador; sem sessão: 401 `SessaoInvalidaException`). Erros sempre
`{ codigo, errors: string[] }`.

| Rota | Sucesso | Erros |
|---|---|---|
| `POST /tarefas` | **201** `{ tarefa, alteracaoId: null }` | 422 |
| `GET /tarefas/:id` | 200 `{ tarefa }` | 404, 422 (id) |
| `PATCH /tarefas/:id` | 200 `{ tarefa, alteracaoId: null }` | 404, 422 |
| `DELETE /tarefas/:id` | **204** sem corpo | 404, 422 (id) |
| `PUT /tarefas/:id/conclusao` `{ concluida: boolean }` | 200 `{ tarefa, alteracaoId: null }` | 404, 422 |
| `GET /ocorrencias?de&ate` | 200 **array** de ocorrência | 422 |

`tarefa` (`TarefaDto`): `{ id, titulo, descricao, data: "AAAA-MM-DD", hora: "HH:mm" | null, peso, concluida,
concluidaEm: ISO | null, repeticao: null }` (sem `usuarioId`). `repeticao` é `null` até a fase 04.

Ocorrência (`Ocorrencia`, forma definitiva): `{ tarefaId, dataOriginal: null, data, hora, titulo, descricao, peso,
concluida, repetida: false }`. Ordem: `data`, `hora` (nula primeiro), `titulo`, `tarefaId`.

**Erros de validação:** 422 `EntradaInvalidaException`, uma mensagem por campo no formato
`campo: texto` (ex.: `peso: peso deve ser no maximo 10`). Corpo que não é objeto: 422 sem prefixo.
As duas regras do intervalo de `GET /ocorrencias` (`ValidadorTarefa.ts`) também saem **sem prefixo**:
`de deve ser anterior ou igual a ate` e `o periodo deve ter no maximo 3660 dias`. *(Nota do subcoordenador.)*
**Limite do período:** `diasEntre(de, ate) ≤ PERIODO_MAXIMO_DIAS` (3660), ou seja, até 3661 dias contando as
duas pontas. A fase 06 usa a mesma leitura (reusa o schema de período). *(Nota do subcoordenador.)*
`repeticao` presente (qualquer valor, até `null`): 422 `repeticao: repetição ainda não suportada`.
Tarefa inexistente ou de outro usuário: 404 `NaoEncontradoException`, `Tarefa nao encontrada`.

**Onde mexer na fase 04:**
- Validador: `api/src/modulos/tarefa/ValidadorTarefa.ts`. `repeticaoNaoSuportada` (um `z.never().optional()`)
  entra em `criarTarefaSchema` e `editarTarefaSchema`; a fase 04 troca por um schema estruturado e remove o
  `Omit<..., "repeticao">` dos tipos `DadosCriarTarefa`/`DadosEditarTarefa`. Mensagens e `status` 422 são
  passados a `parsearEntrada(schema, brutos, 422)`.
- Consulta de ocorrências: `RepositorioTarefaEmBDR.listarOcorrencias` (hoje um `select` simples sem filtro de
  `regra`; a fase 04 precisa filtrar/expandir séries).
- Gestor: `GestorTarefa` (métodos `criar`, `buscarPorId`, `editar`, `definirConclusao`, `excluir`,
  `listarOcorrencias`, todos com `usuarioId` como 1º argumento). `ResultadoTarefa` (em `TarefaDto.ts`) é onde o
  `alteracaoId` passa a ser preenchido na fase 07; o campo hoje é tipado `null`.
- `editar` lê a tarefa e grava todos os campos (`atualizar` do repositório é completo, não parcial): sem
  concorrência relevante para um usuário.
- Relógio: `api/src/modulos/relogio/{Relogio,GestorRelogio}.ts`, ligado no `Instanciador` (`getRelogio()`).
  O gestor passa `agora` ao repositório para `criado_em`/`atualizado_em`/`concluida_em` (nada usa `now()`
  do banco).
- Idempotência da conclusão: no SQL, `coalesce(concluida_em, $agora)`.

**Instanciador:** `getGestorTarefa()`, `getRepositorioTarefa()`, `getValidadorTarefa()`, `getRelogio()`.

**`parsearEntrada(schema, dados, status?)`** ganhou o 3º parâmetro (padrão 400, como antes); tarefas usam 422.

## A massa (`api/sql/teste/010-tarefas.sql`, usuário 1, "hoje" = ter 06/10/2026)

**Exemplo do design §4.1 = ids 1 a 6** (semana dom 04 a sáb 10/10/2026; 5+8+5 = 18 de 23 -> 78%):

| id | título | data | hora | peso | situação |
|---|---|---|---|---|---|
| 1 | A | 2026-10-04 | — | 5 | concluída (em 04/10 12:00Z) |
| 2 | B | 2026-10-05 | — | 3 | pendente (atrasada) |
| 3 | C | 2026-10-06 | — | 8 | concluída (06/10 12:00Z) |
| 4 | D | 2026-10-06 | 14:00 | 2 | pendente |
| 5 | E | 2026-10-07 | — | 5 | concluída (06/10 13:00Z, adiantada) |
| 6 | F | 2026-10-08 | — | 10 | pendente (futura, não conta) |

Outras (todas sem relação com a semana acima): 7 "Pagar a conta de luz" 01/10 peso 4 concluída; 8 "Reuniao com
a equipe" 02/10 10:00 peso 6 pendente; 14 "Entregar o relatorio" 20/10 15:00 peso 9 concluída (06/10 14:00Z);
15 "Fechar o mes" 31/10 peso 3 pendente. Dia 12/10 (ordenação): 9 Zeta (sem hora), 10 Beta 08:00,
11 Alfa 08:00, 12 e 13 "Repetido" 08:30, todas peso 5. Vizinhas do mês: 16 (30/09) e 17 (01/11).
Usuário 2: id 100 "Tarefa do outro usuario" 06/10 peso 5. Sequence em `setval(..., 100)`: a primeira tarefa criada
pela API recebe id 101. Usuário 1 = "Usuario Ativo", usuário 2 = "Usuario Inativo" (existem na `005`).
`GET /ocorrencias?de=2026-10-01&ate=2026-10-31` devolve os ids, nesta ordem: **7, 8, 1, 2, 3, 4, 5, 6, 9, 11, 10,
12, 13, 14, 15**. Os testes de escrita criam as próprias tarefas em 2027 para não contaminar as listagens de
outubro. O `truncate` do 001 agora inclui `tarefa`.

## TDD (etapa vermelha)

Estratégia: criei os tipos/contratos e o gestor/validador/repositório com corpo `throw new Error("nao implementado")`
(compilável), escrevi o spec, rodei e vi **61 testes do `GestorTarefa.spec.ts` falharem por "nao implementado"**
(todos os comportamentos de uma vez: criar, buscar, editar, concluir, excluir, listar e cada caso 422/404).
Depois implementei (validador + repositório + gestor) até 61 verdes. Dois defeitos meus apareceram só na etapa
verde e foram corrigidos com o teste já escrito: `z.undefined()` tornava `repeticao` obrigatória (corrigido para
`z.never().optional()`) e o `refine` do intervalo rodava com data inexistente (corrigido com `abort: true` no
refine da data).
- **Exceção ao fluxo:** `TarefaControlador.spec.ts` (HTTP real: 401, 201, 204, 404, 422, envelope) foi escrito
  **depois** do controlador e das rotas, sem etapa vermelha própria. Compensei com mutação (abaixo).
- Mutações feitas e vistas falhar (cada uma desfeita): tirar o filtro de dono da busca (2 testes falham); `nulls
  first` -> `nulls last` (2); remover o `coalesce` da conclusão (1, a idempotência); `<= PERIODO_MAXIMO_DIAS + 1`
  (1, a borda de 3660); remover `abort: true` (2); trocar `app.put` da conclusão por `app.options` (3).

## Decisões

- **Formato das respostas:** o contrato diz "201 com a tarefa e o `alteracaoId: null`"; escolhi o envelope
  `{ tarefa, alteracaoId }` nas rotas que alteram, `{ tarefa }` no GET, e array puro em `/ocorrencias` ("lista de").
- **DELETE responde 204 sem corpo**, como o contrato manda. Isso conflita com "toda rota que altera responde com
  o `alteracaoId`" (design §8.4): a fase 07 precisa decidir (cabeçalho de resposta, ou trocar para 200 com corpo).
  *(Decidido pelo subcoordenador: a fase 07 troca para 200 com `{ alteracaoId }`; contrato da 07 emendado.)*
- **Ordem por título depende da colação do banco** (`order by ... titulo` no SQL). *(Nota do subcoordenador.)* A
  fase 04, que junta séries expandidas em memória, ordena a lista inteira num lugar só, com um comparador próprio
  (contrato da 04 emendado). Até lá, o SQL ordena.
- **Validação responde 422** (não 400). `EntradaInvalidaException` já aceitava `status`; só `parsearEntrada`
  precisou do parâmetro novo. Usuário e autenticação seguem em 400.
- **Corpo vazio no PATCH** é aceito e não altera nada.
- **`id` de rota** é validado como inteiro positivo (≤ `Number.MAX_SAFE_INTEGER`); inválido -> 422, não 404.
- **FK `tarefa.usuario_id` sem `on delete cascade`:** excluir um usuário com tarefas cai na tradução já existente
  do `RepositorioUsuarioEmBDR` (409 "possui registros vinculados").
- Título e descrição sem limite de tamanho no banco (só o check de título não vazio e o de peso, como o contrato
  pede); o limite é do validador (constantes).
- `date[]`: não usei; a pendência do parser de `date[]` e a do migrador seguem como estavam (não toquei em
  `migrar.cjs` nem em `GestorConexao`).

## Desvios do contrato / do design (e arquivos fora da lista)

- **`api/src/validacao/entrada.ts`** (fora da lista): 3º parâmetro opcional `status` em `parsearEntrada`.
  Necessário para o 422 sem mexer no comportamento 400 dos outros domínios.
- **`api/src/modulos/relogio/`** (criado por mim): o contrato diz "módulo `relogio`, como a skill manda", mas ele
  não existia em `src/modulos`. Criei `Relogio.ts` e `GestorRelogio.ts` (a exceção do Semgrep já cobria o
  diretório). As fases 03 e 08 não deveriam recriá-lo; se criaram em paralelo, haverá conflito a resolver na
  integração.
- **`spec/modulos/tarefa/TarefaControlador.spec.ts`**: spec HTTP além do spec de gestor que a skill pede. A skill
  de testes só descreve gestor; achei necessário para provar 201/204/422/401 e a ligação das rotas.
- Número de versão e título do `info` do OpenAPI mudaram (`Agenda API`, 0.2.0). `api/docs/openapi.html` não foi
  tocado (não sei se é gerado do YAML).

## Pendente

- Aplicar a 002 no banco de desenvolvimento (`pnpm -C api db:migrar`, coordenador).
- ~~O Semgrep só escaneia arquivos rastreados pelo git.~~ *(Correção do subcoordenador, pela revisão: falso.
  O scan percorre também os arquivos não rastreados que não estão ignorados; o texto "files tracked by git" da
  saída engana. Os arquivos novos de `tarefa/` e `relogio/` foram escaneados, com 0 achados.)*

## Números

- Testes da API: 192 (120 que ja existiam + 72 desta fase: 61 no gestor e 11 no controlador).

## Surpresas

- Zod 4: `z.undefined()` num objeto torna a chave **obrigatória**; `refine` de campo não aborta o objeto pai por
  padrão (por isso o `abort: true`).
- O hook do ambiente barra comandos de shell acima de ~7500 bytes: usei Write para arquivos grandes.
- `fetch` do Node recusa corpo em GET (afetou meu próprio spec HTTP, não a API).
