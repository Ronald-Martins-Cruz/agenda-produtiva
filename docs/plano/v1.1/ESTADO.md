# Estado do plano — v1.1

> Só o coordenador escreve aqui, na worktree principal; os subcoordenadores,
> cada um na sua vaga, só leem. Protocolos em
> [.claude/commands/continuar.md](../../../.claude/commands/continuar.md)
> (coordenador) e [.claude/agents/subcoordenador.md](../../../.claude/agents/subcoordenador.md).
> O que a versão pede está no [escopo.md](escopo.md).

**Em andamento:** — · **Vagas:** removidas no fim da v1.1
**Última atualização:** 13/10/2026 · **Último commit integrado:** `c1c278a` (fase 19)

> **Concluída.** As três fases estão na `main`, com a tag `v1.1`. Depois
> vem a v2 ([v2/escopo.md](../v2/escopo.md)), a partir da fase 20, com o
> plano ainda a montar.

---

## Antes de começar — com você

O coordenador confere esta lista antes da fase 17 e para se faltar algo.

- [x] **Os bancos e os `.env` da v1** continuam valendo: o banco de
  desenvolvimento, o de testes e os `api/.env.development` e `api/.env.test`
  completos (`ESTADO.md` da v1). A v1.1 não pede nada novo e não tem
  migração.

---

## Fases

Uma fase ⬜ fica **pronta** quando todas as fases da coluna "Depende de"
estão ✅. Ela começa assim que houver vaga livre, sem esperar as outras.

| # | Fase | Depende de | Situação | Vaga | Commit | Handoff |
|---|---|---|---|---|---|---|
| 17 | [Virada do dia com a agenda aberta](fases/17-virada-do-dia.md) | — | ✅ concluída | — | `040c34a` | [17](handoffs/17-virada-do-dia.md) |
| 18 | ["Todas" ancorado na ocorrência, na API](fases/18-todas-ancora-api.md) | — | ✅ concluída | — | `e032a9e` | [18](handoffs/18-todas-ancora-api.md) |
| 19 | [A página de edição mostra a regra que grava](fases/19-todas-ancora-tela.md) | 18 | ✅ concluída | — | `c1c278a` | [19](handoffs/19-todas-ancora-tela.md) |

Situações: ⬜ a fazer · 🔄 em andamento (a coluna Vaga diz onde) ·
⛔ bloqueada (o motivo fica em Pendências) · ✅ concluída (integrada na
`main`)

O caminho mais longo é 18 → 19. A 17 roda ao lado dele.

---

## Vagas

Cada vaga é uma worktree do git fora do repositório, com o branch da fase,
e com banco de testes e portas próprios no `api/.env.test` dela. Nenhuma tem
`api/.env.development`. O coordenador as monta no começo da versão, pela
receita do handoff da 01b (`docs/plano/v1/handoffs/01b-vagas.md`). São no
máximo três fases ao mesmo tempo, uma por vaga.

| Vaga | Pasta | Banco de testes | API de teste | App de teste | Fase |
|---|---|---|---|---|---|
| principal | este repositório | `agenda_teste` | 4001 | 4173 | — |
| 1 | `../agenda-vagas/1` | `agenda_teste_1` | 4011 | 4183 | — |
| 2 | `../agenda-vagas/2` | `agenda_teste_2` | 4021 | 4193 | — |
| 3 | `../agenda-vagas/3` | `agenda_teste_3` | 4031 | 4203 | — |

---

## Marcos

- **Virada do dia** (17 ✅): a agenda aberta de um dia para o outro mostra o
  dia novo como hoje, com a produtividade certa.
- **"Todas" grava o que a tela mostra** (18 e 19 ✅): mudar a regra numa
  ocorrência do meio da série, mudar a data de uma série com regra própria
  ou arrastar com "Todas" grava a regra que a página mostrou e deixa a
  tarefa onde você a pôs.
- **Entrega** (todas ✅): tag `v1.1`.

## Pendências abertas

*(o coordenador registra aqui o que uma fase deixou para trás e ainda não
foi resolvido, a partir do relatório do subcoordenador)*

Viraram fase nesta versão, e por isso saíram desta lista: a **virada da
meia-noite** (fase 09 → fase 17) e a **repetição que depende da data, numa
série** (fase 13 → fases 18 e 19).

As que vêm da v1 e continuam valendo, copiadas na montagem do plano:

- **Spec do migrador com lacunas** (fase 00, revisor): o caso "migração que
  falha não deixa rastro" passaria sem o `begin`/`rollback` (o PostgreSQL já
  embrulha uma consulta de vários comandos numa transação implícita); o caso
  "em ordem" não detecta a falta do `sort` (o NTFS já devolve em ordem); e
  nenhum teste fixa que o hash de um arquivo em LF não muda. Fortalecer
  quando alguém mexer em `api/scripts/migrar.cjs`.
- **Parser de `date[]`** (fase 00, revisor): os ramos `'{}'` → `[]` e `NULL`
  não têm teste; array de duas dimensões ou com limites (`'[0:1]={…}'`)
  volta lixo sem erro. Se uma fase usar `date[]` além de `array_agg` simples,
  troque pelo `arrayParser` do `pg-types` e cubra os ramos.
- **Semgrep com erro intermitente** (fase 03): uma rodada do `check:static`
  imprimiu "config files produced errors" (traceback de `io.open`), mas saiu
  com código 0. Na fase 16, um `PermissionError` em
  `C:\Users\ronal\.semgrep\settings.yml`, com outra vaga rodando o Semgrep.
  Se voltar com código ≠ 0, comece por aí.
- **"Sair" com a rede fora** (fase 08, revisor): o `sair()` relança o erro e
  vira promessa rejeitada sem tratamento no menu, e o cookie fica: a tela
  mostra o login, mas um reload devolve a sessão.
- **O Semgrep só vê arquivos que o git rastreia** (fase 05, revisor): no
  `check:static`, arquivo novo só é examinado depois do `git add`, então o
  "0 achados" de um construtor não cobre o que ele criou. Em toda fase, dê
  `git add` antes de validar.
- **Falha de carga sem aviso** (fase 09): um 500 ou a rede fora no
  `GET /ocorrencias` deixa a grade vazia e só marca `falhou`; falta mostrar
  isso na tela. Na falha, o painel de produtividade mostra "—", igual ao de
  "nada conta"; só a dica do indicador do cabeçalho diferencia (fase 11).
  Também não aparece aviso quando uma operação falha depois que o usuário já
  abriu outro popover (fase 12).
- **Faixa expandida sem limite de altura** (fase 09, revisor): com ~27 ou mais
  tarefas sem hora num dia ela aperta a grade, e com ~31 a grade some. O
  Google limita a altura e rola a faixa por dentro.
- **Teste de custo da produtividade com folga curta** (fase 06): pela rota
  HTTP, melhor de 5, a folga é de ~1,8× com 2910 linhas de `ocorrencia`, e
  pode reprovar sob a carga de E2E de outras vagas. Se reprovar, rode de novo
  e registre; não afrouxe o limite.
- **Regra duplicada na soma** (fase 06): o que conta no período tem duas
  cópias em `SomaDoPeriodo` (`somar` e `somarVarias`), e o peso da editada
  também (`percorrerPesos` e `ocorrenciaDaSerie`). Um teste de equivalência e
  a referência pela rota as prendem; quem mexer numa mexe na outra.
- **Referência ingênua duplicada** (fase 06): a da fase 03 está copiada em
  `api/spec/modulos/produtividade/referenciaIngenua.ts`. Unificar exige mexer
  no spec do motor.
- **`nomeDaTarefa` duplicada** (fase 10): está em `features/grade-horarios` e
  em `features/grade-mensal`, porque uma feature não importa outra. Se uma
  terceira precisar dela, desça-a para `entities/ocorrencia`.
- **Operação durante um desfazer** (fase 07, revisor): a restauração apaga e
  reinsere a linha de `tarefa`, então uma operação sobre a mesma tarefa que
  espere a trava do desfazer responde 404 para uma tarefa que existe. Janela
  de milissegundos, um usuário só. Se voltar a importar, restaurar com
  `update` quando a linha já existe.
- **Imagens antigas do diário** (fase 07, revisor): coluna nova em `tarefa` ou
  `ocorrencia` volta nula ao desfazer uma alteração gravada antes dela (e dá
  500 se for `not null`); tabela filha de `tarefa` é apagada ao desfazer. Quem
  fizer essas migrações completa ou apaga o diário, ou estende `capturar` e
  `restaurar`. *(A v2 resolve na migração 005: escopo da v2, §7.)*
- **Seletor de data duplicado** (fase 11, revisor): o seletor da calculadora
  repete o minicalendário (`_CabecalhoDoSeletor` ≈ `_CabecalhoMiniCalendario`,
  `_GradeDoSeletor` ≈ `_MiniCalendario`). Se surgir um terceiro uso, desça
  para `shared/ui`.
- **"+N mais" do Mês com o fantasma** (fase 12, revisor): numa célula onde só
  cabe uma linha, o fantasma ocupa essa linha e o rótulo vira "+(n+1) mais"
  com só n escondidas. Só com a janela muito baixa.
- **Excluir duas vezes a mesma tarefa** (fase 12, revisor): com o `DELETE`
  ainda pendente, reabrir a tarefa e excluir de novo dá 404 e mostra "Não foi
  possível excluir a tarefa.", embora ela tenha saído. Janela de milissegundos.
- **Decisão de produto em aberto** (fase 12): com a criação ou os detalhes
  abertos, um clique num horário vazio fecha o popover e abre a criação ali; o
  Google só fecha. É barato de mudar, se o usuário preferir o do Google.
- **Arraste durante um movimento pendente** (fase 14, revisor): enquanto o
  `PATCH` e a recarga não voltam, um novo arraste é ignorado e não engole o
  clique (soltar na mesma coluna abre a criação; sobre a própria tarefa, os
  detalhes). Janela de dezenas de ms.
- **Ordem otimista no Mês e na faixa** (fase 14, revisor): até a recarga, a
  tarefa solta aparece fora de ordem e pode mudar quem fica no "+N mais".
  Passageiro.
- **Recarga atropelada** (fase 14, revisor): navegar com o `PATCH` pendente
  faz o `recarregar` resolver cedo, e o bloco pisca de volta à origem antes da
  lista nova.
- **Arraste sem limpeza na desmontagem** (fase 14, revisor): nenhum cleanup
  aborta os ouvintes de um arraste em andamento se o `ArrastarTarefas`
  desmontar. Hoje ele não desmonta na troca de visão, e os ouvintes morrem no
  próximo `pointerup`, `blur` ou movimento sem botão.
- **Toque e rolagem automática** (fase 14): no toque, o dedo rola a grade e o
  arraste cancela (sem `touch-action: none`); não há rolagem automática perto
  da borda (a roda do mouse funciona).
- **Fechar a aba com mudança não salva** (fase 13): fechar a aba ou recarregar
  a página de edição não pergunta (sem `beforeunload`); só o "×" e o
  voltar/avançar do navegador perguntam.
- **Atalho enganoso numa ocorrência movida** (fase 13, revisor): numa
  ocorrência movida de série mensal ou anual, o atalho de mesma estrutura e
  outro sentido tira "Esta tarefa" e não salva nada da regra; e o Personalizar
  reaberto sobre regra ordinal mostra as opções do mês na data atual. Fica
  fora da v1.1: a âncora de "Todas" é `dataOriginal + d`, não a data mostrada
  (escopo §3).
- **Ocorrência movida aberta pelo endereço** (fase 13): aberta direto pela
  URL, a página mostra a série na data original. Salvar continua certo.
- **Página de edição duplica a criação** (fase 13): `PESOS`, o campo de peso,
  os de data e hora e o início padrão repetem os de `features/criar-tarefa`.
- **E2E intermitente** (fases 13 e 15): com outra vaga rodando, já falharam a
  linha da hora 2 px fora (`grade-horarios.spec.ts:211`) e, uma vez, "o clique
  fora descarta a criação sem salvar"; passam sozinhos e na rodada seguinte.
  A página de login em branco é `net::ERR_NETWORK_CHANGED` (troca de rede no
  Windows durante o carregamento dos módulos do Vite), aceita pelo usuário;
  falha com essa assinatura ganha nova rodada, sem investigar.
- **Aviso de desfazer que volta** (fase 15, revisor): o aviso fica guardado
  acima do roteador; ao voltar para a agenda da página de edição sem salvar, o
  aviso antigo reaparece com mais 8 s.
- **Respostas fora de ordem** (fase 15, revisor): uma operação lenta que termina
  depois de uma mais nova é a última a registrar; o aviso aponta uma alteração
  que já não é a última, e o Desfazer mostra "Não foi possível desfazer". A
  correção seria o `registrar` ignorar um id menor que o da `ultima`. Sem fase,
  por decisão do usuário (escopo da v2, §8).
- **Volta depois de criar pela página completa** (fase 13, achada na 16): o
  retorno usa a data digitada, não a do início da série. Criar "dias úteis"
  num domingo pela visão Dia volta a um dia em que a tarefa não aparece; o
  design §5.7 diz "na data da tarefa".
- **Popover do "+N mais" sem marca acessível de hoje** (fase 17, revisor): o
  número do dia em `_PopoverDia.tsx` marca hoje só pela classe `bg-hoje`, sem
  `aria-current`, e por isso não tem E2E da virada. Fica para uma fase que
  mexa na grade mensal.
- **Ocorrência que some com "Todas"** (fase 18): quando o "após N" ou o `em`
  termina a série antes da ocorrência editada ou arrastada, ela some sem 422.
  Acontece no arraste sem regra nova (dias 29 a 31, 29/02, semanal a cada N
  semanas) e, mais vezes, com uma regra nova com "após N": diária desde
  01/01, "Todas" na de 06/10 com "primeira terça, 5 vezes" faz a série ir de
  06/01 a 05/05. É o que o contrato manda; o usuário decide se aceita.
  Detalhe no handoff 18, seção "A ocorrência pode sumir depois de salvar".
- **Dias úteis com "Todas" e a data mudada** (fase 19, revisor): a regra vai
  como veio e a série recomeça no início andado *d* dias. Na de segunda a
  sexta desde 05/10, com a de 07/10 levada a 09/10, os dias 05/10 e 06/10
  somem; as conclusões que andam *d* dias e caem no fim de semana também
  somem (qui 08/10 +2 cai no sáb 10/10), o que muda a produtividade de uma
  semana passada. Antes da 19 elas sobreviviam. É o comportamento decidido
  (design §3.1); vai junto de "Ocorrência que some com Todas", para o
  usuário decidir.
- **Senha na linha de comando** (fase 16): o `pnpm usuario:criar` deixa a senha
  no histórico do PowerShell; o README avisa e ensina a apagar. Numa fase
  futura, o script pode pedir a senha.
