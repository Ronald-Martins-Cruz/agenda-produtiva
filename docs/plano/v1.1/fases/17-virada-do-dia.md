# Fase 17 — Virada do dia com a agenda aberta

- **Depende de:** — (a v1 está na `main`)
- **Orçamento:** ~110k · **Modelo:** opus
- **Entrega:** a agenda aberta de um dia para o outro mostra o dia novo como
  hoje sem recarregar. Mudam o destaque, a produtividade e o "Hoje".

## Objetivo

`RotaAgenda` lê `hoje()` uma vez por render e passa esse valor para a casca,
as grades, a produtividade e os detalhes. Nada faz a rota desenhar de novo
quando a data do relógio muda. Por isso, quem deixa a agenda aberta de um dia
para o outro vê o dia de ontem como hoje até navegar ou recarregar. A linha da
hora é a exceção: ela lê o próprio relógio a cada minuto (`useAgora`, fase 09).
A v2 depende disso: a Análise, a pizza do planejado e as tarefas que
atravessam a meia-noite usam "hoje".

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`,
  `playwright-page-object-model/SKILL.md`
- `docs/plano/v1.1/escopo.md` §1 e `docs/plano/v1.1/decisoes.md` (montagem)
- `docs/plano/v1/handoffs/09-visoes-dia-semana.md`, seção "Decisões que
  tomei" (a linha que lê o próprio relógio)
- `docs/plano/v1/handoffs/11-produtividade-tela.md`, seção de contratos (o
  provedor da produtividade e o que ele consulta)
- `docs/design.md` §4.1, §4.3, §5.2 e §5.3
- O código que esta fase muda: `app/src/routes/agenda/RotaAgenda.tsx`,
  `RotaRaiz.tsx` e `_ProvedorProdutividadeDaRota.tsx`,
  `app/src/entities/produtividade/ui/ProvedorProdutividade.tsx`,
  `app/src/features/grade-horarios/ui/_useAgora.ts` e `agora()`/`hoje()` em
  `app/src/shared/lib/data-civil/DataCivil.ts`
- `app/spec/e2e/suporte/relogio.ts` (o relógio fixo e o que anda com ele) e a
  massa em `api/sql/teste/010-tarefas.sql`, bloco 1

## Você possui

`app/src/routes/agenda/**`, `app/src/shared/hooks/**` (vazio hoje),
`app/src/features/grade-horarios/ui/_useAgora.ts` (se a fonte for unificada),
`app/spec/e2e/**`, a seção §4.3 do `docs/design.md`.

Fora disso, só a mudança mínima, registrada no handoff. Por exemplo: um
componente da casca que precise receber o "hoje" de outro jeito.

## Tarefas

1. **Comportamento.** Com a agenda aberta, a data do relógio do navegador
   pode mudar à meia-noite ou porque a máquina voltou da suspensão num dia
   novo. Em até um minuto, sem ação do usuário:
   - **o destaque de hoje** passa para o dia novo em todos os lugares: o
     cabeçalho das colunas (Dia e Semana), o minicalendário, o número do dia
     no Mês e no popover do "+N mais" e o seletor de data da calculadora;
   - **a produtividade** é consultada de novo com o hoje novo: o indicador do
     cabeçalho, o painel, o % por dia nas grades e o resultado da calculadora,
     se houver um período nela. Um dia que passou a contar ganha o seu %;
   - **o "Hoje"** (o destino e o `title`) leva ao dia novo, e a raiz `/` e a
     rota sem data também;
   - **os detalhes** usam o hoje novo no texto da data (o ano aparece só
     quando não é o de hoje);
   - **a visão exibida não muda sozinha.** A URL fica onde está (decisão da
     montagem). Quem olha a semana que acabou continua nela, sem destaque.
2. **Um relógio só.** A linha da hora e o "hoje" da rota mudam no mesmo
   instante, vindos da mesma fonte, relida a cada minuto. Pode ser o
   `useAgora` levado para `shared/hooks`, com a grade e a rota usando o
   mesmo hook. Quando a página volta a ficar visível (`visibilitychange`), o
   relógio é relido na hora, sem esperar o minuto. A cadência fica numa
   constante com nome. Se ela for para `shared/config/constantes.ts`, entra
   também no design §9.
3. **Nada a mais é recarregado.** As ocorrências não mudam com a data e não
   são buscadas de novo. Só a produtividade é consultada de novo, porque o
   `hoje` está na consulta dela. Confira que o provedor dela reconsulta
   quando o `hoje` muda. Se não reconsultar, essa é a mudança mínima em
   `entities/produtividade`.
4. **E2E** (spec novo, por exemplo `virada-do-dia.spec.ts`). O relógio é o
   do `fixarRelogio`, parado; anda com `page.clock.runFor` ou
   `fastForward`:
   - **meia-noite no meio da semana:** quarta, 07/10/2026, 23:59:30, na
     semana de 04 a 10/10. O destaque está na quarta, e a produtividade é a
     do exemplo do design §4.1 com a E já vencida (pela massa do bloco 1,
     18 de 23, 78%; confira com as séries da massa). Depois de passar da
     meia-noite, o destaque fica na quinta. A F (quinta, peso 10, pendente)
     passa a contar (pelo bloco 1, 18 de 33, 54%), e a quinta ganha o seu %.
     O "Hoje" aponta a quinta;
   - **meia-noite que vira a semana:** sábado, 10/10, 23:59:30. A semana de
     04 a 10/10 continua na tela, sem destaque. O "Hoje" leva a
     `/semana/2026/10/11`, com o destaque no domingo;
   - **Mês e minicalendário:** o destaque da célula e o do minicalendário
     passam para o dia novo;
   - **a máquina dormiu:** o relógio pula horas de uma vez, até a manhã
     seguinte, e a tela acompanha. Sem esperar mais um minuto quando a
     página volta a ficar visível;
   - **a calculadora** com um período que inclui o dia novo recalcula.
5. **Design:** no §4.3, "Tudo atualiza na hora" passa a incluir a virada do
   dia com a agenda aberta: o hoje muda sozinho, e a visão exibida fica onde
   está.

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada. Cada cenário do E2E
  falha contra o código de hoje porque o destaque e a produtividade ficam no
  dia anterior, e não por timeout de infraestrutura.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam. `pnpm -C api check:static` e `pnpm -C api test` continuam passando
  (a API não muda).
- Nenhum `new Date()` novo fora de `agora()`. "Hoje" continua vindo só do
  navegador.

## Fora de escopo

- Mudar a visão ou a URL sozinho na virada.
- Recarregar as ocorrências.
- A linha da hora, que já anda (só a fonte dela pode ser unificada).
- A página de edição (o início padrão da tarefa nova já lê o relógio na
  hora) e as pendências de falha de carga sem aviso.

## Handoff — registre

O hook do relógio (nome, onde mora, cadência e o que o `visibilitychange`
faz), quem passou a usá-lo, como a produtividade reconsulta e o cenário de
"a máquina dormiu" (o que o Playwright faz com os timers num salto). A v2
vai usar o mesmo hook na Análise.
