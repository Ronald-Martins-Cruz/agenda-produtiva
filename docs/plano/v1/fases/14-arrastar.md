# Fase 14 — Arrastar e soltar

- **Depende de:** 01, 05, 12 (independe da 13 e roda ao lado dela)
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
- `docs/plano/v1/handoffs/01-riscos.md` seção **A** (abordagem, limiar, helper)
- `docs/plano/v1/handoffs/05-repetidas-escopos.md` (mover)
- `docs/plano/v1/handoffs/09-visoes-dia-semana.md`, `10-visao-mes.md` e
  `12-criar-detalhes.md`
- `docs/design.md` seção **5.8**

## Você possui

A feature de mover, os encaixes nas grades das fases 09 e 10,
`app/src/shared/config/constantes.ts` (`LIMIAR_ARRASTE_PX`),
`app/spec/e2e/**` *(Emenda depois da fase 01: a 01 escolheu Pointer Events
próprios, então nenhuma dependência nova.)*

## Decidido na fase 01

*(Emenda depois da fase 01, com o que a revisão dela corrigiu no handoff.)*

- **Abordagem:** Pointer Events próprios, sem biblioteca. O
  `spikes/app/src/routes/__spike/arraste/Ponteiro.tsx` é a referência: o
  arraste só começa depois de `LIMIAR_ARRASTE_PX` (5), um fantasma
  `position: fixed` num portal segue o ponteiro com `pointer-events: none`,
  e o alvo sai de `document.elementFromPoint(x, y)?.closest(...)` no
  `pointerup`.
- **Hora de destino** (design §5.8), medida no `pointerup`:
  - grade → grade: o trecho de 15 min sob o **topo do fantasma**,
    `round((clientY − pega − topoDaColuna) / pxPorPasso) ×
    PASSO_ARRASTE_MINUTOS`, com `topoDaColuna` do `getBoundingClientRect()`
    da coluna de destino naquele momento e `pega` a distância do ponteiro ao
    topo do bloco no `pointerdown`. **Não** use a fórmula relativa do spike
    (`original + round(ΔY / pxPorPasso) × 15`): ela erra quando a grade rola
    durante o arraste e não encaixa uma hora fora da grade;
  - faixa → grade: o trecho sob o ponteiro, `floor((clientY − topoDaColuna)
    / pxPorPasso) × PASSO_ARRASTE_MINUTOS`;
  - o resultado fica em `[00:00, 23:45]`; na faixa a hora vira nula; no mês
    muda a data e fica a hora;
  - soltar com o mesmo dia e a mesma hora de origem não chama a API.
- **Supressão do clique** depois de um arraste por `ref`, nunca por
  `setTimeout` (com o relógio pausado, ele não dispara e engole o próximo
  clique de verdade).
- **Helper de teste:** o `arrastar` do handoff 01, seção A, com o
  *hit-test*, no suporte dos specs. Com a pega e o destino no mesmo +4 px,
  o ponto de destino cai exatamente no trecho pedido.
- **Sem `waitForTimeout`:** para provar que o arraste não abriu os
  detalhes, `toHaveCount(0)` logo depois do assert de posição.
- **Não provado no spike** (cada um com teste aqui):
  - Esc cancela: `keydown` na `window` durante o arraste;
    `page.keyboard.press("Escape")` antes do `mouse.up`;
  - `pointercancel` desfaz o arraste como o Esc, para o fantasma não ficar
    preso (no spec, dispare o evento na `window` durante o arraste);
  - arrastar de dentro do popover "+N mais": aberto, ele pode cobrir a
    célula de destino no `elementFromPoint`, então feche-o (ou tire-o do
    caminho) quando o arraste começar;
  - rolagem automática durante o arraste: fora do spike; se for feita,
    anda com `runFor` sob o relógio pausado, e os alvos dos testes ficam
    visíveis.

## Tarefas

1. **Dia e Semana:**
   - arrastar muda o dia (coluna) e a hora, em passos de
     `PASSO_ARRASTE_MINUTOS`;
   - para a faixa "dia inteiro" tira a hora; da faixa para a grade, põe a
     hora;
   - durante o arraste, o bloco segue o ponteiro, como no Google, e mostra
     a hora de destino.
2. **Mês:** arrastar de uma célula para outra muda o dia e mantém a hora. Isso
   vale também para a tarefa dentro do popover "+N mais".
3. **Clique × arraste:** abaixo do limiar da fase 01, é clique e abre os
   detalhes. Esc durante o arraste cancela.
4. **Repetida:** ao soltar, o diálogo de escopo. "Cancelado" devolve o bloco
   ao lugar de origem, sem chamar a API.
   *(Emenda depois da fase 05.)* O `PATCH` leva `dataOriginal` (a data
   original da ocorrência, não a mostrada) e `data` com o dia de destino.
   A API anda a série por `data − dataOriginal`. Com "todas", a regra anda a
   partir do início da série, e na mensal, na anual e na semanal a cada *N*
   semanas que cruza o sábado a ocorrência arrastada pode não ficar no
   destino (design §3.1, handoff 05): a grade recarregada depois do sucesso
   manda, e a atualização otimista não pode ser conferida contra o
   destino. Os E2E de escopo usam a diária, em que o destino é exato.
5. **Atualização otimista:** o bloco fica no destino na hora. Se a API falhar,
   volta e mostra o erro. Depois do sucesso, chama o ponto único de recarregar
   (grade e produtividade) e guarda o `alteracaoId`.
6. **E2E** com o helper da fase 01:
   - mover uma avulsa de dia e de hora na semana, conferindo a hora exata;
   - uma tarefa fora da grade (10:07) cai no trecho de 15 min ao ser
     movida *(emenda depois da fase 01)*;
   - Esc durante o arraste devolve o bloco, sem chamar a API;
   - para a faixa e de volta;
   - no mês;
   - clique simples abre os detalhes;
   - mover uma ocorrência de uma diária com cada escopo, conferindo as
     ocorrências vizinhas;
   - cancelar o escopo devolve o bloco;
   - mover uma tarefa concluída de hoje para amanhã muda a produtividade do
     dia.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam, e o spec de arraste passa 5 vezes seguidas (sem instabilidade).
- Nenhum `waitForTimeout` nos specs de arraste.

## Fora de escopo

O aviso de desfazer (fase 15).

## Handoff — registre

A abordagem final, o limiar, o helper `arrastar`, como a hora de destino é
calculada a partir do ponteiro.
