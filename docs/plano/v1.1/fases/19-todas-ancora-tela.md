# Fase 19 — A página de edição mostra a regra que grava

- **Depende de:** 18
- **Orçamento:** ~150k · **Modelo:** opus
- **Entrega:** na página de edição, a repetição mostrada é a que "Esta e as
  seguintes" e "Todas as tarefas" gravam, inclusive quando a data muda numa
  série com regra própria. O arraste com "Todas" deixa a tarefa onde foi
  solta.

## Objetivo

A fase 18 fez "Todas" ancorar na ocorrência. Com isso, a regra que o usuário
muda numa ocorrência que não é a primeira ("Anual em 6 de outubro" na de
06/10) já é gravada como a tela mostra. Faltam duas coisas na tela:

1. **A regra própria da série** (a que não é atalho) fica parada quando a
   data muda: "Mensal no dia 6, 3 vezes" continua escrita assim com a de
   06/11 levada a 08/11. Mas "Esta e as seguintes" e "Todas" andam a regra
   com a data e gravam "dia 8". Ela passa a andar na tela, como o atalho já
   anda (design §5.7).
2. **O atalho com a mesma estrutura da série** não vai no `PATCH` quando a
   data muda. O caso que importa é "Todos os dias úteis". A API, sem ele,
   anda os dias da semana junto com a data. Ele passa a ir, e a API da 18 o
   grava como veio.

O resto é prova: E2E que conferem, depois de salvar, que o texto nos
detalhes e as ocorrências na grade são os que a página mostrou.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md`
- `docs/plano/v1.1/escopo.md` §2 e `docs/plano/v1.1/decisoes.md` (montagem)
- `docs/plano/v1.1/handoffs/18-todas-ancora-api.md`
- `docs/plano/v1/handoffs/13-edicao-repeticao.md`: as seções
  "`@/features/editar-tarefa`", "A função de atalhos" e "Page objects"
- `docs/design.md` §3, §3.1 (já reescrito pela 18) e §5.7
- O código que esta fase muda: `app/src/features/editar-tarefa/model/`
  (`escolha.ts`, `mudancas.ts`, `atalhos.ts`, `comparacao.ts`,
  `formulario.ts`) e `ui/_useSalvarEdicao.ts`
- `app/spec/e2e/editar-data-serie.spec.ts` (o molde dos cenários) e a massa
  das séries em `api/sql/teste/020-series.sql`

## Você possui

`app/src/features/editar-tarefa/**`, `app/spec/e2e/**`, `api/sql/teste/`
(só se faltar um caso na massa), a seção §5.7 do `docs/design.md`.

## Tarefas

1. **A regra própria anda com a data.** Quando o usuário muda a data de uma
   ocorrência cuja repetição é a regra própria da série (a escolha `fixa`
   com regra), a página mostra a regra como "Esta e as seguintes" e "Todas"
   a gravam: a regra da série andada *d* dias a partir da ocorrência, pelo
   mesmo cálculo do `deslocar` da API (handoff 18). Em resumo:
   - na semanal, cada dia da semana anda *d*;
   - na mensal no dia do mês e na anual, o dia e o mês vêm da data nova;
   - na mensal ordinal, o ordinal vem da data nova. "Na última" continua
     "na última" quando a data nova ainda é a última, e na quinta ocorrência
     o ordinal vira "na última";
   - o "Termina em" anda *d*, e o "após *N*" fica.

   *d* é o que a API vai medir: a data nova menos a data original quando o
   `PATCH` leva `data`, e 0 quando não leva. Numa ocorrência que já tinha
   sido movida com "Esta tarefa", a data original não é a mostrada. Voltar
   a data à de antes devolve o texto de antes: ele sai só da data, e não do
   caminho que ela fez.

   O `PATCH` de "seguintes" e "todas" não leva a regra nesse caso, porque a
   API a anda sozinha. Com "Esta tarefa", só a ocorrência muda, como já vale
   para o atalho. Mudar só a data continua oferecendo os três escopos.
2. **O atalho que acompanhou a data vai no `PATCH`.** Com "seguintes" e
   "todas", quando a data mudou, o `PATCH` leva a regra do atalho na data
   nova, mesmo com a estrutura da série ("Todos os dias úteis"). A API da 18
   a grava como veio. Com "Esta tarefa", nunca. Sem mudar a data, nada muda
   ("igual à da série" continua não indo).
3. **A regra mudada pelo usuário numa ocorrência que não é a primeira**, com
   "Todas", já vai no `PATCH`. Com a API da 18, a gravada é a mostrada. Não
   há código a mudar, só E2E.
4. **E2E.** A prova é sempre o que fica depois de salvar: o texto da
   repetição nos detalhes e as ocorrências na grade, iguais aos que a página
   mostrou. O corpo do `PATCH` é conferido com o `proximoPatch` onde ele
   importa.
   - **Regra mudada, com "Todas", numa ocorrência que não é a primeira** de
     uma série que começou antes:
     - "Anual em 6 de outubro";
     - "Mensal na primeira terça-feira" (ocorrências em 06/10 e 03/11);
     - o Personalizar "Mensal no dia 6";
     - o Personalizar "A cada 2 dias", em que a ocorrência editada continua
       na grade.
   - **Regra própria com a data mudada:**
     - "Mensal no dia 6, 3 vezes" (ou com "até"), na de 06/11 levada a
       08/11: a página mostra "Mensal no dia 8, 3 vezes", e com "Todas" os
       detalhes mostram o mesmo. Com "Esta tarefa", só essa ocorrência anda,
       e a série continua "dia 6";
     - uma semanal (seg, qua e sex) com a data +1: a página mostra (ter, qui
       e sáb), e "Esta e as seguintes" grava isso;
     - ir e voltar na data devolve o texto original.
   - **"Todos os dias úteis" com a data mudada e "Todas":** o `PATCH` leva a
     regra, e a série continua de segunda a sexta.
   - **Arrastar com "Todas" numa mensal:** a tarefa fica onde foi solta. Por
     exemplo, na mensal no dia 15, a de 15/11 arrastada para 05/12 fica em
     05/12, e não em 04/12.
   - Os E2E que já existem continuam passando. Um cenário que afirme o
     comportamento antigo (o texto da regra própria parado com a data
     mudada, ou um E2E que o handoff 18 apontar) afirma o que o usuário
     mudou. Troque a expectativa com um comentário que cite esta fase, e
     liste o cenário no handoff. Nenhum cenário é apagado.
5. **Design §5.7:** a regra com que a tarefa abriu, quando não é atalho,
   passa a andar com a data, como a API a anda. E entra a frase que
   amarra tudo: "A repetição mostrada é a que 'Esta e as seguintes' e
   'Todas as tarefas' gravam; com 'Esta tarefa', só a ocorrência muda".
   Com uma ressalva: em "Esta e as seguintes", o "após *N*" da regra
   própria conta as ocorrências que faltavam (fase 05), e não *N* de novo.
   *(Emenda depois da fase 18.)*

**A ocorrência pode sumir ao salvar.** O handoff 18 mostra casos em que a
ocorrência editada ou arrastada com "Todas" some, porque o "após *N*" ou o
`em` termina a série antes dela (seção "A ocorrência pode sumir depois de
salvar"). A tela não supõe que ela continua existindo depois de salvar.
*(Emenda depois da fase 18.)*

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada. A regra própria com a
  data mudada falha contra o código de hoje pelo texto ("dia 6" no lugar de
  "dia 8"). Os dias úteis falham pela série gravada. A regra mudada com
  "Todas" e o arraste da mensal já passam com a 18 integrada, e o vermelho
  deles é uma mutação. Por exemplo, a API com o `editarTodas` antigo ou o
  `PATCH` sem a `repeticao`. Registre-a e desfaça.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam. `pnpm -C api check:static` e `pnpm -C api test` continuam passando.
- Nenhuma expansão de repetição no app. Andar a regra própria com a data é
  apresentação, como o atalho que acompanha a data. Quem prova que ela é a
  gravada é o E2E, pelos detalhes depois de salvar.

## Fora de escopo

- A ocorrência movida com "Esta tarefa" que ganha regra nova, ou um atalho
  de mesma estrutura e outro sentido; a página aberta pelo endereço numa
  ocorrência movida (pendências da fase 13).
- O `beforeunload` e a duplicação com a `criar-tarefa`.
- A API (fase 18).

## Handoff — registre

- Onde mora o cálculo da regra andada e a sua tabela (entrada → texto),
  conferida contra a da API no handoff 18.
- O que o `PATCH` leva em cada caso (escopo × data mudada × tipo de
  escolha).
- Os cenários novos e os que tiveram a expectativa trocada.
