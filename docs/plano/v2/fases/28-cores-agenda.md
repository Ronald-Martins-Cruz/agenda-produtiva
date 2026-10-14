# Fase 28 — A cor da categoria na agenda

- **Depende de:** 22 (o `categoriaId` nas ocorrências), 25 (os detalhes com o
  intervalo), 26 (a entidade e a paleta)
- **Orçamento:** ~130k · **Modelo:** opus
- **Entrega:** cada tarefa aparece na agenda com a cor da categoria dela, nas
  visões Dia, Semana e Mês, e os detalhes dizem a categoria.

## Objetivo

A cor da categoria pinta os blocos da agenda (escopo §1, decisão 7). É o que
faz a agenda mostrar, de relance, no que o tempo vai. A subcategoria usa a cor
da categoria.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md`, `tailwind-design-system/SKILL.md`
- `docs/plano/v2/escopo.md` §1; `docs/plano/v2/decisoes.md` (o fantasma
  neutro)
- `docs/plano/v2/handoffs/22-categoria-na-tarefa-api.md`, `24-grade-duracao.md`,
  `25-termino-tela.md` e `26-tela-categorias.md`
- `docs/plano/v1.1/handoffs/17-virada-do-dia.md`, só o revisor sobre o
  `_PopoverDia.tsx`
- `docs/design.md` §5.3, §5.4, §5.6 e §6
- O código: `app/src/features/grade-horarios/ui/**`,
  `app/src/features/grade-mensal/ui/**`, `app/src/features/mover-tarefa/ui/**`
  e `app/src/features/detalhes-tarefa/ui/**`; `app/spec/e2e/suporte/cor.ts`

## Você possui

`app/src/features/grade-horarios/**`, `app/src/features/grade-mensal/**`,
`app/src/features/mover-tarefa/**`, `app/src/features/detalhes-tarefa/**`,
`app/src/entities/ocorrencia/**`, `app/src/entities/categoria/**` (só se
faltar algo), `app/spec/e2e/**`, e no `docs/design.md` os §5.3, §5.4, §5.6 e
§6.

## Tarefas

1. **A cor nos blocos**, pela busca por id da entidade (handoff 26):
   - Dia e Semana: o bloco com hora e a tarefa da faixa "dia inteiro", com o
     fundo da cor e o texto em contraste; as duas partes da meia-noite;
   - Mês e o popover do "+N mais": a tarefa de dia inteiro com o fundo da cor;
     a com hora com um ponto da cor antes da hora, como o Google;
   - o bloco que anda no arraste, com a cor da tarefa;
   - a concluída continua riscada, com a cor esmaecida, nos dois temas;
   - enquanto o tipo do `categoriaId` ainda for nulo (antes da fase 27), a
     tarefa sem categoria fica com a cor neutra de hoje. É só para o tipo: a
     massa não tem tarefa sem categoria desde a fase 22, e não há E2E disso.
     Se a 27 já estiver na `main`, o tipo não é nulo e o ramo não existe. O
     fantasma da criação fica neutro (decisões da montagem).
2. **Os detalhes** ganham uma linha com o quadradinho da cor e o caminho
   ("Saúde › Sono"; só "Saúde" para a tarefa direto na categoria). A
   categoria arquivada aparece com o nome dela, sem marca.
3. **A recarga:** trocar a cor ou renomear na tela Categorias e voltar à
   agenda mostra a cor e o nome novos (o provedor da 26 recarrega).
4. **A pendência da fase 17:** o número de hoje no `_PopoverDia.tsx` ganha
   `aria-current="date"`, como as outras marcas de hoje, e um cenário na
   `virada-do-dia.spec.ts`.
5. **E2E:** a cor de uma tarefa da massa em cada lugar da tarefa 1, nos dois
   temas, pelo `cor.ts` (a categoria e a subcategoria, que usa a cor do pai);
   a concluída esmaecida; o caminho nos detalhes; trocar a cor na tela
   Categorias e ver a agenda mudar.
6. **Design:** no §5.3 e no §5.4, a cor dos blocos; no §5.6, a linha da
   categoria nos detalhes; no §6, o uso da cor na agenda (contraste e a
   concluída).

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam. `pnpm -C api check:static` e `pnpm -C api test` continuam passando.
- A cor sai sempre da entidade de categorias, num ponto só, e nunca de uma
  tabela própria na feature.

## Fora de escopo

- A cor nas pizzas e nas barras (fase 31).
- A cor do fantasma da criação.

## Handoff — registre

- Como um bloco acha a cor (o caminho do `categoriaId` até o token).
- A concluída e a sem categoria: que tokens usam.
- Os cenários novos.
