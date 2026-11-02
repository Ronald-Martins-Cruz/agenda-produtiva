# Fase 61 — Jornada de ponta a ponta e entrega

- **Depende de:** 58, 59 e 60
- **Orçamento:** ~150k · **Modelo:** opus
- **Entrega:** a jornada E2E da v3.2, do planejar ao cumprir uma meta, no
  computador e no celular; o `docs/design.md` conferido e completo; o
  `README.md` e o `CLAUDE.md` com as cinco telas, o tempo realizado e as
  metas; a suíte completa verde; a tag `v3.2` fica com o coordenador.

## Objetivo

Provar que a v3.2 funciona de ponta a ponta e deixar a documentação
descrevendo o sistema como ele ficou.

## Leia

- `CLAUDE.md`, `README.md`
- `docs/plano/v3.2/escopo.md` (todo); `docs/plano/v3.2/decisoes.md`
- Os handoffs da versão (`docs/plano/v3.2/handoffs/53-…` a `60-…`)
- `docs/plano/v3.1/fases/52-entrega.md` e o handoff dela (o molde)
- `docs/design.md` (todo: cada fase reescreveu as seções que mudou)
- As pendências abertas no `ESTADO.md` da v3.2

## Você possui

- `app/spec/e2e/jornada-metas.spec.ts` (novo)
- `docs/design.md` (conferir e completar)
- `README.md` e `CLAUDE.md` (o resumo do sistema e a versão)
- os comentários que ainda falem em "quatro telas" ou que contem os usuários
  da massa
- `docs/plano/v3.2/handoffs/61-entrega.md`

## A regra

1. **A jornada** (`jornada-metas.spec.ts`), com o usuário da massa sem tarefa
   nenhuma, como as outras jornadas (design §10):
   - criar uma meta semanal "3 vezes" numa subcategoria e uma de horas na
     categoria;
   - planejar a semana: tarefas com hora e uma de dia inteiro com 2 h; o
     painel "Metas da semana" mostra 0 de 3;
   - concluir pelo ícone, corrigir o tempo de uma para menos nos detalhes
     ("Feito em"), e ver a produtividade com uma casa ("x,y de z pontos") e a
     meta de vezes contar a feita em menos tempo;
   - desfazer a correção pelo aviso;
   - chegar a 3 vezes: o ✓ no painel e na tela Metas;
   - na Análise, em Horas, o concluído com o realizado;
   - mudar o valor da semanal e ver o histórico com o valor antigo;
   - encerrar e excluir uma meta;
   - no celular (o Pixel 7 de `suporte/celular.ts`, num `describe`): a tela
     Metas, o "Feito em" na folha dos detalhes e o painel na folha da gaveta.
2. **O `docs/design.md`:** confira que descreve tudo o que a versão fez, sem
   renumerar: §1 (as cinco telas, o tempo realizado, as metas), §2 (a
   duração da de dia inteiro, o tempo realizado), §3.1 (a duração e o tempo
   nos escopos), §4.1 (o concluído proporcional e os milésimos), §4.3, §4.4
   (as horas realizadas, o "fora" sem duração), §4.5 (as metas), §5.2 (a
   quinta tela), §5.3, §5.5 a §5.7, §5.9, §5.11, §5.13 (o Agendar com
   duração), §5.14 (Metas), §8.3 (`duracao_minutos`, `minutos_realizados`,
   `meta`, `meta_valor`, as migrações 012 a 014), §8.4 (as rotas novas), §9
   (as constantes novas), §10 (a massa `080-metas.sql`, a jornada nova) e
   §11, com o registro da v3.2 (as decisões do escopo §9). Em §12, tire o que
   a v3.2 fez e ponha o que o escopo §7 deixou para depois.
3. **O `README.md` e o `CLAUDE.md`:** o resumo do sistema com o tempo
   realizado e as metas, e "as cinco telas (Agenda, Backlog, Metas, Análise e
   Categorias)". No `CLAUDE.md`, a versão atual passa a "v3.2 concluída, tag
   `v3.2`", no molde de como a v3.1 ficou.
4. **As mudanças sem plano:** a 10 e a 11 passam a "feita na v3.2", no
   `README.md` da pasta e no cabeçalho de cada uma.
5. **A verificação completa,** uma suíte por vez:
   `pnpm -C api check:static`, `pnpm -C api test`, `pnpm -C app typecheck`,
   `pnpm -C app lint` e `pnpm -C app test:e2e`, sem filtro.

## Cenários mínimos de teste (Playwright E2E)

1. A jornada inteira, no computador e no celular.
2. A suíte inteira, sem regressão nas jornadas das versões anteriores.

## Não faça

- Não deixe o `design.md` dizendo algo diferente do que o sistema faz.
- Não crie a tag: ela é do coordenador, ao fechar a versão.
