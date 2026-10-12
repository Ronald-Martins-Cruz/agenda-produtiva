# Fase 00 — Fundação e trilhos de teste

- **Depende de:** os pré-requisitos do topo do `ESTADO.md`
- **Orçamento:** ~100k · **Modelo:** sonnet
- **Entrega:** os dois pacotes passam na análise estática, as duas suítes
  rodam verdes contra o banco de testes, o schema vem de migrações, e os
  trilhos que as fases seguintes usam existem

## Objetivo

Levantar **os trilhos de verificação**. Nenhuma fase seguinte é segura sem
análise estática e testes rodando, e sem as guardas das restrições duras do
`CLAUDE.md`. É assim que um agente sabe que não quebrou o que já funcionava.

Nenhuma regra de negócio existe ainda. É pouco de propósito: o valor da fase
está nos trilhos.

## Leia

- `CLAUDE.md`, `api/CLAUDE.md`, `app/CLAUDE.md`
- `docs/design.md` seções **8** e **10**
- `api/.agents/skills/arquitetura-api-node-express/SKILL.md` (seções
  "Ambiente e arquivos `.env.*`", "Conexao" e "Fontes não-determinísticas")
- `api/.agents/skills/testes-automatizados-backend/SKILL.md`
- `app/.agents/skills/testes-automatizados-frontend/SKILL.md`

## Você possui

`api/sql/**`, `api/scripts/migrar.cjs` (novo), `api/scripts/popular-dados-teste.cjs`,
`api/package.json` (scripts), `api/src/conexao/**`,
`api/src/modulos/data-civil/**`, `api/src/config/constantes.ts`,
`api/semgrep/**`, `api/spec/conexao/**`, `api/spec/modulos/data-civil/**`,
`api/.env.test.example`, `app/playwright.config.ts`, `app/package.json`
(scripts), `app/spec/**`, `.gitignore`, `README.md` (seções de banco e
testes), `api/.agents/skills/testes-automatizados-backend/SKILL.md` (só as
menções a `criar-tabelas.sql`)

## Tarefas

1. **Conferir os pré-requisitos.** `api/.env.development` e `api/.env.test`
   existem, com `ENVIRONMENT` certo, `DB_NAME` diferentes e `PORT` 4000 e
   4001. Conecte nos dois bancos. No de desenvolvimento, só `select 1`. O
   `psql` está em `C:\Program Files\PostgreSQL\18\bin`, fora do PATH. Prefira
   um script Node com `pg`. Faltou algo → pare, com a fase ⛔ e o que falta
   no handoff.
2. **Migrações.**
   - `api/sql/migracoes/001-usuario.sql`, com o conteúdo do
     `criar-tabelas.sql` atual. O `criar-tabelas.sql` sai.
   - `api/scripts/migrar.cjs`: aplica, em ordem, os arquivos de
     `sql/migracoes/` ainda não aplicados. Cada um roda na sua transação e é
     registrado numa tabela `migracao (nome, hash, aplicada_em)`. Ele
     **reprova**, citando o nome, se um arquivo já aplicado mudou (hash
     sha256).
   - Adoção: banco sem a tabela `migracao`, mas com a `usuario` (o usuário
     aplicou o `criar-tabelas.sql` antes) → registra a 001 como aplicada,
     sem rodá-la.
   - Scripts: `pnpm db:migrar` (`.env.development`) e `pnpm db:migrar:teste`
     (`.env.test`). O `db:seed` roda as migrações pendentes do banco de testes
     antes de popular.
   - Atualize as menções a `criar-tabelas.sql` no `README.md` e na skill de
     testes do back-end.
3. **Parser de `date`.** Na criação do pool, registre o parser do OID 1082
   para devolver a string `AAAA-MM-DD`. Teste: gravar e ler
   `'2026-10-06'::date` devolve `'2026-10-06'`, com `TZ` do processo em
   `America/Sao_Paulo` e em `UTC`.
4. **`DataCivil`** em `api/src/modulos/data-civil/`. Tipo de data civil
   (string validada) e funções puras: validar (rejeita `2026-02-30` e
   `2026-13-01`), `somarDias`, `diasEntre`, `comparar`, `diaDaSemana`
   (0 = domingo), `inicioDaSemana` (domingo), `primeiroDoMes`,
   `ultimoDoMes`, `ehBissexto`, `ordinalNoMes` (1 a 5) e `ehUltimaNoMes`.
   Valide também a hora `HH:mm` (00:00 a 23:59). A aritmética é por
   `Date.UTC`, nunca por `Date` local. Testes: virada de mês e de ano,
   29/02, 31/12 → 01/01, domingo e sábado, e um teste de referência contra
   uma contagem ingênua dia a dia em 2000 pares aleatórios (semente fixa,
   PRNG próprio no spec).
5. **`constantes.ts`** da API com a tabela do design §9, cada uma com um
   comentário curto de onde vem o valor.
6. **Regra do Semgrep** `api.conventions.sem-relogio-em-modulo`: reprova
   `new Date()` sem argumento e `Date.now()` em `src/modulos/**`, exceto em
   `src/modulos/relogio/**`. Escreva o teste da regra em `semgrep/tests/`.
7. **Portas.** `app/playwright.config.ts` sobe a API de teste na 4001, com
   `VITE_API_URL=http://localhost:4001`. Atualize `.env.test.example` e o
   `README.md`.
8. **Playwright.**
   - `timezoneId: "America/Sao_Paulo"` e `locale: "pt-BR"` no projeto
     `chromium`.
   - Spec de fumaça `spec/e2e/fumaca.spec.ts`: abre `/` e vê a página
     inicial.
   - Projeto `prints` (`spec/prints/`), que depende do `preparar-banco` e
     **não** roda no `pnpm test:e2e`. Os scripts de teste passam a usar
     `--project=chromium`, e `pnpm prints` roda `--project=prints`. Os PNG vão
     para `app/prints/`, que entra no `.gitignore`. Um spec de prints da
     página inicial, com `colorScheme` `dark` e `light`.
9. **Tudo verde:** `pnpm -C api check:static`, `pnpm -C api test`,
   `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`. Se
   algo já vinha quebrado no template, conserte e registre.

## Critério de aceite

- Rodar `pnpm -C api db:migrar:teste` aplica a 001, e rodar de novo não faz
  nada. Mudar a 001 depois de aplicada reprova com o nome do arquivo. Teste
  isso e desfaça.
- Os cinco comandos do item 9 passam.
- A regra do Semgrep reprova um `new Date()` plantado em
  `src/modulos/qualquer/X.ts`. Teste isso e desfaça.
- `pnpm -C app prints` gera os dois PNG da página inicial.
- Banco de desenvolvimento: só `select 1` e `pnpm db:migrar` (que registra a
  001). Nada além disso.
- `git status` não mostra `.env`, `node_modules`, `dist` nem `app/prints/`.

## Fora de escopo

Tabela de tarefa, qualquer rota nova, qualquer tela.

## Handoff — registre

A API do `DataCivil`, como criar uma migração, os comandos de cada pacote, as
portas, o caminho dos prints, a versão do PostgreSQL, o que estava quebrado
no template, e se a adoção da 001 aconteceu no banco de desenvolvimento.
