# Fase 09 — Visões Dia e Semana

- **Depende de:** 04 (forma da ocorrência e massa), 08
- **Orçamento:** ~170k · **Modelo:** opus
- **Entrega:** as tarefas aparecem nas visões Dia e Semana como no Google: as
  sem hora na faixa do topo, as com hora no horário, lado a lado quando
  coincidem

## Objetivo

A grade de horários, que é a tela mais usada. O app só desenha o que a API
manda (`GET /ocorrencias`): não expande repetição nem decide nada de regra
(restrição do `CLAUDE.md`). O trabalho está no layout, porque a altura do
bloco, o lado a lado e a rolagem são o que faz parecer Google.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`
- `app/.agents/skills/fsd/SKILL.md`, `convencoes-implementacao/SKILL.md`,
  `separacao-dominio-ui/SKILL.md`, `testes-automatizados-frontend/SKILL.md`
- `docs/plano/v1/handoffs/08-login-casca.md`
- `docs/plano/v1/handoffs/02-tarefas-avulsas.md` e `04-repetidas-basico.md`
  (forma da ocorrência e massa)
- `docs/design.md` seções **5.3** e **6**

## Você possui

`app/src/entities/ocorrencia/**` (entidade + serviço), a feature da grade de
horários, as rotas Dia e Semana, `app/spec/e2e/**`,
`api/sql/teste/` (só se faltar um caso na massa)

## Tarefas

1. **Entidade `Ocorrencia`** (classe + `deObjeto`, pela skill) e o serviço
   que chama `GET /ocorrencias` do período visível. Recarrega ao navegar. Um
   ponto único de "recarregar", que as fases 11 a 15 vão chamar depois de
   cada alteração.
2. **Grade:**
   - colunas por dia (1 ou 7) e horas de 00 a 23 com as linhas do Google;
   - faixa "dia inteiro" no topo, que cresce com as tarefas e mostra "+N"
     quando o Google mostraria;
   - rolagem inicial perto da hora atual.
3. **Blocos:**
   - tarefa com hora num bloco de altura fixa, como no Google, com o ícone
     de tarefa, o título e a hora;
   - concluída riscada e esmaecida, como no Google;
   - várias tarefas no mesmo horário lado a lado, pelo algoritmo de colunas
     (a largura é dividida entre as que se sobrepõem);
   - texto longo cortado com reticências.
4. **Linha da hora atual** na coluna de hoje, andando a cada minuto, por um
   `setInterval` de 60 s. Nada de `requestAnimationFrame` contínuo: ele
   congela com o relógio pausado dos specs. *(Emenda depois da fase 01.)*
5. **Número do dia** no cabeçalho da coluna → visão Dia.
6. **O que o arraste da fase 14 vai usar** *(emenda depois da fase 01)*:
   um alvo por coluna de dia e um por célula da faixa, cada um com nome
   acessível e a data, e a altura da hora vinda de uma constante ou token de
   CSS, nunca solta no componente.
7. **E2E** com relógio fixo em 06/10/2026 e a massa (`fixarRelogio` da fase
   08, antes do `goto`; a rolagem inicial sai das 10:00 falsas):
   - a semana de 04 a 10/10 mostra cada tarefa no dia e na hora certos;
   - as sem hora estão na faixa;
   - as concluídas, riscadas;
   - uma ocorrência movida (massa da fase 04) aparece no dia novo;
   - a excluída não aparece;
   - duas no mesmo horário ficam lado a lado (posições não se sobrepõem);
   - navegar para a semana seguinte troca as tarefas;
   - a linha da hora atual fica só em hoje e anda com
     `page.clock.runFor(60_000)`;
   - **sessão perdida em uso** *(emenda depois da fase 08)*: entrar em
     `/semana/2026/10/6`, limpar os cookies e avançar com › → o
     `GET /ocorrencias` responde 401, o app vai a
     `/login?volta=/semana/2026/10/13` e, depois de entrar, volta a essa
     semana. A receita está no handoff 08, seção Pendente. A fase 08 não
     tinha rota protegida para chamar, então este é o primeiro E2E
     permanente do 401 em uso (design §5.1).

## Critério de aceite

- Fluxo TDD seguido, com a etapa vermelha registrada.
- `pnpm -C app typecheck`, `pnpm -C app lint` e `pnpm -C app test:e2e`
  passam.
- Nenhuma expansão de repetição nem regra de produtividade no app.

## Fora de escopo

O mês (fase 10), o % por dia (fase 11) e os cliques que abrem popover (fase
12).

## Handoff — registre

A API da entidade e do serviço, o ponto único de recarregar, o algoritmo do
lado a lado e as medidas escolhidas (altura da hora, do bloco, da faixa).
