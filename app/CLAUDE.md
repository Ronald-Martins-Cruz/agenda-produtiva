# CLAUDE.md

Frontend em React. Indice enxuto: a logica completa fica nas skills.

## Stack

React + Vite + TypeScript estrito; Tailwind CSS v4; shadcn/ui (radix + lucide);
react-router-dom. Alias `@/` aponta para `src/`. Arquitetura em Feature-Sliced
Design (FSD).

## Comandos (pnpm)

- `dev`: servidor de desenvolvimento do Vite.
- `dev:rede`: `dev` exposto na rede local. Nao e o caminho do celular: o
  celular abre o `dev` de sempre pela tailnet (README, "No celular").
- `build`: `tsc -b && vite build`.
- `typecheck`: `tsc -b` (`src/` e configs) e, em seguida, `typecheck:e2e`.
- `typecheck:e2e`: valida os tipos de `spec/**/*.ts` sem emitir artefatos.
- `lint`: `eslint . --max-warnings 0` (aviso tambem reprova).
- `test` / `test:e2e`: prepara o banco compartilhado da API e roda o Playwright;
  recusam `.only` esquecido (`--forbid-only`).
- `test:e2e:ui`: prepara o banco uma vez e abre a interface do Playwright.
- `preview`: serve a build de producao.

## Testes E2E

- Configuracao: `playwright.config.ts`.
- Specs: `spec/e2e/**/*.spec.ts`.
- Preparacao: `spec/setup/preparar-banco.setup.ts` executa `pnpm db:seed` no
  diretorio `api/` antes dos specs.
- Banco: o mesmo banco descartavel de `api/.env.test` usado pelo Vitest. Nao
  execute as suites de API e E2E simultaneamente.
- Paralelismo: um worker enquanto a massa de banco for compartilhada.

## Skills locais (consulte antes de alterar)

Os caminhos abaixo sao relativos ao diretorio `app/`; ou seja, partem de
`app/.agents/...`, nao da raiz do monorepo.

- `fsd`: `.agents/skills/fsd/SKILL.md` — placement/estrutura (onde o arquivo mora).
- `convencoes-implementacao`: `.agents/skills/convencoes-implementacao/SKILL.md`
  — como o codigo e escrito (entidade classe + `deObjeto`, service por composicao).
- `separacao-dominio-ui`: `.agents/skills/separacao-dominio-ui/SKILL.md`
  — separar regra de dominio da apresentacao.
- `testes-automatizados-frontend`:
  `.agents/skills/testes-automatizados-frontend/SKILL.md` — TDD com Playwright
  E2E; consulte em toda funcionalidade nova ou alterada, mesmo que a solicitacao
  nao mencione testes.

## Skills de terceiros (ja instaladas)

- `vercel-composition-patterns`
- `web-design-guidelines`
- `tailwind-design-system`
- `shadcn`
- `playwright-page-object-model`
