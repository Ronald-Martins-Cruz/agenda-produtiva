# Fase 27 — Categoria obrigatória

- **Depende de:** 22 (a categoria na API), 25 (os formulários com o término),
  26 (a entidade de categorias no app)
- **Orçamento:** ~170k · **Modelo:** opus
- **Migração:** `007`
- **Entrega:** criar e editar uma tarefa pede a categoria, num campo que filtra
  enquanto se digita. A API e o banco não aceitam tarefa sem categoria.

## Objetivo

A categoria é obrigatória em toda tarefa, sem valor padrão no popover (escopo
§1, decisão 4). Esta fase vira a chave dos três lados ao mesmo tempo, porque
nenhum deles pode virar sozinho sem quebrar a verificação (decisões da
montagem): a migração que torna a coluna obrigatória, a API que exige o campo
e o campo na criação e na edição.

A migração tem a guarda do escopo §7: se houver qualquer tarefa no banco, ela
falha com uma mensagem clara e não muda nada. O usuário só começa a usar a
agenda com as categorias prontas.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`, `app/CLAUDE.md`
- `api/.agents/skills/testes-automatizados-backend/SKILL.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md`, `shadcn/SKILL.md`
- `docs/plano/v2/escopo.md` §1 e §7; `docs/plano/v2/decisoes.md` (migrações,
  Salvar desabilitado, os campos num lugar só, a categoria arquivada)
- `docs/plano/v2/handoffs/22-categoria-na-tarefa-api.md`,
  `25-termino-tela.md` e `26-tela-categorias.md`
- `docs/design.md` §2, §5.5 e §5.7
- `api/spec/scripts/migrar.spec.ts` (como testar uma migração num banco à
  parte)

## Você possui

`api/sql/migracoes/007-categoria-obrigatoria.sql` (novo), o validador e os
tipos de `api/src/modulos/tarefa/**`, `api/spec/**` (a guarda e o que quebrar
com a obrigatoriedade), `api/sql/teste/**`, `api/docs/openapi.yaml`,
`app/src/entities/tarefa/**`, `app/src/entities/ocorrencia/**` (o tipo),
`app/src/entities/categoria/**` (só se faltar algo para o seletor), o ramo da
cor neutra da fase 28 (se ela já estiver na `main`), `app/src/features/criar-tarefa/**`,
`app/src/features/editar-tarefa/**`, `app/spec/e2e/**`, o ramo da tarefa sem
categoria em `api/src/modulos/analise/Analise.ts` (tarefa 2), e no
`docs/design.md` os §2, §4.4 (só a ressalva da tarefa 2), §5.5, §5.7 e §8.3.

## Tarefas

1. **Migração `007`:**
   - a **guarda**: se houver qualquer linha em `tarefa`, ela levanta um erro
     com a mensagem "A migração 007 exige a agenda sem tarefas (v2): …" (diga
     quantas e o que fazer) e não muda nada;
   - `tarefa.categoria_id` obrigatória, e na `ocorrencia` a editada com
     `categoria_id`;
   - o diário `alteracao` apagado.

   **Teste da guarda**, no estilo do `migrar.spec.ts`: num banco ou schema à
   parte, até a `006`, com uma tarefa, a `007` falha com a mensagem e deixa
   tudo como estava; sem tarefas, ela passa.
2. **A API exige a categoria:** `categoriaId` obrigatório no `POST`; no
   `PATCH`, opcional (mudar) e nunca nulo. Os tipos deixam de ser nulos
   (handoff 22), na API e no app. OpenAPI. Se a fase 28 já estiver na `main`,
   o ramo dela da tarefa sem categoria (a cor neutra) deixa de existir: tire-o.
   O mesmo vale para a Análise (fase 29): a ocorrência sem categoria entra só
   no total (`api/src/modulos/analise/Analise.ts`, o comentário "ate a fase
   27"), o `Analise.spec.ts` tem o teste "a ocorrencia sem categoria entra so
   no total" e o design §4.4 tem a ressalva na igualdade com o painel. Tire os
   três. *(Emenda depois da fase 29.)*
3. **A massa e os specs:** a fase 22 pôs categoria em tudo o que existia.
   Confira o que as fases 24 e 25 acrescentaram (`grep` por inserts de
   `tarefa` sem `categoria_id` em `api/sql/teste` e `api/spec`).
4. **O campo Categoria**, num lugar só (`entities/tarefa/ui` ou o que o handoff
   25 usou), no popover e na página:
   - começa vazio, com "Escolha a categoria";
   - é uma caixa de combinação: digitar filtra a lista ("so" → "Saúde ›
     Sono"), sem diferença de maiúsculas e acentos, em qualquer parte do
     nome; setas e Enter escolhem; Esc fecha a lista sem fechar o popover;
   - a lista tem as categorias e as subcategorias ativas ("Saúde", "Saúde ›
     Sono", …), na ordem da árvore, com a cor de cada uma;
   - **Salvar fica desabilitado sem categoria**, como sem título;
   - "Mais opções" leva a categoria para a página.
5. **Na página de edição,** o campo abre com a categoria da ocorrência.
   Arquivada, ela aparece como valor atual ("Saúde › Sono (arquivada)"), mas
   não está na lista. Mudar a categoria numa repetida oferece os três escopos,
   como o peso. Só o que mudou vai no `PATCH`.
6. **Os page objects** ganham o campo. O `criar(titulo)` do
   `PopoverCriacao` escolhe uma categoria padrão dos testes, para os cenários
   que não falam de categoria continuarem iguais; a página faz o mesmo. A
   jornada passa a escolher categorias de propósito.
7. **E2E:** Salvar desabilitado sem categoria; o filtro ("so" → Sono; "saú"
   e "sau" → Saúde e as filhas); a arquivada fora da lista; criar numa
   subcategoria e numa categoria; editar a categoria de uma avulsa e de uma
   ocorrência com "Esta tarefa" e com "Todas"; a tarefa numa categoria
   arquivada abre a página com ela e salva outro campo sem trocá-la; "Mais
   opções" leva a categoria.

   No `categorias.spec.ts`, o cenário "excluir uma categoria com tarefa é
   recusado" responde o 409 por `page.route`, porque a massa da fase 26 não
   tinha tarefa com categoria. Tire o `page.route` e exclua de verdade uma
   categoria que tenha tarefa na massa (handoff 22), com a mensagem que a API
   der para ela (handoff 26, Desvios). *(Emenda depois da fase 26.)*
8. **Design:** no §2, a categoria obrigatória; no §5.5 e no §5.7, o campo, o
   filtro e a regra do Salvar; no §8.3, a coluna obrigatória e a `007`.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C api check:static`, `pnpm -C api test`, `pnpm -C app typecheck`,
  `pnpm -C app lint` e `pnpm -C app test:e2e` passam.
- `pnpm -C api db:recriar:teste` aplica a `007` e carrega a massa.
- O teste da guarda pega a guarda tirada (mutação registrada e desfeita).

## Fora de escopo

- A cor nos blocos e a categoria nos detalhes (fase 28).
- Criar uma categoria de dentro do campo (só na tela Categorias).

## Handoff — registre

- A mensagem da guarda, para o coordenador repassar ao usuário se ela parar
  no banco de desenvolvimento.
- O campo: onde mora, a sua API, os nomes acessíveis e o page object.
- A categoria padrão dos testes e os cenários que passaram a escolher uma.
