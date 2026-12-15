# CLAUDE.md

Monorepo em TypeScript com dois pacotes:

- `api/`: backend em Node.js.
- `app/`: frontend em React.

# O que é esse projeto

Agenda pessoal no molde do Google Agenda, bastante fiel na aparencia e no
comportamento, restrita a **tarefas**. A diferenca e o **calculo de
produtividade**, sempre exposto na tela. Cada tarefa tem um peso (positivo,
decimal ate 3 casas, sem limite superior; padrao 5). A
produtividade de um periodo e uma media ponderada: a soma dos pesos das tarefas
concluidas dividida pela soma dos pesos de todas as tarefas do periodo. Contam
so as tarefas que ja terminaram, em qualquer estado: a com hora no termino, a
sem hora no fim do dia dela. O periodo e o da visao exibida (Dia ou Semana) ou, na Analise, a Semana,
o Mes, o Ano ou um periodo personalizado escolhido pelo usuario.

Cada tarefa fica numa **categoria** ou subcategoria (dois niveis,
obrigatoria), e a cor da categoria pinta a tarefa na agenda. As categorias
nascem de uma lista inicial e se ajustam na tela Categorias (criar, renomear,
trocar a cor, mover, arquivar, excluir so sem tarefas, itens no backlog nem
metas). A tarefa com hora tem **termino**, que da o tamanho do bloco na
grade e pode atravessar a
meia-noite (a tarefa conta inteira no dia do inicio); a de dia inteiro pode
ter uma **duracao**, que a poe nas horas. A tarefa concluida com duracao
guarda o **tempo realizado**, corrigido nos detalhes ("Feito em 4 h de 5 h"):
o concluido em pontos fica proporcional a ele, com teto no peso, e o
concluido em horas e o realizado, sem teto. A tela de **Analise**
mostra, por categoria e subcategoria, o planejado, o concluido e o
cumprimento do periodo, em pontos (o peso) ou em horas (a duracao), com
pizzas, barras empilhadas e uma tabela. O **Backlog** e um quadro com uma
lista por categoria, onde espera, sem data, o que se quer fazer: agendar um
item cria na agenda uma tarefa ligada a ele, e conclui-la conclui o item, que
nunca conta na produtividade. As **Metas** combinam um alvo (todas as
tarefas, uma categoria ou uma subcategoria), uma medida (produtividade, vezes
ou horas) e um periodo (toda semana ou um periodo fixo); a API as julga a
cada consulta, a tela Metas as cadastra e mostra o historico das semanais, e
a gaveta da Agenda mostra as da semana exibida. As cinco telas (Agenda,
Backlog, Metas, Analise e Categorias) dividem a casca, com a gaveta de
navegacao.

Fica fora de escopo: varios calendarios, eventos (talvez no futuro) e
feriados. Uso pessoal: um usuario, pelo `pnpm dev` desta maquina, aberto
nela e no celular, pela tailnet (Tailscale). A largura da janela escolhe o
layout: o largo, no PC, e o compacto, no celular, com o toque. O
comportamento completo esta em [docs/design.md](docs/design.md).

Acessibilidade tambem fica fora: o sistema e para um usuario que enxerga e usa
o mouse no PC e o toque no celular. Nao escreva codigo para navegacao
por teclado (foco, Tab, Enter ou Espaco em elemento proprio) nem para leitor
de tela (texto `sr-only`,
`aria-live`, nome da cor no nome acessivel), e nao faca auditoria de
acessibilidade, mesmo que uma skill peca. Continuam o que a biblioteca ja da
ou exige (Radix, shadcn), os papeis e nomes acessiveis que o E2E usa para
achar a tela (`getByRole`, `getByLabel`) e o contraste do texto, que e
legibilidade.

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

## Plano de construcao

O design completo esta em [docs/design.md](docs/design.md) e e a fonte da
verdade sobre o que o sistema faz. A construcao e conduzida por agentes, fase a
fase, com ate tres fases ao mesmo tempo quando uma nao depende da outra, cada
uma na sua vaga (worktree do git com banco de testes e portas proprios):
protocolo em [docs/plano/README.md](docs/plano/README.md). Cada versao tem o
seu plano em `docs/plano/vN/` (`ESTADO.md`, `decisoes.md`, `fases/`,
`handoffs/`), e a numeracao das fases continua de uma versao para a outra.

**Versao atual: v3.2, concluida, tag `v3.2`**, em
[docs/plano/v3.2/](docs/plano/v3.2/), com o escopo em
[escopo.md](docs/plano/v3.2/escopo.md): a duracao na tarefa de dia inteiro, o
tempo realizado e as metas (fases 53 a 61). O
[docs/design.md](docs/design.md) descreve o sistema como esta, e cada fase de
uma versao nova reescreve as secoes que muda. A v1 esta concluida em
[docs/plano/v1/](docs/plano/v1/), tag `v1.0`; a v1.1 em
[docs/plano/v1.1/](docs/plano/v1.1/), tag `v1.1`; a v2 em
[docs/plano/v2/](docs/plano/v2/), tag `v2.0`; a v2.1 em
[docs/plano/v2.1/](docs/plano/v2.1/), tag `v2.1`; a v3 em
[docs/plano/v3/](docs/plano/v3/), tag `v3.0`; e a v3.1 em
[docs/plano/v3.1/](docs/plano/v3.1/), tag `v3.1`.

> Se o usuario disser **"continue com o plano"** (ou variacao), siga
> [.claude/commands/continuar.md](.claude/commands/continuar.md).

## Restricoes duras

1. **O banco de desenvolvimento e o de uso real do usuario.** Nele, so
   `pnpm db:migrar`. Seed, testes e SQL destrutivo apenas no banco de
   `api/.env.test`. Nunca exibir o conteudo dos `.env`. As vagas do plano nao
   tem `api/.env.development`.
2. **Regra na API, tela no app.** Expansao de repeticao, escopos,
   produtividade e desfazer moram na API, testados com Vitest. O app mostra e
   pede (design §8.1).
3. **"Hoje" vem do navegador.** Nenhuma regra da API le o relogio: o Semgrep
   reprova `new Date()` sem argumento e `Date.now()` em `api/src/modulos/**`
   fora do modulo do relogio.
4. **Data civil e string `AAAA-MM-DD`** de ponta a ponta. Nunca `Date` do JS
   para data civil (design §8.2).
5. **Migracao que chegou a `main` nao muda.** Mudanca de schema e migracao
   nova em `api/sql/migracoes/`, com o numero que o contrato da fase der.
6. **Numero de comportamento tem casa:** as constantes do design §9.
7. **Sem marca do Google:** nada de logo, nome ou fonte proprietaria.

## Verificacao

Antes de qualquer commit, sempre, e nunca as duas suites ao mesmo tempo na
mesma copia do repositorio (cada vaga do plano tem banco e portas proprios, e
as suites de vagas diferentes podem rodar juntas):

```powershell
pnpm -C api check:static
pnpm -C api test
pnpm -C app typecheck
pnpm -C app lint
pnpm -C app test:e2e <specs da mudanca>
```

Os **specs da mudanca** sao os que ela criou ou alterou, os que importam um
arquivo de `app/spec/e2e/suporte/` que ela alterou e os que exercitam a tela,
o fluxo ou a rota da API que ela alterou. Na duvida, o spec entra. Mudanca so
em documento nao tem spec.

A **suite completa** (`pnpm -C app test:e2e`, sem filtro) roda so:

- na fase de entrega de cada versao (a ultima do plano), sobre o codigo final;
- quando a mudanca alterou a massa compartilhada de um jeito que outros specs
  veem (linha nova ou mudada numa tabela que ja existia, em `api/sql/teste/`)
  ou o setup do E2E (`app/spec/setup/`, `playwright.config.ts`).

O `test:e2e` repete uma vez o teste que falhou (`--retries=1`): o que passa
na repeticao sai como `flaky` e se registra; nao e motivo para rodar de novo.
Um spec so, sem repeticao:
`pnpm -C app exec playwright test spec/e2e/<nome>.spec.ts --project=chromium`.
No plano, quem roda o que esta nos protocolos de `.claude/agents/`.

## Git

- Na `main`, um commit por fase concluida, mensagem em portugues com prefixo
  `fase NN:`, e push para `origin` depois de cada um.
- Cada fase em paralelo commita no branch `fase/NN-nome` da sua vaga. So o
  coordenador leva esse commit para a `main` (rebase e fast-forward, uma fase
  por vez) e da push.
- Nunca commitar com verificacao falhando, nem `.env`, `node_modules`, `dist`
  ou `app/prints/`.
