# Fase 25 — Término no popover, na página e nos detalhes

- **Depende de:** 24 (o fantasma da criação e a grade com duração)
- **Orçamento:** ~150k · **Modelo:** opus
- **Entrega:** a criação e a edição têm o término ao lado do início, com o
  padrão de 1 h e a duração que acompanha o início. Os detalhes mostram o
  intervalo, com "(dia seguinte)" quando ele atravessa a meia-noite.

## Objetivo

A API já aceita o término (fase 21) e a grade já o desenha (fase 24). Falta o
usuário escolhê-lo. O comportamento é o do Google: pôr o início leva o término
para 1 h depois, mudar o início leva o término junto, e o término se ajusta à
mão.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md`
- `docs/plano/v2/escopo.md` §3; `docs/plano/v2/decisoes.md` ("Início" e
  "Término", os campos num lugar só)
- `docs/plano/v2/handoffs/21-termino-api.md` e `24-grade-duracao.md`
- `docs/plano/v1/handoffs/12-criar-detalhes.md` e `13-edicao-repeticao.md`
  (as seções do formulário, das mudanças e do escopo)
- `docs/design.md` §5.5, §5.6 e §5.7
- O código: `app/src/features/criar-tarefa/**`,
  `app/src/features/editar-tarefa/**` (`model/formulario.ts`,
  `model/mudancas.ts`, `ui/_CamposQuando.tsx`, `ui/_useSalvarEdicao.ts`),
  `app/src/features/detalhes-tarefa/**` e `app/src/entities/tarefa/**`

## Você possui

`app/src/features/criar-tarefa/**`, `app/src/features/editar-tarefa/**`,
`app/src/features/detalhes-tarefa/**`, `app/src/entities/tarefa/**`, o
fantasma da criação em `app/src/features/grade-horarios/**`,
`app/spec/e2e/**`, e no `docs/design.md` os §5.5, §5.6 e §5.7.

## Tarefas

1. **O campo.** "Hora" vira **Início**, e ao lado vem **Término**, os dois
   `HH:mm`. Os dois somem com "Dia inteiro". O par nasce uma vez, em
   `entities/tarefa/ui` (ou no lugar que a FSD do projeto der para isso), e o
   popover e a página o usam (decisões da montagem). O que já é duplicado
   entre as duas features continua onde está.
2. **O comportamento:**
   - abrir a criação num horário (15:40 → 15:30) dá término 16:30;
   - tirar o "Dia inteiro" dá um início (o padrão de hoje) e o término 1 h
     depois;
   - mudar o início leva o término junto, mantendo a duração;
   - mudar o término muda só a duração;
   - término menor que o início mostra "(dia seguinte)" ao lado do campo;
   - término igual ao início não salva: Salvar fica desabilitado, e uma
     mensagem diz por quê.

   Nada disso é regra que grava: é o formulário. Quem decide o que vale é a
   API (422 de volta, se algo passar).
3. **O que vai para a API.** O `POST` leva `horaFim` sempre que há hora. O
   `PATCH` leva `hora` e `horaFim` juntos quando qualquer um dos dois mudou.
   Mudar só o término numa repetida oferece os três escopos, como a hora.
   "Mais opções" leva o término para a página.
4. **O fantasma da criação** acompanha o término digitado (handoff 24).
5. **Os detalhes:** "14:00 – 16:30" no lugar da hora; "23:00 – 07:00 (dia
   seguinte)" quando atravessa. Aberta pela parte da manhã, é a mesma tarefa,
   com o mesmo texto.
6. **A página de edição** abre com o término da ocorrência e o trata como a
   hora nos escopos e no "sair sem salvar".
7. **E2E:** o padrão de 1 h por cada entrada (grade e "Dia inteiro"); mudar o
   início leva o término; mudar o término; o "(dia seguinte)"; término igual
   ao início não salva; criar de 23:00 a 07:00 e ver as duas partes na grade;
   o texto dos detalhes; editar só o término de uma ocorrência com "Esta
   tarefa" e de uma série com "Todas"; "Mais opções" leva o término; o corpo
   do `POST` e do `PATCH` com o `proximoPatch` onde importa. Os page objects
   ganham o término. Os cenários que usavam o rótulo "Hora" passam a usar
   "Início", sem mudar o que afirmam.
8. **Design:** o §5.5 com o término no popover e "o clique cria do começo do
   trecho até 1 h depois"; o §5.6 com o intervalo; o §5.7 com o término na
   página e nos escopos.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam. `pnpm -C api check:static` e `pnpm -C api test` continuam passando.
- O par de campos existe uma vez só no código.

## Fora de escopo

- A categoria no formulário (fase 27).
- O desenho do bloco (fase 24).

## Handoff — registre

- Onde mora o par Início e Término, a sua API e o page object.
- O que o `POST` e o `PATCH` levam em cada caso.
- O texto dos detalhes e onde ele é formatado.
