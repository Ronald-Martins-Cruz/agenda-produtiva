# Fase 01b — Vagas para fases em paralelo

- **Depende de:** 01 (roda sozinha, na worktree principal: é ela que abre as
  vagas)
- **Orçamento:** ~80k · **Modelo:** sonnet
- **Entrega:** duas cópias do repositório, cada uma com o seu banco de
  testes e as suas portas, rodam as duas suítes ao mesmo tempo sem uma
  atrapalhar a outra

## Objetivo

Da fase 02 em diante, até três fases rodam ao mesmo tempo, cada uma na sua
**vaga**: uma worktree do git com banco de testes e portas próprios
(`docs/plano/README.md`, seção "Fases em paralelo"). Hoje duas vagas
colidiriam em dois pontos. O banco de testes já se troca pelo `DB_NAME` do
`api/.env.test`, mas falta um jeito seguro de criar e zerar o banco de uma
vaga. E as portas do E2E (4001 e 4173) estão fixas no
`app/playwright.config.ts`.

Esta fase resolve os dois e prova, rodando, que duas vagas convivem. Não há
regra de negócio: é trilho, como a fase 00.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`, `app/CLAUDE.md`
- `docs/plano/README.md`, seção "Fases em paralelo"
- `docs/plano/v1/handoffs/00-fundacao.md`
- `api/.agents/skills/testes-automatizados-backend/SKILL.md`
- `app/playwright.config.ts`, `app/spec/setup/preparar-banco.setup.ts`,
  `api/scripts/migrar.cjs`, `api/scripts/popular-dados-teste.cjs`,
  `api/spec/scripts/migrar.spec.ts` (o padrão de spec de script),
  `api/src/config/validarEnv.ts`, `api/.env.test.example`
- `docs/design.md` seções **8.5** e **8.6**

## Você possui

`app/playwright.config.ts`, `api/.env.test.example`,
`api/scripts/recriar-banco-teste.cjs` (novo),
`api/spec/scripts/recriar-banco-teste.spec.ts` (novo), `api/package.json`
(script), `README.md` (seções 3 e 4), `api/src/config/validarEnv.ts` (só se
ele recusar a chave nova)

## Tarefas

1. **Portas do E2E pelo `.env.test`.** O `playwright.config.ts` lê o
   `api/.env.test` (com `node:fs` e `parseEnv` de `node:util`, sem
   dependência nova) e tira dele a porta da API de teste (`PORT`) e a do app
   de teste (`PORTA_APP_TESTE`, chave nova). As duas alimentam o
   `webServer`, o `baseURL` e o `VITE_API_URL`. Sem o arquivo ou sem a
   chave, valem 4001 e 4173, o comportamento de hoje. Só as duas portas são
   lidas: nenhum segredo sai do arquivo.
2. **A API aceita a chave nova.** Confirme que o `validarEnv` ignora
   `PORTA_APP_TESTE`. Se ele recusar, faça-o aceitar, sem passar a exigir.
3. **`pnpm db:recriar:teste`** (`api/scripts/recriar-banco-teste.cjs`):
   apaga e cria de novo o banco do `api/.env.test`, conectado ao banco de
   manutenção `postgres`. Exporte a função, como o `migrar.cjs` faz, para o
   spec chamá-la com variáveis próprias. Salvaguardas, cada uma com teste:
   - recusa se `ENVIRONMENT` não for `test`;
   - recusa se `DB_NAME` for igual ao do `api/.env.development`, quando esse
     arquivo existir (nas vagas ele não existe);
   - recusa nome fora de `[a-z0-9_]` e cita o identificador; nada de SQL
     montado com texto livre;
   - recria de fato: um banco descartável do próprio spec
     (`<DB_NAME>_spec_recriar`), com uma tabela dentro, volta vazio. O spec
     apaga esse banco no fim.

   Depois de recriar, o script não migra: o `db:seed` de cada suíte já
   aplica as migrações.
4. **`.env.test.example`:** a chave `PORTA_APP_TESTE=4173`, e um comentário
   dizendo que o `ORIGIN` precisa conter a porta do app de teste.
5. **Prova de duas vagas.** Crie uma worktree temporária fora do
   repositório (`git worktree add --detach <scratchpad>/vaga-prova HEAD`) e
   leve para ela as mudanças desta fase (por exemplo, `git diff` aplicado
   com `git apply`, mais os arquivos novos). Gere o `api/.env.test` dela a
   partir do principal **sem exibi-lo**: por `sed`, trocando `DB_NAME` por
   `<DB_NAME>_prova`, `PORT` por 4011, `ORIGIN` por `http://localhost:4183`,
   e acrescentando `PORTA_APP_TESTE=4183`. Nunca copie o `.env.development`
   para lá. Rode `pnpm install --frozen-lockfile` nos dois pacotes e
   `pnpm -C api db:recriar:teste` nela. Então, **ao mesmo tempo**, na
   principal e na worktree:
   - `pnpm -C app test:e2e` nas duas;
   - depois, `pnpm -C api test` nas duas.

   As quatro rodadas passam. Anote o tempo de cada suíte sozinha e em
   paralelo. No fim, remova a worktree (`git worktree remove`) e o banco
   `_prova`.
6. **`README.md`,** seções 3 e 4: as chaves de porta, o `db:recriar:teste` e
   como uma segunda cópia (worktree) roda as suítes ao mesmo tempo, com
   outro banco e outras portas. O "não rode as duas suítes simultaneamente"
   passa a valer **por cópia**.

## Critério de aceite

- Fluxo TDD seguido no `recriar-banco-teste`, com a etapa vermelha de cada
  salvaguarda registrada. A mudança do `playwright.config.ts` é
  configuração: a prova dela é a tarefa 5, não um teste novo.
- Os cinco comandos de verificação passam na worktree principal, com o
  `.env.test` de hoje (portas 4001 e 4173, sem `PORTA_APP_TESTE`).
- As quatro rodadas da tarefa 5 passaram, e nada sobrou dela: nem worktree
  (`git worktree list`), nem banco.
- O banco de desenvolvimento não foi tocado.

## Fora de escopo

Montar as vagas de verdade (é o coordenador, depois da integração desta
fase), script de worktree, mudar as portas padrão, qualquer coisa de produto.

## Handoff — registre

A chave nova e o seu padrão, o comando de recriar e as salvaguardas, os
tempos da tarefa 5 (sozinha × em paralelo) e a **receita da vaga**: os
comandos exatos, testados na tarefa 5, que montam uma vaga do zero
(worktree, `.env.test`, instalação, banco). O coordenador vai copiar essa
receita.
