# Handoff 16 — Ponta a ponta e entrega

## O que ficou pronto

A agenda foi usada de ponta a ponta numa jornada E2E (`app/spec/e2e/jornada.spec.ts`): um usuário novo, uma
semana com o relógio andando de domingo para segunda, avulsas e uma série de dias úteis, conclusões,
arraste com desfazer, edição "esta e as seguintes", exclusão com desfazer, Mês, período personalizado e
sair e entrar. Ela achou um bug (o aviso de desfazer voltava depois de sair e entrar), corrigido. O
sistema foi conferido contra o design §11, §4 e §3.1, e o `README.md` ganhou no topo a parte do usuário.
**Fase completa.**

## A jornada

Usuário da massa: `usuario.jornada@example.com` / `senha-correta` (id 4, sem tarefas,
`api/sql/teste/006-usuario-jornada.sql`). Relógio: `fixarRelogio(page, 04/10/2026 08:00 −03:00)` antes do
`goto`. Um `test` só, com nove `test.step`; cada passo é uma função `passoN(jornada)` (o corpo único passava
de 80 linhas e o lint avisava), e a classe `Jornada` junta os page objects e as conferências.

Tarefas criadas: "Revisar orçamento" (dom 04, 09:00, peso 3, pelo **Criar**), "Ligar para a escola" (dom 04,
dia inteiro, peso 8, pela **faixa**), "Enviar relatório" (seg 05, 14:00, peso 6, pela **grade**, clique em
14:10) e "Exercícios" (todos os dias úteis, 07:00, peso 4, pela grade do **domingo** e **Mais opções**: a
série nasce na segunda, design §3).

| Passo | O que acontece | Produtividade conferida (cabeçalho, painel e pontos) |
|---|---|---|
| 1 | login → `/semana/2026/10/4`, grade vazia, hoje = domingo | "—", sem pontos, nenhum % de dia |
| 2 | as quatro tarefas; os Exercícios em seg a sex, nem dom nem sáb | 0% (0 de 3), 0% (0 de 11); o relatório, futuro, não conta |
| 3 | concluir o orçamento e o relatório (futuro, adiantado); o aviso some com 8 s (`runFor(7999)` visível, `runFor(1)` some) | 27% (3 de 11) → **52% (9 de 17; 52,94%)**; dom 27%, seg sem % |
| 4 | `pauseAt(05/10 08:00)` + `reload` | a escola continua no domingo, pendente; **42% (9 de 21)**; dom 27%, seg 60% |
| 5 | relatório seg 14:00 → qua 16:00, Desfazer, de novo | 42% sempre (concluído e futuro conta); seg 0% → 60% → 0% |
| 6 | concluir Exercícios de seg (aviso aberto), editar os de terça (peso 4 → 7) "Esta e as seguintes" | **61% (13 de 21)**; salvar **fecha o aviso**; seg continua concluída e com peso 4 (detalhes: "…, até 5 de outubro de 2026"); ter e sex com peso 7 |
| 7 | excluir os Exercícios de seg ("Esta tarefa": a série original só tinha essa ocorrência e é apagada), Desfazer | 52% (9 de 17), seg sem % → volta a 61% com a ocorrência concluída |
| 8 | Mês; calculadora de 01/10 a 06/10 | outubro 61% (13 de 21), células e % de dom/seg; período **46% (7 de 15)** |
| 9 | concluir os Exercícios de terça (adiantados, peso novo) e sair **com o aviso aberto**; entrar de novo | **71% (20 de 28)** antes e depois; semana inteira igual, **sem o aviso antigo**; Mês 71% |

As contas estão escritas à mão nos comentários do spec. O arredondamento para baixo aparece em quatro
casos em que o arredondamento para o mais próximo daria outro número: 52,94 → 52, 61,90 → 61,
46,67 → 46 e 42,86 → 42 (passo 4).

**Três vezes seguidas:** `pnpm -C app test:e2e spec/e2e/jornada.spec.ts --repeat-each=3`, 3 de 3, duas
vezes: antes de estender o passo 9 e na versão final (depois da reorganização em `passoN`). Cada rodada
leva de 11 a 14 s. A suíte inteira também passou com ela (161 E2E).

## Bugs encontrados

| Bug | Veredito |
|---|---|
| **O aviso de desfazer volta depois de sair e entrar** (pendência da fase 15). O `ProvedorAlteracoes` fica acima do roteador e não conhecia a sessão: sair com "Tarefa concluída · Desfazer" na tela e entrar de novo mostrava o mesmo aviso, com mais 8 s. | **Corrigido.** O provedor recebe `usuarioId` (o da sessão, `null` sem ela) e, quando ele muda, zera `ultima` e `aviso` no próprio render (sem efeito, para o aviso velho não piscar). `app/App.tsx` liga a sessão a ele (`AlteracoesDaSessao`). Teste: passo 9 da jornada. |
| **Sessão de 30 dias** (design §7, decisão 16): o modelo `api/.env.development.example` vinha com `JWT_EXPIRACAO=15m` e `COOKIE_MAX_AGE_MS=86400000`; a sessão dura o mais curto dos dois, então quem copiasse o modelo ficaria com 15 min. | **Corrigido no modelo e no README** (`30d` e `2592000000`). O `api/.env.development` real não é visível ao agente (e a vaga não o tem): o coordenador pode conferir, sem exibir o arquivo, se as duas linhas estão assim. Sem teste: é configuração. |
| README de `entities/tarefa` sem o `mover` (pendência da 13). | **Corrigido** (uma linha). |

## Pendências abertas: veredito

Nenhuma destas apareceu na jornada. Ficam como estão, com o motivo.

| Pendência (fase) | Veredito |
|---|---|
| Aviso que volta ao sair da agenda **sem salvar** (15): da edição, "×" sem mudança, o aviso reaparece com mais 8 s. | **Aceito.** A alteração ainda é a última, então o Desfazer funciona e faz o que diz; o custo são 8 s a mais. Conserto, se incomodar: guardar no aviso o instante em que ele vence, em vez de recomeçar o timer ao montar. |
| Respostas fora de ordem (15): uma operação lenta que termina depois de outra mais nova registra por último. | **Aceito, candidato a fase 17.** Só com duas operações quase juntas e a primeira lenta; o pior caso é "Não foi possível desfazer" (a API recusa com 409), nada se perde. Conserto sugerido: o `registrar` ignorar id menor que o da `ultima`. |
| Repetição que depende da data numa série (13): a tela monta o atalho pela data mostrada, e com "Todas" a API ancora a regra no início da série; a regra da série que não é atalho, depois de mudar a data, mostra um texto que só vale para "Esta tarefa". | **Aceito, candidato a fase 17.** Só em mensal/anual (e semanal com outro dia) editadas numa ocorrência que não é a primeira. A regra salva pode não ser a que a tela mostrou (ressalva no §5.7). |
| Atalho enganoso numa ocorrência movida de série mensal ou anual (13); Personalizar reaberto sobre regra ordinal mostra as opções do mês na data atual. | **Aceito.** Caso estreito (ocorrência movida + atalho de mesma estrutura); não salva nada errado, só tira "Esta tarefa". |
| Ocorrência movida aberta pelo endereço mostra a série na data original (13). | **Aceito.** Só pela URL digitada; pelos detalhes vem certo, e salvar manda só o que mudou. |
| Fechar a aba com mudança não salva, sem `beforeunload` (13). | **Aceito**, citado no README como limite conhecido (ressalva no §5.7: "Sair com mudança não salva pergunta"). |
| Falha de carga sem aviso (09). | **Aceito**, citado no README. A grade fica vazia; o estado `falhou` existe. |
| "Sair" com a rede fora (08): o erro vira promessa rejeitada sem tratamento. | **Aceito.** Uso local, API na mesma máquina. A tela vai ao login do mesmo jeito (`finally`), mas o cookie fica, e recarregar entra de novo. |
| Faixa expandida sem limite de altura (09). | **Aceito**, visual. |
| Virada da meia-noite (09): com a página aberta, o destaque de hoje, o "hoje" da produtividade e da rota só mudam no próximo render. | **Aceito, candidato a fase 17.** Quem deixa a agenda aberta de um dia para o outro vê o % com o "hoje" de ontem até navegar ou recarregar. |
| "+N mais" do Mês com o fantasma ocupando a única linha (12). | **Aceito**, visual e raro. |
| Excluir duas vezes a mesma tarefa (12). | **Aceito.** A API recusa a segunda exclusão (404, fase 04), então no pior caso aparece uma mensagem de erro; nada se perde. |
| Clique num horário vazio com popover aberto abre a criação ali; o Google só fecha (12). | **Decisão de produto em aberto, mantida.** Barato de mudar se incomodar. |
| Arraste durante movimento pendente, ordem otimista no Mês, recarga atropelada, arraste sem limpeza na desmontagem, toque e rolagem automática (14). | **Aceitos.** Desktop com mouse, uso de uma pessoa; nenhum perde dado. |
| Operação durante um desfazer responde 404 (07). | **Aceito.** Janela de milissegundos, usuário único. |
| Imagens antigas do diário (07). | **Aceito**, é regra para migração futura: coluna `not null` nova em `tarefa`/`ocorrencia` precisa tratar o diário. |
| Mensagem 422 com o campo errado (05). | **Aceito.** A tela mostra a mensagem genérica "Não foi possível salvar a tarefa.". |
| Intermitentes conhecidas (linha da hora 2 px; "o clique fora descarta a criação"; página em branco por troca de rede). | **Não apareceram** nas rodadas desta fase. |

## Conferência do design

### §11 — Registro de decisões

| # | Decisão | Veredito |
|---|---|---|
| 1 | Um usuário, login do template, sem cadastro | **Cumprida.** `pnpm usuario:criar`; o `POST /usuarios` do template existe só pela API, com sessão. |
| 2 | Campos da tarefa, sem duração | **Cumprida.** |
| 3 | Peso 1 a 10, padrão 5 | **Cumprida** (jornada usa 3, 4, 6, 7, 8). |
| 4 | Repetição completa: atalhos, Personalizar e escopos | **Cumprida com ressalva:** as pendências da 13 (regra que depende da data com "Todas"; atalho numa ocorrência movida). |
| 5 | Só Dia, Semana e Mês; período personalizado sem visualização | **Cumprida.** |
| 6 | No Mês, só os dias do mês contam | **Cumprida** (o % do período); o % **por dia** aparece também nas células vizinhas, por decisão da fase 06. |
| 7 | Contam até hoje e as futuras já concluídas | **Cumprida** (jornada, passos 3, 4 e 9). |
| 8 | Produtividade no cabeçalho e no painel com calculadora | **Cumprida.** |
| 9 | A atrasada fica no dia dela e, concluída depois, conta | **Cumprida** (passo 4: a escola fica no domingo). |
| 10 | Arrastar e desfazer; sem atalhos de teclado e pesquisa | **Cumprida.** Só o Esc fecha e cancela. |
| 11 | Tema claro e escuro do sistema | **Cumprida** (`tema.spec.ts`). |
| 12 | Parecido com o Google, sem prints | **Cumprida**, por definição sem conferência visual. Sem "Google", Google Sans nem fonte remota em `app/src` (grep). |
| 13 | Sem configurações: domingo, 24 h, pt-BR | **Cumprida.** |
| 14 | Uso por `pnpm dev`, sem build de produção | **Cumprida**; o README explica. |
| 15 | Bancos e `.env` criados pelo usuário | **Cumprida** (fora do código). |
| 16 | Sessão de 30 dias pelo `.env` | **Cumprida com ressalva:** o modelo vinha com 15 min e 1 dia (corrigido); o `.env` real precisa de `JWT_EXPIRACAO=30d` **e** `COOKIE_MAX_AGE_MS=2592000000`, o que o agente não pode conferir. |
| 17 | % por dia nas grades | **Cumprida.** |
| 18 | Commit por fase na `main`, com push | **Cumprida** pelo coordenador (fora da vaga). |

### §4 — Produtividade

| Regra | Veredito |
|---|---|
| 4.1.1 Ocorrências do período, sem as excluídas, na data efetiva (a movida na nova) | **Cumprida** (API 06 + teste de referência; passos 5 e 7). |
| 4.1.2 Contam até hoje e as futuras já concluídas | **Cumprida** (passos 3, 4, 9). |
| 4.1.3 Concluídos ÷ total dos que contam | **Cumprida.** |
| 4.1.4 Nada conta → "—" | **Cumprida** (passo 1). |
| 4.1.5 Inteiro, arredondado para baixo | **Cumprida** (52,94 → 52; 61,90 → 61; 46,67 → 46; 42,86 → 42, no passo 4). |
| Atrasada concluída depois conta no período dela | **Cumprida** (fase 06; a jornada mostra a atrasada contando). |
| 4.2 Dia; Semana domingo a sábado; Mês dia 1 ao último; personalizado | **Cumprida** (passos 3, 8). |
| 4.3 Cabeçalho, sempre visível | **Cumprida com ressalva:** fica no `banner`, fora da barra lateral; nenhum E2E recolhe a barra e o confere. |
| 4.3 Painel com percentual, barra, pontos e calculadora (digitar ou escolher; erros em texto sem consultar) | **Cumprida** (`produtividade.spec.ts`; passo 8). |
| 4.3 % por dia, só até hoje com algo que conta | **Cumprida** (passos 3 a 9), com a ressalva das células vizinhas do Mês (decisão 06). |
| 4.3 Tudo atualiza na hora | **Cumprida com ressalva:** criar, concluir, mover, excluir e desfazer chamam o `recarregar`; editar volta à agenda, que carrega de novo. A virada da meia-noite com a página aberta não recalcula "hoje" (pendência 09). |

### §3.1 — Escopos

| Regra | Veredito |
|---|---|
| Esta tarefa; mudar a repetição não a oferece | **Cumprida** (fase 13: `["seguintes", "todas"]` só quando o usuário muda a repetição). |
| Esta e as seguintes: série original termina na véspera, nova série; conclusões e exclusões migram com *d*; edições individuais descartadas; na primeira, igual a "Todas" | **Cumprida** (API 05; passo 6: a conclusão de segunda fica na original, terça em diante na nova). |
| Todas as tarefas | **Cumprida** (API 05). |
| Excluir: Esta / Esta e as seguintes / Todas | **Cumprida** (API 04; passo 7). |
| Série sem ocorrência visível é apagada; edição que a deixaria assim é recusada | **Cumprida** (API 04/05; passo 7 apagou a série de uma ocorrência só, e o Desfazer a devolveu concluída). |
| Mover com "Todas" | **Cumprida, com a ressalva que o próprio design escreve** (mensal, anual e semanal a cada *N* que cruza o sábado não são deslocamento exato). |
| Tirar a repetição | **Cumprida** (API 05). |
| Pôr repetição numa avulsa (a concluída nasce concluída) | **Cumprida** (API 05, `GestorTarefa.spec.ts:1469`). |
| Preservar conclusões em "Esta e as seguintes" (o motivo) | **Cumprida** (passo 6). |

## Contratos para a próxima fase

- **Usuário da jornada:** id 4, `usuario.jornada@example.com` / `senha-correta`, sem tarefas; a sequence de
  `usuario` fica em 4 (o primeiro usuário criado pela API é o 5). Nenhum outro spec o usa.
- **`ProvedorAlteracoes({ children, usuarioId? })`**: quando `usuarioId` muda, `ultima` e `aviso` voltam a
  `null`. Em `app/App.tsx`, `AlteracoesDaSessao` passa o id da sessão (`null` sem sessão). O resto do
  contrato da fase 15 não mudou.
- **Jornada:** `class Jornada` (page objects e as conferências `esperarProdutividade`, `esperarNosDetalhes`,
  `esperarSemana({ tercaConcluida })`, `doDia`, `naColuna`) e `passo1`…`passo9`. Um passo novo é uma função
  nova e um `test.step` a mais.

## TDD

- **Jornada (passos 1 a 8 e a emenda do passo 6):** o comportamento já existia, então passou de primeira.
  Provei que ela falha pelo motivo certo quebrando o que ela protege:
  - `registrar(id, "editar")` mantendo o aviso → falha no passo 6, `expect(avisos.aviso).toHaveCount(0)`,
    Received 1;
  - API sem contar as futuras concluídas (`if (data > this.hoje) return;` em `Produtividade.ts`) → falha
    no passo 3, Expected "52%", Received "27%".

  As duas mutações foram desfeitas (`git status` limpo nesses arquivos).
- **Aviso depois de sair e entrar:** passo 9 vermelho antes do conserto, `expect(avisos.aviso).toHaveCount(0)`
  depois de entrar de novo, Received 1 (o "Tarefa concluída" da sessão anterior); verde depois.
- **Usuário da massa:** sem etapa vermelha de comportamento (é massa).

## Decisões que tomei

- **Passo 9 com o aviso aberto.** O contrato diz "sair e entrar: tudo continua igual". Antes de sair, a
  jornada conclui os Exercícios de terça (adiantados), o que (a) deixa o aviso aberto na hora de sair, o
  uso real que achou o bug, e (b) prova que o peso novo da edição do passo 6 conta (20 de 28). "Igual" é o
  estado logo antes de sair.
- **O aviso some ao trocar de sessão, não só ao sair:** o reset é por mudança do id, então a sessão que cai
  (401) e outro usuário entrando também limpam. Ajuste de estado no render, e não `key` no provedor: uma
  `key` remontaria o `RouterProvider` inteiro a cada login.
- **Série criada no domingo:** a jornada pede "dias úteis" a partir do domingo para exercitar a
  normalização da data (design §3) pela tela.
- **O passo 7 exclui a única ocorrência da série original**, que é apagada (design §3.1), para provar que o
  Desfazer devolve a série com a conclusão.
- **Arraste para quarta às 16:00** (não 14:00), para conferir também a hora.

## Desvios do contrato

- Passo 9 com uma conclusão antes de sair (acima).
- Arquivos fora do "Você possui", com mudança mínima:
  - `app/src/app/App.tsx`, `app/src/entities/alteracao/ui/ProvedorAlteracoes.tsx` e o README da entidade:
    o conserto do bug (o contrato permite, com o bug registrado e o teste);
  - `app/src/entities/tarefa/README.md`: a linha do `mover` (autorizada pelo coordenador);
  - `api/.env.development.example`: `JWT_EXPIRACAO=30d` e `COOKIE_MAX_AGE_MS=2592000000`, com um comentário.
    Só o modelo; nenhum `.env` real foi lido ou escrito.
- O `README.md` também teve, nas seções de desenvolvimento, a nota velha sobre as variáveis de
  autenticação ("comentadas, nenhum código as usa") trocada pela atual, e a tabela de comandos ganhou
  `usuario:criar` e `db:recriar:teste`.

**Decisões que contradizem o `docs/design.md`:** nenhuma.

## Banco de desenvolvimento

Tarefa 4 **cumprida pelo coordenador em 07/10/2026**: `pnpm -C api db:migrar` deu "Nada a aplicar"
(migrações 001 a 004). As tabelas `usuario`, `tarefa`, `ocorrencia` e `alteracao` estão vazias, e há só as 4
linhas de `migracao`. Nenhum agente escreveu nele. Esta fase não o tocou (a vaga não tem
`api/.env.development`). O usuário ainda não criou o dele: o README manda rodar `pnpm usuario:criar` uma
vez, dentro de `api/` (o script é `usuario:criar`, com `ENV_FILE=.env.development`).

## O que ficou pendente

Nada da fase. As pendências aceitas estão na tabela acima. Para uma fase 17, se o usuário quiser: as
respostas fora de ordem do desfazer, a virada da meia-noite com a página aberta e a regra que depende da
data com "Todas".

## Números

- Jornada: 11 a 14 s por rodada; `--repeat-each=3`: 3 de 3, duas vezes.
- API: 544 testes (23 arquivos). E2E: 161 (7,7 min). `check:static`: 0 achados. `typecheck`: sem erros.
  `lint`: 0 erros, 3 avisos antigos (`shadcn/button.tsx`, `field.tsx`, `toggle.tsx`).

## Surpresas

- A jornada passou de primeira nos passos 1 a 8: as fases anteriores encaixaram sem costura. O único bug
  apareceu ao sair com um aviso aberto.
- O modelo do `.env` de desenvolvimento contradizia o design §7, e o design só fala do `JWT_EXPIRACAO`: o
  `COOKIE_MAX_AGE_MS` (1 dia no modelo) também corta a sessão.
- Uma rodada do `check:static` imprimiu `PermissionError` em `C:\Users\ronal\.semgrep\settings.yml` (o
  Semgrep de outra vaga escrevendo o mesmo arquivo, presumo) e ainda assim deu 0 achados; a rodada seguinte
  saiu limpa, com código 0.
- O `max-lines-per-function` do lint também vale para os specs: a jornada num corpo só dava aviso.
- Deixei os dois arquivos novos no índice (`git add`, sem commit), por causa do Semgrep.
