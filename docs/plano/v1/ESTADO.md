# Estado do plano — v1

> **Versão fechada** (tag `v1.0`). Fica como registro e não muda mais. Só o
> coordenador escrevia aqui; os subcoordenadores, cada um na sua vaga, só
> liam. Protocolos em
> [.claude/commands/continuar.md](../../../.claude/commands/continuar.md)
> (coordenador) e [.claude/agents/subcoordenador.md](../../../.claude/agents/subcoordenador.md).

**Em andamento:** — · **Plano concluído** (todas as fases ✅) · **Vagas:** removidas
**Última atualização:** 12/10/2026 · **Último commit integrado:** `17c3cbb` (fase 16)

> **Próximo:** montar o plano da v2 (categorias, término e
> Análise), decidida em 12/10/2026 e descrita em
> [v2/escopo.md](../v2/escopo.md). Ainda não há contratos. A
> ordem está no §8 de lá: primeiro uma fase de correções (virada da
> meia-noite e repetição com "Todas"), depois as fases da versão. O que
> muda no `design.md` está no §11 de lá.

---

## Antes de começar — com você

O coordenador confere esta lista antes da fase 00 e para se faltar algo.

- [x] **Seção "O que é esse projeto" do `CLAUDE.md`** escrita (a pedido do
  usuário, em 06/10/2026).
- [x] **Dois bancos criados** no PostgreSQL 18 local: o de desenvolvimento
  (sugestão: `agenda`) e o de testes (sugestão: `agenda_teste`). Basta que
  existam. O schema é a fase 00 que aplica. *(criados pelo coordenador em
  06/10/2026: `agenda` e `agenda_teste`, UTF8, usuário `postgres`.)*
- [x] **`api/.env.development` completo**, copiado de
  `.env.development.example`:
  - `ENVIRONMENT=development` e `DB_NAME` do banco de desenvolvimento;
  - `PORT=4000`;
  - `JWT_EXPIRACAO=30d` e `COOKIE_MAX_AGE_MS=2592000000` (sessão de 30 dias);
  - `JWT_SECRET` (gere com `pnpm jwt:gerar`) e `PEPPER` próprios.
- [x] **`api/.env.test` completo**, copiado de `.env.test.example`:
  - `ENVIRONMENT=test` e `DB_NAME` do banco de testes, **diferente** do de
    desenvolvimento;
  - **`PORT=4001`**, para os testes não colidirem com o seu `pnpm dev`;
  - `ORIGIN=http://localhost:4173`;
  - `JWT_SECRET` e `PEPPER` próprios, diferentes dos de desenvolvimento.

---

## Fases

Uma fase ⬜ fica **pronta** quando todas as fases da coluna "Depende de"
estão ✅. Ela começa assim que houver vaga livre, sem esperar as outras.
Fora a 01, nenhuma fase começa antes de a 01b estar ✅, porque é ela que
abre as vagas.

| # | Fase | Depende de | Situação | Vaga | Commit | Handoff |
|---|---|---|---|---|---|---|
| 00 | [Fundação e trilhos de teste](fases/00-fundacao.md) | — | ✅ concluída | — | `69274ae` | [00](handoffs/00-fundacao.md) |
| 01 | [Riscos técnicos](fases/01-riscos.md) | 00 | ✅ concluída | — | `9de31e4` | [01](handoffs/01-riscos.md) |
| 01b | [Vagas para fases em paralelo](fases/01b-vagas.md) | 01 | ✅ concluída | — | `45adc4f` | [01b](handoffs/01b-vagas.md) |
| 02 | [Tarefas avulsas na API](fases/02-tarefas-avulsas.md) | 00 | ✅ concluída | — | `f24a76b` | [02](handoffs/02-tarefas-avulsas.md) |
| 03 | [Motor de repetição](fases/03-motor-repeticao.md) | 01 | ✅ concluída | — | `906af6c` | [03](handoffs/03-motor-repeticao.md) |
| 04 | [Repetidas: criar, listar, concluir, excluir](fases/04-repetidas-basico.md) | 02, 03 | ✅ concluída | — | `7ec69b5` | [04](handoffs/04-repetidas-basico.md) |
| 05 | [Repetidas: editar e mover com escopo](fases/05-repetidas-escopos.md) | 04 | ✅ concluída | — | `5bd588e` | [05](handoffs/05-repetidas-escopos.md) |
| 06 | [Produtividade na API](fases/06-produtividade-api.md) | 04 | ✅ concluída | — | `48b6fbd` | [06](handoffs/06-produtividade-api.md) |
| 07 | [Desfazer na API](fases/07-desfazer-api.md) | 05 | ✅ concluída | — | `6139aac` | [07](handoffs/07-desfazer-api.md) |
| 08 | [Login e casca](fases/08-login-casca.md) | 01 | ✅ concluída | — | `9cdfe1a` | [08](handoffs/08-login-casca.md) |
| 09 | [Visões Dia e Semana](fases/09-visoes-dia-semana.md) | 04, 08 | ✅ concluída | — | `caf5695` | [09](handoffs/09-visoes-dia-semana.md) |
| 10 | [Visão Mês](fases/10-visao-mes.md) | 09 | ✅ concluída | — | `37a57a1` | [10](handoffs/10-visao-mes.md) |
| 11 | [Produtividade na tela](fases/11-produtividade-tela.md) | 06, 10 | ✅ concluída | — | `3f42876` | [11](handoffs/11-produtividade-tela.md) |
| 12 | [Criar, ver, concluir e excluir](fases/12-criar-detalhes.md) | 07, 11 | ✅ concluída | — | `3b0745f` | [12](handoffs/12-criar-detalhes.md) |
| 13 | [Página de edição e repetição](fases/13-edicao-repeticao.md) | 05, 12 | ✅ concluída | — | `c3740d2` | [13](handoffs/13-edicao-repeticao.md) |
| 14 | [Arrastar e soltar](fases/14-arrastar.md) | 01, 05, 12 | ✅ concluída | — | `02f90bc` | [14](handoffs/14-arrastar.md) |
| 15 | [Desfazer na tela](fases/15-desfazer-tela.md) | 07, 14 | ✅ concluída | — | `ab3c826` | [15](handoffs/15-desfazer-tela.md) |
| 16 | [Ponta a ponta e entrega](fases/16-entrega.md) | 13, 15 | ✅ concluída | — | `17c3cbb` | [16](handoffs/16-entrega.md) |

Situações: ⬜ a fazer · 🔄 em andamento (a coluna Vaga diz onde) ·
⛔ bloqueada (o motivo fica em Pendências) · ✅ concluída (integrada na
`main`)

O caminho mais longo, que dita a duração do plano, é 01b → 03 → 04 → 09 →
10 → 11 → 12 → 14 → 15 → 16. O resto roda ao lado dele.

---

## Vagas

Cada vaga é uma worktree do git fora do repositório, com o branch da fase,
e com banco de testes e portas próprios no `api/.env.test` dela. Nenhuma tem
`api/.env.development`. O coordenador as monta depois da fase 01b, pela
receita do handoff dela. São no máximo três fases ao mesmo tempo, uma por
vaga.

| Vaga | Pasta | Banco de testes | API de teste | App de teste | Fase |
|---|---|---|---|---|---|
| principal | este repositório | `agenda_teste` | 4001 | 4173 | — (só a 01 e a 01b rodaram aqui) |
| 1 | `../agenda-vagas/1` | `agenda_teste_1` | 4011 | 4183 | — (removida) |
| 2 | `../agenda-vagas/2` | `agenda_teste_2` | 4021 | 4193 | — (removida) |
| 3 | `../agenda-vagas/3` | `agenda_teste_3` | 4031 | 4203 | — (removida) |

---

## Marcos

- **API completa** (00 a 07 ✅): toda regra (tarefas, repetição com
  escopos, produtividade, desfazer) existe e está testada pela API, sem uma
  linha de tela.
- **Ver a agenda** (08 a 11 ✅): você abre `pnpm dev`, faz login e vê suas
  tarefas nas três visões, com a produtividade. Ainda não dá para editar
  pela tela.
- **Agenda completa** (até a 15 ✅).
- **Entrega** (16 ✅): provada ponta a ponta, conferida contra o design e com
  o README escrito.

Como as fases andam em paralelo, a tela começa antes de a API acabar: o
marco "Ver a agenda" pode chegar com a 07 ainda rodando.

## Pendências abertas

*(o coordenador registra aqui o que uma fase deixou para trás e ainda não
foi resolvido, a partir do relatório do subcoordenador)*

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
  com código 0. Não se repetiu; talvez duas vagas rodando o Semgrep ao mesmo
  tempo. Se voltar com código ≠ 0, comece por aí. *(Repetiu na integração
  da 08, com a vaga 1 rodando a 04 ao mesmo tempo: código 0, 0 findings.)*
- **"Sair" com a rede fora** (fase 08, revisor): o `sair()` relança o erro e
  vira promessa rejeitada sem tratamento no menu, e o cookie fica: a tela
  mostra o login, mas um reload devolve a sessão.
- **O Semgrep só vê arquivos que o git rastreia** (fase 05, revisor): no
  `check:static`, arquivo novo só é examinado depois do `git add`, então o
  "0 achados" de um construtor não cobre o que ele criou. Em toda fase, dê
  `git add` antes de validar.
- **Mensagem com o campo errado** (fase 05, revisor): o 422 "a serie ficaria
  sem nenhuma ocorrencia visivel" sai com o prefixo `repeticao:` mesmo quando
  a causa é o deslocamento de um "todas" sem repetição nova. Caso raríssimo.
- **Falha de carga sem aviso** (fase 09): um 500 ou a rede fora no
  `GET /ocorrencias` deixa a grade vazia e só marca `falhou`; falta mostrar
  isso na tela. Na falha, o painel de produtividade mostra "—", igual ao de
  "nada conta"; só a dica do indicador do cabeçalho diferencia (fase 11).
  Também não aparece aviso quando uma operação falha depois que o usuário já
  abriu outro popover (fase 12).
- **Faixa expandida sem limite de altura** (fase 09, revisor): com ~27 ou mais
  tarefas sem hora num dia ela aperta a grade, e com ~31 a grade some. O
  Google limita a altura e rola a faixa por dentro.
- **Virada da meia-noite** (fase 09, revisor): a linha da hora passa para o
  dia novo, mas o destaque de hoje no cabeçalho e no minicalendário só muda
  no próximo render da rota.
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
  terceira precisar dela (a 12, por exemplo), desça-a para
  `entities/ocorrencia`.
- **Operação durante um desfazer** (fase 07, revisor): a restauração apaga e
  reinsere a linha de `tarefa`, então uma operação sobre a mesma tarefa que
  espere a trava do desfazer responde 404 para uma tarefa que existe. Janela
  de milissegundos, um usuário só. Se voltar a importar, restaurar com
  `update` quando a linha já existe.
- **Imagens antigas do diário** (fase 07, revisor): coluna nova em `tarefa` ou
  `ocorrencia` volta nula ao desfazer uma alteração gravada antes dela (e dá
  500 se for `not null`); tabela filha de `tarefa` é apagada ao desfazer. Quem
  fizer essas migrações completa ou apaga o diário, ou estende `capturar` e
  `restaurar`.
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
- **Repetição que depende da data, numa série** (fase 13, revisor): a tela
  calcula os atalhos pela data mostrada, mas com "Todas" a API ancora a regra
  nova no início da série (numa diária desde 01/10, "Anual em 6 de outubro"
  na de 06/10 com "Todas" grava "Anual em 1 de outubro"). E a regra da série
  que não é atalho, depois de mudar a data, mostra um texto que só vale para
  "Esta tarefa". Lacuna de design e API.
- **Atalho enganoso numa ocorrência movida** (fase 13, revisor): numa
  ocorrência movida de série mensal ou anual, o atalho de mesma estrutura e
  outro sentido tira "Esta tarefa" e não salva nada da regra; e o Personalizar
  reaberto sobre regra ordinal mostra as opções do mês na data atual.
- **Ocorrência movida aberta pelo endereço** (fase 13): aberta direto pela
  URL, a página mostra a série na data original. Salvar continua certo.
- **Página de edição duplica a criação** (fase 13): `PESOS`, o campo de peso,
  os de data e hora e o início padrão repetem os de `features/criar-tarefa`.
- **E2E intermitente** (fases 13 e 15): com outra vaga rodando, já falharam a
  linha da hora 2 px fora (`grade-horarios.spec.ts:211`) e, uma vez, "o clique
  fora descarta a criação sem salvar"; passam sozinhos e na rodada seguinte.
  A página de login em branco foi explicada na 15: `net::ERR_NETWORK_CHANGED`
  (troca de rede no Windows durante o carregamento dos módulos do Vite), aceita
  pelo usuário; falha com essa assinatura ganha nova rodada, sem investigar. A
  corrida do `fixarRelogio` foi corrigida na 15 (`MARGEM_INSTALACAO_MS`).
- **Aviso de desfazer que volta** (fase 15, revisor): o aviso fica guardado
  acima do roteador; ao voltar para a agenda da página de edição sem salvar, o
  aviso antigo reaparece com mais 8 s. (A metade "depois de sair e entrar" foi
  corrigida na fase 16.)
- **Respostas fora de ordem** (fase 15, revisor): uma operação lenta que termina
  depois de uma mais nova é a última a registrar; o aviso aponta uma alteração
  que já não é a última, e o Desfazer mostra "Não foi possível desfazer". A
  correção seria o `registrar` ignorar um id menor que o da `ultima`.
- **Volta depois de criar pela página completa** (fase 13, achada na 16): o
  retorno usa a data digitada, não a do início da série. Criar "dias úteis"
  num domingo pela visão Dia volta a um dia em que a tarefa não aparece; o
  design §5.7 diz "na data da tarefa".
- **Senha na linha de comando** (fase 16): o `pnpm usuario:criar` deixa a senha
  no histórico do PowerShell; o README avisa e ensina a apagar. Numa fase
  futura, o script pode pedir a senha.

**Candidatas a uma fase 17** (detalhe no handoff 16): respostas fora de ordem
no desfazer, a virada da meia-noite com a página aberta e a repetição que
depende da data com "Todas". *(12/10/2026: o usuário decidiu que a virada da
meia-noite e a repetição com "Todas" viram uma fase de correções antes da
próxima versão, `docs/plano/v2/escopo.md` §8. As respostas fora de ordem ficam aqui, sem
fase.)*
