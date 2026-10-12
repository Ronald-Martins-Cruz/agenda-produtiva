# Fase 16 — Ponta a ponta e entrega

- **Depende de:** 13, 15
- **Orçamento:** ~160k · **Modelo:** opus
- **Entrega:** a agenda provada numa jornada de uso de ponta a ponta,
  conferida contra o design e com um README que explica como usar

## Objetivo

Até aqui, cada peça foi testada sozinha. Esta fase usa a agenda como você
vai usar: uma semana inteira, com relógio andando, tarefas avulsas e
repetidas, conclusões, arrastes, desfazer e a produtividade mudando a cada
passo. Depois confere o sistema contra cada decisão do design.

Esta fase é **investigativa** também: registra tudo o que encontrar,
inclusive o que decidir não consertar.

## Leia

- `CLAUDE.md`, `app/CLAUDE.md`, `api/CLAUDE.md`
- `docs/design.md` (inteiro: é contra ele que o sistema é conferido)
- `docs/plano/v1/decisoes.md`
- `docs/plano/v1/handoffs/01-riscos.md` (relógio e helper de arraste) e os
  handoffs 08 a 15 (seção "Contratos")

## Você possui

`app/spec/e2e/jornada.spec.ts`, `README.md`,
`api/sql/teste/` (só para acrescentar o usuário da jornada, sem tarefas)
· **edita:** qualquer arquivo de `api/src` ou `app/src` para corrigir um bug
encontrado, com o bug registrado no handoff e um teste que o pegue

## Tarefas

1. **Jornada E2E** (`jornada.spec.ts`), com um usuário novo na massa e o
   relógio começando no domingo, 04/10/2026, 08:00 *(emenda depois da fase
   01: `fixarRelogio(page, new Date("2026-10-04T08:00:00-03:00"))` antes do
   `goto`; "avançar para segunda" é `page.clock.pauseAt(new
   Date("2026-10-05T08:00:00-03:00"))` mais `page.reload()`, e o relógio
   falso sobrevive ao reload; o aviso de desfazer fica na tela até um
   `runFor(8000)`, e para desfazer basta clicar)*:
   1. login, a semana vazia e o "—";
   2. criar três avulsas com pesos diferentes e uma diária "dias úteis";
   3. concluir duas e conferir o % (calcule o esperado à mão no spec);
   4. avançar o relógio para segunda e recarregar: as pendentes de domingo
      continuam no domingo, e segunda passa a contar;
   5. arrastar uma tarefa de segunda para quarta, desfazer, arrastar de
      novo;
   6. editar a diária "esta e as seguintes" a partir de terça (mudando o
      peso) e conferir que as conclusões de segunda continuam;
      *(emenda depois da fase 15: entre com um aviso de desfazer na tela,
      de uma conclusão por exemplo, e afirme que salvar a edição o fecha
      (`registrar(id, "editar")`, design §5.9). Esse E2E ficou para cá
      porque a página de edição da 13 ainda não existia quando a 15 rodou.
      O aviso do canto é o `role="alert"` com o botão "Fechar"; use o page
      object `suporte/AvisoDesfazer.ts`.)*
   7. excluir uma ocorrência e desfazer;
   8. ver o mês e o período personalizado de 01/10 a 06/10;
   9. sair e entrar de novo: tudo continua igual.
2. **Conferência do design:** para cada decisão do §11 e para cada regra do
   §4 e do §3.1, um veredito no handoff — cumprida, cumprida com ressalva
   (qual), ou não cumprida (e por quê).
3. **`README.md` da raiz,** com uma seção nova no topo, escrita **para o
   usuário**:
   - o que a agenda faz, em um parágrafo;
   - como subir no dia a dia: `pnpm db:migrar`, `pnpm usuario:criar` (uma
     vez só), `pnpm dev` na `api/` e no `app/`, e o endereço
     `http://localhost:5173`;
   - a produtividade em linguagem simples, com o exemplo do §4.1;
   - o que fica de fora e o backlog.

   As seções de desenvolvimento e testes continuam embaixo.
4. **Banco de desenvolvimento:** confirme que ele tem todas as migrações
   aplicadas (`pnpm -C api db:migrar` não aplica nada) e que nenhum agente
   escreveu nele além disso.

## Critério de aceite

- `pnpm -C api check:static`, `pnpm -C api test`, `pnpm -C app typecheck`,
  `pnpm -C app lint` e `pnpm -C app test:e2e` passam, com a jornada.
- A jornada passa 3 vezes seguidas.
- O README responde "o que é", "como subo" e "como a produtividade é
  calculada" sem que você precise perguntar.

## Fora de escopo

Os itens do backlog (design §12). Se sobrar algo importante, vira fase 17 em
diante.

## Handoff — registre

O resumo da jornada, cada bug encontrado com o veredito (corrigido ou aceito
com motivo), o veredito de cada decisão do design e o estado final do banco
de desenvolvimento.
