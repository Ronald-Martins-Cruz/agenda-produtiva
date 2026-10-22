# CLAUDE.md

Backend da API. Indice enxuto: a logica completa fica nas skills.

## Stack

Node.js + Express + TypeScript em ESM; PostgreSQL via `pg`; zod (validacao de
entrada); Vitest (testes); JWT/bcrypt (autenticacao); Winston (logging).

## Comandos (pnpm)

- `dev`: sobe a API em modo watch.
- `build`: compila o TypeScript.
- `start`: executa a build gerada.
- `test`: roda a suite no Vitest (`--no-file-parallelism` e obrigatorio, pois os
  specs compartilham o mesmo banco de teste) e recusa `.only` esquecido.
- `test:only`: o mesmo `test`, mas aceita `.only`, para depurar um teste.
- `test:server`: sobe a API com `.env.test` para a suite E2E do app.
- `db:seed`: limpa e popula o banco exclusivo configurado em `.env.test`.
- `check:static`: roda toda a analise estatica.

O Vitest e o Playwright reutilizam o banco descartavel de `.env.test` e o mesmo
comando `db:seed`. Nao execute as duas suites simultaneamente.

## Analise estatica

Ferramentas configuradas: TypeScript, typescript-eslint, type-coverage,
dependency-cruiser e Semgrep. Todas rodam de uma vez por `pnpm check:static`.

Principio chave: cada politica pertence a **uma unica** ferramenta — nao duplicar
a mesma regra entre ESLint, dependency-cruiser e Semgrep. As configuracoes vivem
nos proprios arquivos de cada ferramenta, que sao a fonte da verdade.

`semgrep` e uma CLI externa ao pnpm: precisa estar no `PATH` da maquina/CI antes
de rodar `pnpm semgrep` ou `pnpm check:static`.

## Skills (consulte antes de alterar)

Os caminhos abaixo sao relativos ao diretorio `api/`; ou seja, partem de
`api/.agents/...`, nao da raiz do monorepo.

- `arquitetura-api-node-express`: `.agents/skills/arquitetura-api-node-express/SKILL.md`
  — arquitetura em camadas, env, conexao, validacao e excecoes.
- `atualizar-contrato-openapi`: `.agents/skills/atualizar-contrato-openapi/SKILL.md`
  — manter `docs/openapi.yaml` sincronizado com o comportamento HTTP.
- `testes-automatizados-backend`: `.agents/skills/testes-automatizados-backend/SKILL.md`
  — TDD com Vitest e massa de teste em DML. Consulte-a obrigatoriamente em toda
  funcionalidade nova da API, mesmo que a solicitacao nao mencione testes.

## Referencias

- `docs/openapi.yaml`: contrato HTTP publico.
- `.env.development.example`, `.env.test.example` e `.env.production.example`:
  modelos separados das variaveis de cada ambiente.
- `sql/teste/`: massa de dados de teste (DML).
- `sql/papel-api.sql`: o papel so de DML com que a API conecta (README, "Uma
  vez so").
