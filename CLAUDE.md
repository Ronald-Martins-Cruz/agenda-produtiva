# CLAUDE.md

Monorepo em TypeScript com dois pacotes:

- `api/`: backend em Node.js.
- `app/`: frontend em React.

# O que é esse projeto

Caso essa seção ainda esteja sem a definição do projeto peça ao usuário para escrevê-la, não escreva você mesmo.

## Convencoes compartilhadas

- Identificadores e nomes de arquivo em portugues.
- TypeScript estrito nos dois pacotes.
- `pnpm` como gerenciador de pacotes.
- `interface` somente para contrato implementado por classe (`implements`), como
  repositorios; use `type` para tipagem estrutural (shapes, unioes, linhas SQL,
  props). Nao declarar `interface` apenas para tipar.

## Desenvolvimento orientado a testes

- Toda funcionalidade nova deve incluir automaticamente seus testes; nao espere
  que o usuario os solicite separadamente.
- Nao crie cobertura retroativa para codigo que nao foi afetado pela mudanca.
- Use somente Vitest para testes da API e Playwright E2E para testes do app.
- Siga obrigatoriamente o fluxo: definir o comportamento -> escrever o teste ->
  confirmar a falha esperada -> implementar o minimo necessario -> confirmar o
  sucesso -> refatorar.
- Falhas de infraestrutura, compilacao ou configuracao nao constituem uma etapa
  vermelha valida; o teste deve falhar pelo comportamento ainda nao implementado.
- Se nao for possivel executar os testes, ainda assim escreva-os e informe
  claramente o impedimento.

## Como as orientacoes estao organizadas

A orientacao detalhada vive nas skills de cada pacote (`.agents/skills/*/SKILL.md`).
Este `CLAUDE.md` e um indice enxuto: consulte a skill relevante antes de mudar
arquitetura, contrato ou testes (api) ou estrutura, implementacao e separacao
dominio/UI (app).

Cada pacote tem seu proprio `CLAUDE.md` (`api/CLAUDE.md`, `app/CLAUDE.md`) com a
stack, os comandos e as skills daquele contexto. Os `AGENTS.md` apenas
redirecionam para o `CLAUDE.md` correspondente.
