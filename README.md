# Projeto

Descreva aqui o que é este projeto (o inicializador não tem como saber).

Monorepo em TypeScript com dois pacotes:

- `api/` — backend Node.js + Express + PostgreSQL (`pg`), validação com zod, testes
  com Vitest e análise estática (ESLint, type-coverage, dependency-cruiser, Semgrep).
- `app/` — frontend React + Vite + Tailwind CSS v4 + shadcn/ui, em Feature-Sliced Design,
  com testes E2E no Playwright.

Convenções compartilhadas: identificadores e nomes de arquivo em português, TypeScript
estrito e `pnpm` como gerenciador de pacotes. Cada pacote tem seu próprio `CLAUDE.md`
(`api/CLAUDE.md`, `app/CLAUDE.md`) com a stack, os comandos e as skills daquele contexto.

## Pré-requisitos

- **Node.js** (LTS recente) e **pnpm**.
- **PostgreSQL** acessível (local ou remoto) — a API não sobe sem banco.
- **Semgrep** no `PATH`, apenas para `pnpm check:static` da API (opcional para desenvolver).

As dependências dos dois pacotes já foram instaladas pelo inicializador. O banco de dados, os arquivos `.env` e o schema **não** são criados por ele: são os passos manuais descritos a seguir.

## 1. Configurar e subir a API

Dentro de `api/`:

1. **Variáveis de ambiente.** Copie o modelo de desenvolvimento e preencha com os seus valores:

   ```bash
   cp .env.development.example .env.development
   ```

   Ajuste `DB_NAME`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `ORIGIN` (a origem do
   front, ex.: `http://localhost:5173`) e `PORT` (4000 em desenvolvimento). Mantenha `ENVIRONMENT=development` para
   desenvolvimento. O comando `pnpm dev` seleciona esse arquivo com
   `ENV_FILE=.env.development`.

   > As variáveis de autenticação (`JWT_SECRET`, `PEPPER`, etc.) vêm comentadas: nenhum
   > código as usa ainda. Ao adicionar autenticação, gere um segredo com
   > `node scripts/gerar-jwt-secret.cjs` e cole a linha `JWT_SECRET=...` no arquivo do
   > ambiente que usa autenticação.

2. **Banco e schema.** Crie o banco no PostgreSQL. O schema vem de migrações
   numeradas em [api/sql/migracoes/](api/sql/migracoes/) (`NNN-nome.sql`), aplicadas por:

   ```bash
   pnpm db:migrar
   ```

   O comando aplica, em ordem, as migrações ainda não aplicadas e as registra na tabela
   `migracao` (nome, hash sha256, data). Uma migração já aplicada **não pode mudar**: o
   comando reprova citando o arquivo. Mudança de schema é uma migração nova. Um banco que
   já tinha a tabela `usuario` (do antigo `criar-tabelas.sql`) tem a `001` registrada sem
   ser reexecutada.

3. **Subir a API:**

   ```bash
   pnpm dev
   ```

## 2. Configurar e subir o App

Dentro de `app/`:

```bash
pnpm dev
```

Se o front consumir a API, defina a URL base criando `app/.env` com:

```bash
VITE_API_URL=http://localhost:4000
```

(consumida por `src/shared/api/RequisicaoService.ts`). Garanta que essa origem do front
esteja listada em `ORIGIN` no `.env.development` da API (CORS).

## 3. Testes da API (banco separado e descartável)

Os testes da API e os testes E2E usam `api/.env.test` e o mesmo banco exclusivo,
separado dos bancos de desenvolvimento e produção. O seed limpa e repovoa as
tabelas desse banco. Por compartilharem a massa, as duas suítes não devem ser
executadas simultaneamente **na mesma cópia do repositório**. Outra cópia (uma
worktree do git, com outro banco e outras portas) roda as suas ao mesmo tempo;
veja "Uma segunda cópia" abaixo.

1. Copie o modelo de testes e preencha as credenciais de um banco
   **exclusivo/descartável** — **nunca** reutilize um banco de desenvolvimento,
   produção ou qualquer banco com dados reais:

   ```bash
   cp .env.test.example .env.test
   ```

   Mantenha `ENVIRONMENT=test`. O comando `pnpm test` seleciona esse arquivo com
   `ENV_FILE=.env.test`, enquanto o script de seed o carrega diretamente.

   Use `PORT=4001` (a API de testes; a de desenvolvimento usa 4000) e
   `PORTA_APP_TESTE=4173` (o app de testes, lida pelo Playwright). Assim os testes
   rodam com a sua agenda aberta. O `ORIGIN` precisa conter a porta do app de
   teste. Sem `PORTA_APP_TESTE`, vale 4173.

2. Aplique as migrações nesse banco com `pnpm db:migrar:teste` (o `pnpm db:seed` também
   aplica as pendentes antes de popular).

3. Rode a suíte:

   ```bash
   pnpm test
   ```

   O seed só roda quando o `.env.test` declara `ENVIRONMENT=test`; ele recusa
   qualquer outro valor como salvaguarda.

Para apagar e criar de novo o banco de testes (vazio; o `db:seed` de cada suíte
aplica as migrações), use `pnpm db:recriar:teste` em `api/`. Ele recusa
`ENVIRONMENT` diferente de `test`, um `DB_NAME` igual ao do `.env.development`
(o local e também o da worktree principal, que existe mesmo quando a cópia não tem
o seu) e nomes fora de `[a-z0-9_]`. O usuário do `.env.test` precisa poder criar bancos.

### Uma segunda cópia (worktree) em paralelo

Cada cópia do repositório precisa do seu `api/.env.test`, com `DB_NAME`, `PORT`,
`PORTA_APP_TESTE` e `ORIGIN` próprios (o `ORIGIN` com a porta do app dela). A
cópia não tem `api/.env.development`: nunca copie esse arquivo para lá. Depois:

```bash
pnpm install --frozen-lockfile   # em api/ e em app/
pnpm -C api db:recriar:teste
```

Dentro de cada cópia vale a regra de não rodar as duas suítes juntas; entre
cópias, não há conflito.

## 4. Testes E2E

Os testes E2E ficam em `app/spec/` e usam Playwright. Eles reutilizam o banco e o
seed de testes da API descritos na seção anterior; não existe uma segunda massa
específica para E2E.

Com `api/.env.test` configurado e o schema aplicado, execute dentro de `app/`:

```bash
pnpm test:e2e
```

O Playwright lê do `api/.env.test` só as duas portas (`PORT` e `PORTA_APP_TESTE`,
padrão 4001 e 4173), inicia a API de testes na primeira, inicia o Vite em
`http://localhost:<PORTA_APP_TESTE>`, executa `api/package.json -> db:seed` como projeto de
preparação e somente depois libera os specs no Chromium. O projeto Chromium usa
um único worker porque os testes compartilham a mesma massa.

O `pnpm test:e2e` roda só o projeto `chromium` (fuso `America/Sao_Paulo`, locale `pt-BR`).
O projeto `prints` fica de fora: `pnpm prints` (em `app/`) gera PNG das telas, nos temas
escuro e claro, em `app/prints/` (ignorada pelo git).

Não rode `pnpm test` em `api/` e `pnpm test:e2e` em `app/` simultaneamente **na
mesma cópia**: ambos restauram e alteram o mesmo banco descartável. Em cópias
diferentes (outro `DB_NAME` e outras portas) podem rodar juntos. Para desenvolver os specs com
interface interativa, use `pnpm test:e2e:ui`; esse comando prepara a massa uma
vez antes de abrir a UI. Reinicie o comando quando precisar restaurá-la.

## Comandos por pacote

Consulte os detalhes em [api/CLAUDE.md](api/CLAUDE.md) e [app/CLAUDE.md](app/CLAUDE.md).

**api/** (dentro de `api/`):

| Comando | Descrição |
|---|---|
| `pnpm dev` | Sobe a API em modo watch. |
| `pnpm build` / `pnpm start` | Compila o TypeScript / executa a build. |
| `pnpm db:migrar` / `pnpm db:migrar:teste` | Aplica as migrações pendentes no banco de `.env.development` / `.env.test`. |
| `pnpm db:seed` | Aplica as migrações pendentes, limpa e popula o banco exclusivo de `.env.test`. |
| `pnpm test` | Roda a suíte (Vitest) contra o banco separado do `.env.test`. |
| `pnpm check:static` | Roda toda a análise estática (requer Semgrep no `PATH`). |

**app/** (dentro de `app/`):

| Comando | Descrição |
|---|---|
| `pnpm dev` / `pnpm dev:rede` | Servidor Vite (local / exposto na rede). |
| `pnpm build` | `tsc -b && vite build`. |
| `pnpm typecheck` / `pnpm lint` | Checagem de tipos / ESLint. |
| `pnpm test` / `pnpm test:e2e` | Prepara o banco compartilhado e roda os E2E no Chromium. |
| `pnpm test:e2e:ui` | Abre a interface interativa do Playwright. |
| `pnpm prints` | Gera PNG das telas (temas escuro e claro) em `app/prints/`. |
| `pnpm preview` | Serve a build de produção. |
