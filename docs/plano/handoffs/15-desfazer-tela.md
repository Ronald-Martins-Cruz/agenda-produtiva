# Handoff 15 — Desfazer na tela

## O que ficou pronto

Depois de excluir, mover, concluir ou desmarcar, o aviso "… · Desfazer" aparece
no canto inferior esquerdo por 8 s; "Desfazer" chama `POST /alteracoes/:id/desfazer`,
recarrega a grade e a produtividade do período visível e fecha o aviso. Criar e
editar fecham o aviso aberto. O aviso de falha do mover e o de falha do desfazer
ocupam o mesmo lugar, e um só `role="alert"` existe por vez. Fase completa.

## Contratos para a próxima fase

- **Estado do aviso** em `entities/alteracao` (`useAlteracoes()`):
  `{ ultima, registrar, aviso, avisarFalha(mensagem), fecharAviso(aviso) }`.
  - `aviso`: `{ chave, tipo: "desfazer", alteracao } | { chave, tipo: "falha", mensagem } | null`.
  - `registrar(id, acao)` guarda o `alteracaoId` e decide o aviso: `concluir`,
    `desmarcar`, `mover`, `excluir` abrem o de desfazer; `criar` e `editar` o
    fecham (aviso = `null`). **O editar da fase 13 já está coberto**, desde que
    chame `registrar(id, "editar")` (o contrato dela já manda).
  - `avisarFalha` substitui o aviso aberto; `avisarFalhaSe(aviso, msg)` só o substitui se `aviso` ainda for o do canto (usada pelo desfazer que falha); `fecharAviso(aviso)` só fecha se ele
    ainda for o do canto (aviso novo não é fechado por timer/× atrasado).
- `entities/alteracao`: `alteracaoService.desfazer(id)` (`POST /alteracoes/:id/desfazer`,
  não-ok vira `Error`), tipo `AvisoDoCanto`.
- `features/desfazer-tarefa`: `AvisoDoCanto()`, montado em `RotaAgenda.tsx` ao lado
  dos popovers (dentro dos provedores, porque "Desfazer" chama `recarregar`). O
  timer (`DURACAO_AVISO_DESFAZER_MS`) vive no componente interno, com `key = chave`:
  cada aviso recomeça os 8 s. Navegar para fora da rota da agenda desmonta o
  componente; ao voltar, o aviso (se ainda no estado) recomeça os 8 s.
- `features/mover-tarefa`: `_AvisoFalha.tsx` foi removido; `useMover` chama
  `avisarFalha(FALHA_AO_MOVER)`. `useMover` não devolve mais `erro`/`fecharErro`.
- Page object: `spec/e2e/suporte/AvisoDesfazer.ts` (`aviso`, `desfazer`, `fechar`,
  `passar(ms)` = `clock.runFor`).
- Textos: "Tarefa excluída", "Tarefa movida", "Tarefa concluída", "Tarefa marcada como
  não concluída"; falha: "Não foi possível desfazer". O "×" tem nome acessível "Fechar".
- Como o `alteracaoId` circula: a API responde → `tarefaService.*` devolve o id →
  a feature que agiu chama `registrar(id, acao)` (antes do `recarregar`) → o
  provedor guarda `ultima` e abre/fecha o aviso → `AvisoDoCanto` lê `aviso`.

## TDD (etapa vermelha, `spec/e2e/desfazer.spec.ts`)

Os 13 cenários iniciais rodaram vermelhos antes da implementação, pelo motivo certo:
`toContainText("Tarefa …")` com "element(s) not found" (aviso inexistente) para as
quatro ações, a série "todas", o 8 s, as duas seguidas, o criar e a falha do mover;
`click` de "Desfazer"/"Fechar" por timeout (botão inexistente) no × e na falha do
desfazer; no "depois de navegar" e na 409, o vermelho foi o `toContainText("Tarefa excluída")` que
vem antes do clique (aviso inexistente). Mutações feitas: timer 1 s mais curto
derruba "8 segundos" e "duas seguidas"; `criar` abrindo aviso derruba "criar fecha o aviso"; desfazer sem `recarregar` derruba o `mover` (grade volta errada); trocar `avisarFalhaSe` por `avisarFalha` derruba o cenário da falha tardia. O cenário do mover afirma também a produtividade (85% depois de mover D para 08/10, 78% depois do Desfazer).

## Decisões

1. Estado compartilhado no provedor de `entities/alteracao` (não em feature): a FSD
   proíbe feature importar feature, e o `registrar` já era o ponto único.
2. A falha do mover agora também some em 8 s (antes ficava até "Fechar" ou soltar
   outra tarefa): uniformidade com decisão 4. Soltar outra tarefa **não** fecha mais
   o aviso de falha (o aviso de falha antigo some pelo timer/×, ou é substituído
   pela próxima alteração).
3. Desfazer em andamento: botão desabilitado (`ocupado`).
4. Se o desfazer falha depois de o usuário já ter feito outra ação, o aviso novo fica
   (`avisarFalhaSe`); se o aviso expirou no meio, a falha não aparece. Coberto por um
   cenário: segura o `POST` do desfazer (`segurarResposta`), faz outra ação, solta; a API de
   verdade responde 409.
5. **Mudança de comportamento da fase 14:** a falha do mover passou a sumir em 8 s, e soltar
   outra tarefa não a fecha mais.
6. O page object do aviso filtra o `alert` que contém o botão "Fechar", para não pegar os
   `<p role="alert">` dos formulários.

## Pendente

- E2E do "editar fecha o aviso": entra quando a página de edição (fase 13) existir:
  excluir uma tarefa, editar outra e salvar, e afirmar `toHaveCount(0)` no alert.
  O código já cobre (`registrar(id, "editar")`).

## Números

`desfazer.spec.ts`: 14 cenários; `--repeat-each=5` do "depois de navegar": 5 de 5.
Suíte: API 544 testes, E2E 126, `check:static` 0 achados, typecheck e lint sem erros.

## Surpresas

- O "depois de navegar" passou estável; o pisca-pisca da fase 14 não atrapalhou
  porque o desfazer só é clicado depois de a grade da semana seguinte estar visível.
- Os warnings de lint de `button.tsx` e `field.tsx` (shadcn) são anteriores.
- Deixei os arquivos novos e a remoção de `_AvisoFalha.tsx` no índice do git
  (`git add`, sem commit), por causa do Semgrep.

## Depois da integração

- **Defeito:** `produtividade.spec.ts:95` falhou com `clock.pauseAt: Error: Cannot fast-forward to the past` em `suporte/relogio.ts`. O `fixarRelogio` fazia `install({ time: quando })` e `pauseAt(quando)`; depois do `install` o relógio falso anda com o real, e sob carga 1 ms basta para o destino virar passado.
- **Correção:** `install` em `quando - MARGEM_INSTALACAO_MS` (1000 ms, constante em `suporte/relogio.ts`) e `pauseAt(quando)` como antes. Todas as chamadas de `fixarRelogio` ocorrem antes do primeiro `goto` (conferido por grep), então a página nunca vê o segundo anterior.
- **Prova do vermelho:** spec temporário (apagado) com `install({ time: AGORA })`, `goto("/login")`, espera de 50 ms e `pauseAt(AGORA)` falhou com "Cannot fast-forward to the past"; com `install` 1 s antes e o mesmo restante, passou. (Sem página carregada o relógio falso não anda, então o `goto` entra para reproduzir a corrida.)
- **Página em branco (1 de 160, ao acaso):** o login abriu com o `#root` vazio. Causa: troca de rede no Windows durante o carregamento; o Chromium abortou com `net::ERR_NETWORK_CHANGED` os módulos do Vite em andamento (reproduzido 1 vez em mais de 1.000 entradas). O usuário aceitou como comportamento do ambiente: sem correção, e na integração uma falha com essa assinatura ganha nova rodada.
