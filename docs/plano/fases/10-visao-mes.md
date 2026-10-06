# Fase 10 — Visão Mês 🖼️

- **Depende de:** 09 · **Prints:** `escuro-mes`, `claro-mes`,
  `escuro-mes-mais`
- **Orçamento:** ~140k · **Modelo:** opus
- **Entrega:** a visão Mês mostra as tarefas de cada dia como no Google, com
  "+N mais" quando não cabem

## Objetivo

A grade mensal. Ela reaproveita a entidade e o serviço da fase 09. O ponto
delicado é o "+N mais": quantas tarefas cabem depende da altura da célula,
que depende da janela e de o mês ter 5 ou 6 semanas. O Google calcula isso ao
vivo, e aqui também.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `separacao-dominio-ui/SKILL.md`,
  `testes-automatizados-frontend/SKILL.md`
- `docs/plano/handoffs/08-login-casca.md` e `09-visoes-dia-semana.md`
- `docs/design.md` seções **5.4** e **6**
- os prints listados no topo

## Você possui

A feature da grade mensal, a rota Mês, `app/spec/e2e/**`,
`app/spec/prints/**`, `api/sql/teste/` (só para pôr um dia cheio, se a massa
não tiver)

## Tarefas

1. **Grade:**
   - 5 ou 6 semanas, começando no domingo, com cabeçalho DOM … SÁB;
   - dias dos meses vizinhos esmaecidos e hoje destacado, como nos prints;
   - o número do dia leva à visão Dia.
2. **Tarefas na célula:** primeiro as sem hora, depois por hora (a ordem que
   a API já manda), em linha única. As com hora mostram a hora antes do
   título, como no Google. As concluídas aparecem riscadas.
3. **"+N mais":** calcule quantas linhas cabem pela altura real da célula
   (com `ResizeObserver`), mostre as que cabem e "+N mais". O clique abre um
   popover com o dia inteiro, fiel ao `escuro-mes-mais`, que fecha com Esc e
   com clique fora.
4. **Carregamento:** o período carregado é a grade inteira (inclusive os dias
   vizinhos, que aparecem). Só a produtividade do mês se limita ao mês, e
   isso é da fase 11.
5. **E2E** com relógio fixo e a massa:
   - outubro de 2026 com 5 semanas (27/09 a 07/11, conferindo os vizinhos
     esmaecidos);
   - um mês de 6 semanas;
   - tarefas no dia certo, com hora e riscadas;
   - um dia cheio mostra "+N mais" com o N certo para a janela de 1440 × 900,
     e abre a lista completa;
   - mudar o tamanho da janela muda o N.
6. **Prints** do mês e do popover, nos dois temas. Compare e corrija.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam.
- Os prints batem com os de referência na grade, nos esmaecidos, nas linhas
  de tarefa e no popover.

## Fora de escopo

O % por dia (fase 11), clicar para criar (fase 12) e arrastar (fase 14).

## Handoff — registre

Como o N do "+N mais" é calculado, as medidas da célula, o page object do mês
e as diferenças aceitas.
