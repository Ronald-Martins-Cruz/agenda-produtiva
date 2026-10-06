# Fase 14 — Arrastar e soltar 🖼️

- **Depende de:** 01, 13 · **Prints:** `escuro-arrastando`, `escuro-escopo`
- **Orçamento:** ~160k · **Modelo:** opus
- **Entrega:** você arrasta uma tarefa para outro dia ou horário nas três
  visões, e a repetida pergunta o escopo

## Objetivo

Mover sem abrir formulário. A abordagem (biblioteca ou Pointer Events
próprios), o limiar entre clique e arraste e o helper de teste já foram
decididos e provados na fase 01. Esta fase os aplica ao produto. Mover é o
`PATCH` de data e hora da fase 05: o app não calcula o resultado de "todas",
só manda.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `separacao-dominio-ui/SKILL.md`,
  `testes-automatizados-frontend/SKILL.md`
- `docs/plano/handoffs/01-riscos.md` seção **A** (abordagem, limiar, helper)
- `docs/plano/handoffs/05-repetidas-escopos.md` (mover)
- `docs/plano/handoffs/09-visoes-dia-semana.md`, `10-visao-mes.md` e
  `12-criar-detalhes.md`
- `docs/design.md` seção **5.8**
- os prints listados no topo

## Você possui

A feature de mover, os encaixes nas grades das fases 09 e 10,
`app/package.json` (se a 01 escolheu biblioteca), `app/spec/e2e/**`,
`app/spec/prints/**`

## Tarefas

1. **Dia e Semana:**
   - arrastar muda o dia (coluna) e a hora, em passos de
     `PASSO_ARRASTE_MINUTOS`;
   - para a faixa "dia inteiro" tira a hora; da faixa para a grade, põe a
     hora;
   - durante o arraste, o bloco segue o ponteiro com a aparência do
     `escuro-arrastando` e mostra a hora de destino.
2. **Mês:** arrastar de uma célula para outra muda o dia e mantém a hora. Isso
   vale também para a tarefa dentro do popover "+N mais".
3. **Clique × arraste:** abaixo do limiar da fase 01, é clique e abre os
   detalhes. Esc durante o arraste cancela.
4. **Repetida:** ao soltar, o diálogo de escopo. "Cancelado" devolve o bloco
   ao lugar de origem, sem chamar a API.
5. **Atualização otimista:** o bloco fica no destino na hora. Se a API falhar,
   volta e mostra o erro. Depois do sucesso, chama o ponto único de recarregar
   (grade e produtividade) e guarda o `alteracaoId`.
6. **E2E** com o helper da fase 01:
   - mover uma avulsa de dia e de hora na semana, conferindo a hora exata;
   - para a faixa e de volta;
   - no mês;
   - clique simples abre os detalhes;
   - mover uma ocorrência de uma diária com cada escopo, conferindo as
     ocorrências vizinhas;
   - cancelar o escopo devolve o bloco;
   - mover uma tarefa concluída de hoje para amanhã muda a produtividade do
     dia.
7. **Prints** do meio do arraste e do resultado, nos dois temas.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam, e o spec de arraste passa 5 vezes seguidas (sem instabilidade).
- Nenhum `waitForTimeout` nos specs de arraste.

## Fora de escopo

O aviso de desfazer (fase 15).

## Handoff — registre

A abordagem final, o limiar, o helper `arrastar`, como a hora de destino é
calculada a partir do ponteiro, e as diferenças aceitas.
