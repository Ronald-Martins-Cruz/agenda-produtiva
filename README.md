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
   front, ex.: `http://localhost:5173`) e `PORT`. Mantenha `ENVIRONMENT=development` para
   desenvolvimento. O comando `pnpm dev` seleciona esse arquivo com
   `ENV_FILE=.env.development`.

   > As variáveis de autenticação (`JWT_SECRET`, `PEPPER`, etc.) vêm comentadas: nenhum
   > código as usa ainda. Ao adicionar autenticação, gere um segredo com
   > `node scripts/gerar-jwt-secret.cjs` e cole a linha `JWT_SECRET=...` no arquivo do
   > ambiente que usa autenticação.

2. **Banco e schema.** Crie o banco no PostgreSQL, defina o schema em
   [api/sql/criar-tabelas.sql](api/sql/criar-tabelas.sql) (começa vazio) e aplique-o:

   ```bash
   psql -d <nome_do_banco> -f sql/criar-tabelas.sql
   ```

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
executadas simultaneamente.

1. Copie o modelo de testes e preencha as credenciais de um banco
   **exclusivo/descartável** — **nunca** reutilize um banco de desenvolvimento,
   produção ou qualquer banco com dados reais:

   ```bash
   cp .env.test.example .env.test
   ```

   Mantenha `ENVIRONMENT=test`. O comando `pnpm test` seleciona esse arquivo com
   `ENV_FILE=.env.test`, enquanto o script de seed o carrega diretamente.

2. Garanta que o schema esteja aplicado nesse banco
   (`psql -d <banco> -f sql/criar-tabelas.sql`).

3. Rode a suíte:

   ```bash
   pnpm test
   ```

   O seed só roda quando o `.env.test` declara `ENVIRONMENT=test`; ele recusa
   qualquer outro valor como salvaguarda.

## 4. Testes E2E

Os testes E2E ficam em `app/spec/` e usam Playwright. Eles reutilizam o banco e o
seed de testes da API descritos na seção anterior; não existe uma segunda massa
específica para E2E.

Com `api/.env.test` configurado e o schema aplicado, execute dentro de `app/`:

```bash
pnpm test:e2e
```

O Playwright inicia a API com `.env.test`, inicia o Vite em
`http://localhost:4173`, executa `api/package.json -> db:seed` como projeto de
preparação e somente depois libera os specs no Chromium. O projeto Chromium usa
um único worker porque os testes compartilham a mesma massa.

Não rode `pnpm test` em `api/` e `pnpm test:e2e` em `app/` simultaneamente: ambos
restauram e alteram o mesmo banco descartável. Para desenvolver os specs com
interface interativa, use `pnpm test:e2e:ui`; esse comando prepara a massa uma
vez antes de abrir a UI. Reinicie o comando quando precisar restaurá-la.

## Comandos por pacote

Consulte os detalhes em [api/CLAUDE.md](api/CLAUDE.md) e [app/CLAUDE.md](app/CLAUDE.md).

**api/** (dentro de `api/`):

| Comando | Descrição |
|---|---|
| `pnpm dev` | Sobe a API em modo watch. |
| `pnpm build` / `pnpm start` | Compila o TypeScript / executa a build. |
| `pnpm db:seed` | Limpa e popula o banco exclusivo definido em `.env.test`. |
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
| `pnpm preview` | Serve a build de produção. |
