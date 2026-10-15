# Fase 34 — "Não fiz" na tela

- **Depende de:** 33 (a rota e o `naoFeita` nas ocorrências)
- **Orçamento:** ~140k · **Modelo:** opus
- **Entrega:** os detalhes ganham "Não fiz". A tarefa marcada aparece em
  contorno no Dia, na Semana e no Mês, e o desfazer cobre a ação.

## Objetivo

A API já grava e conta o "Não fiz" (fase 33). Esta fase o põe na tela: a ação
nos detalhes, a aparência que separa a "Não fiz" da pendente e da concluída,
e o aviso de desfazer (escopo §1).

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md` e `tailwind-design-system/SKILL.md`
- `docs/plano/v2.1/escopo.md` §1; `docs/plano/v2.1/decisoes.md` (a
  aparência e os textos do "Não fiz")
- `docs/plano/v2.1/handoffs/33-nao-fiz-api.md`
- `docs/plano/v2/handoffs/28-cores-agenda.md` (como o bloco acha a cor; a
  concluída) e `24-grade-duracao.md` (as duas partes da meia-noite)
- `docs/plano/v1/handoffs/15-desfazer-tela.md` (o aviso)
- `docs/design.md` §5.3, §5.4, §5.6, §5.9 e §6
- O código: `app/src/features/detalhes-tarefa/**`,
  `app/src/features/grade-horarios/ui/**`, `app/src/features/grade-mensal/ui/**`,
  `app/src/features/desfazer-tarefa/**`, `app/src/entities/ocorrencia/**` e
  `app/src/entities/alteracao/**`; `app/spec/e2e/suporte/cor.ts`

## Você possui

`app/src/features/detalhes-tarefa/**`, `app/src/features/grade-horarios/**`,
`app/src/features/grade-mensal/**`, `app/src/features/mover-tarefa/**` (só a
aparência do bloco que anda), `app/src/features/desfazer-tarefa/**`,
`app/src/entities/ocorrencia/**`, `app/src/entities/alteracao/**`,
`app/src/entities/tarefa/**` (só a chamada da rota, se ela morar lá),
`app/spec/e2e/**`. No `docs/design.md`, os §5.3, §5.4, §5.6, §5.9 e §6.
Também, só pela tarefa 8, `app/src/features/analise/ui/_textosDaAnalise.ts`,
o comentário de `app/src/entities/analise/model/NumerosDaAnalise.ts` e o
hover do cumprimento no §5.11 do design. *(Emenda depois da fase 33.)*

## Tarefas

1. **A ocorrência ganha `naoFeita`** (`entities/ocorrencia`).
2. **Os detalhes:**
   - a pendente e a concluída têm o botão **"Não fiz"**, ao lado do botão da
     conclusão ("Marcar como concluída" ou "Marcar como não concluída");
   - a "Não fiz" diz que é "Não fiz", com o ✕, e tem **"Desmarcar 'Não
     fiz'"** e "Marcar como concluída";
   - o quadradinho ao lado do título fica vazado na "Não fiz";
   - na repetida, a ação vale só para a ocorrência, sem perguntar o escopo.
3. **A aparência em contorno**, sem riscado, com a cor pela busca por id da
   entidade de categorias (handoff 28):
   - no Dia e na Semana, o bloco com hora, as duas partes da meia-noite e a
     tarefa da faixa "dia inteiro": fundo vazio (a superfície onde está),
     borda na cor da categoria e ✕ antes do título;
   - no Mês e no popover do "+N mais": a sem hora em contorno; a com hora com
     um ponto vazado no lugar do cheio, e o ✕ antes do título;
   - o bloco que anda no arraste mantém o contorno;
   - o texto e o ✕ na cor de texto do tema, com contraste de 4,5:1 ou mais
     sobre a superfície, nos dois temas (decisões da montagem);
   - antes de as categorias chegarem, a borda fica na cor neutra (`--tarefa`).
4. **O desfazer:** marcar mostra "Tarefa marcada como não feita · Desfazer",
   e desmarcar mostra "Tarefa marcada como pendente · Desfazer". Concluir uma
   "Não fiz" mostra o aviso da conclusão.
5. **A produtividade atualiza na hora,** como depois de concluir: o
   indicador, o painel, o % por dia e a pizza da gaveta.
6. **E2E:**
   - marcar uma pendente de hoje e ver o contorno no Dia, na Semana e no Mês,
     nos dois temas, pelo `cor.ts`: a borda na cor, o fundo vazio, o ✕ e o
     texto sem riscado;
   - a futura do exemplo do design §4.1 (a F, quinta 08/10/2026, peso 10)
     marcada "Não fiz" leva o indicador da semana de 78% a 54%;
   - desmarcar volta à pendente; concluir a "Não fiz" a deixa riscada; o
     desfazer devolve o estado de antes;
   - numa repetida, só a ocorrência muda;
   - o contraste do texto da "Não fiz", como o teste de contraste da fase 26.
7. **Design:** no §5.3 e no §5.4, o contorno; no §5.6, a ação e os textos;
   no §5.9, o "Não fiz" entre as ações com desfazer; no §6, o contorno e o
   contraste do texto.
8. **O hover do cumprimento na Análise** diz o que conta, e desde a fase 33
   a futura "Não fiz" conta. O texto passa de "O concluído sobre o que conta:
   só as que já venceram e as futuras já concluídas." para "O concluído sobre
   o que conta: só as que já venceram e as futuras já concluídas ou marcadas
   'Não fiz'.", em `_textosDaAnalise.ts`, nos dois testes de
   `analise.spec.ts` que o conferem e no §5.11 do design. Corrija também o
   comentário de `NumerosDaAnalise.ts` que repete a regra antiga. Os números
   da Análise não mudam no app: vêm da API. *(Emenda depois da fase 33.)*

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam. `pnpm -C api check:static` e `pnpm -C api test` continuam passando.
- A cor sai da entidade de categorias, num ponto só, como na fase 28.
- Nenhuma conta de produtividade no app: os números vêm da API.

## Fora de escopo

- O "Não fiz" na Análise, que não muda (decisão 5), fora o texto do hover
  do cumprimento (tarefa 8).
- Avisar ao mover ou excluir uma atrasada (decisão 4).
- A carga no cabeçalho (fase 36).

## Handoff — registre

- Onde a ação mora e como chega à API.
- Como cada lugar da tarefa desenha o contorno, e os tokens que usa.
- Os cenários novos.
