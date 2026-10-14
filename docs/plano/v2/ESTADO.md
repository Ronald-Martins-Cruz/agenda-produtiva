# Estado do plano — v2

> Só o coordenador escreve aqui, na worktree principal; os subcoordenadores,
> cada um na sua vaga, só leem. Protocolos em
> [.claude/commands/continuar.md](../../../.claude/commands/continuar.md)
> (coordenador) e [.claude/agents/subcoordenador.md](../../../.claude/agents/subcoordenador.md).
> O que a versão pede está no [escopo.md](escopo.md); as decisões da
> montagem, no [decisoes.md](decisoes.md).

**Em andamento:** 22 (vaga 1, resolvendo o rebase), 25 (vaga 2) · **Vagas:** montadas
**Última atualização:** 14/10/2026 · **Último commit integrado:** `104fd35` (fase 24)

---

## Antes de começar — com você

O coordenador confere esta lista antes da fase 20 e para se faltar algo.

- [x] **Os bancos e os `.env` da v1** continuam valendo: o banco de
  desenvolvimento, o de testes e os `api/.env.development` e `api/.env.test`
  completos (`ESTADO.md` da v1). A v2 não pede variável nova.
- [x] **Nenhuma tarefa no banco de desenvolvimento até a v2 acabar**
  (escopo §7, decisão 19). A migração `007`, da fase 27, para se houver
  alguma, sem mudar nada. O coordenador não confere isso antes, porque não lê
  o banco de desenvolvimento. Se a `007` parar na integração da 27, o
  coordenador registra em Pendências e avisa você. O resto do plano segue,
  porque as vagas usam os bancos de teste.

---

## Fases

Uma fase ⬜ fica **pronta** quando todas as fases da coluna "Depende de"
estão ✅. Ela começa assim que houver vaga livre, sem esperar as outras.

| # | Fase | Depende de | Situação | Vaga | Commit | Handoff |
|---|---|---|---|---|---|---|
| 20 | [Categorias na API](fases/20-categorias-api.md) | — | ✅ concluída | — | `3159efe` | [20](handoffs/20-categorias-api.md) |
| 21 | [Término na API](fases/21-termino-api.md) | — | ✅ concluída | — | `0888b73` | [21](handoffs/21-termino-api.md) |
| 22 | [A tarefa ganha categoria, na API](fases/22-categoria-na-tarefa-api.md) | 20, 21 | 🔄 em andamento | 1 | — | — |
| 23 | [Gaveta de navegação](fases/23-gaveta.md) | — | ✅ concluída | — | `f64cefc` | [23](handoffs/23-gaveta.md) |
| 24 | [A grade desenha a duração](fases/24-grade-duracao.md) | 20, 21 | ✅ concluída | — | `104fd35` | [24](handoffs/24-grade-duracao.md) |
| 25 | [Término no popover, na página e nos detalhes](fases/25-termino-tela.md) | 24 | 🔄 em andamento | 2 | — | — |
| 26 | [Tela de Categorias](fases/26-tela-categorias.md) | 20, 23 | ✅ concluída | — | `948010a` | [26](handoffs/26-tela-categorias.md) |
| 27 | [Categoria obrigatória](fases/27-categoria-obrigatoria.md) | 22, 25, 26 | ⬜ a fazer | — | — | — |
| 28 | [A cor da categoria na agenda](fases/28-cores-agenda.md) | 22, 25, 26 | ⬜ a fazer | — | — | — |
| 29 | [Análise na API](fases/29-analise-api.md) | 22 | ⬜ a fazer | — | — | — |
| 30 | [Análise: período, alternador e tabela](fases/30-analise-tela.md) | 23, 26, 29 | ⬜ a fazer | — | — | — |
| 31 | [Gráficos da Análise e pizza da barra lateral](fases/31-analise-graficos.md) | 30 | ⬜ a fazer | — | — | — |
| 32 | [Ponta a ponta e entrega](fases/32-entrega.md) | 27, 28, 31 | ⬜ a fazer | — | — | — |

Situações: ⬜ a fazer · 🔄 em andamento (a coluna Vaga diz onde) ·
⛔ bloqueada (o motivo fica em Pendências) · ✅ concluída (integrada na
`main`)

O caminho mais longo é 20/21 → 22 → 29 → 30 → 31 → 32: seis fases em fila. A
20, a 21 e a 23 começam juntas. Depois delas, a 22, a 24 e a 26; a 25 e a 29
vêm em seguida, e a 27, a 28 e a 30 rodam lado a lado no fim.

**Migrações:** `005` (fase 20), `006` (fase 21) e `007` (fase 27). A 005 e a
006 podem chegar à `main` em qualquer ordem.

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
| 1 | `../agenda-vagas/1` | `agenda_teste_1` | 4011 | 4183 | 22 |
| 2 | `../agenda-vagas/2` | `agenda_teste_2` | 4021 | 4193 | 25 |
| 3 | `../agenda-vagas/3` | `agenda_teste_3` | 4031 | 4203 | — |

---

## Marcos

- **Categorias de pé** (20, 23 e 26 ✅): a gaveta leva à tela Categorias, onde
  a lista inicial aparece e se ajusta.
- **O bloco tem o tamanho da tarefa** (21, 24 e 25 ✅): o término se escolhe na
  criação e na edição, e a grade desenha do início ao término, inclusive
  atravessando a meia-noite.
- **Toda tarefa tem categoria** (22 e 27 ✅): a criação e a edição pedem a
  categoria, e a migração `007` está no banco de desenvolvimento.
- **A agenda colorida** (28 ✅): os blocos têm a cor da categoria, e os
  detalhes dizem qual é.
- **Análise** (29, 30 e 31 ✅): planejado, concluído e cumprimento por
  categoria, em pontos e em horas, com as pizzas, as barras e o detalhe; a
  pizza do planejado na barra lateral.
- **Entrega** (todas ✅): tag `v2.0`.

## Pendências abertas

*(o coordenador registra aqui o que uma fase deixou para trás e ainda não
foi resolvido, a partir do relatório do subcoordenador)*

- **Fase 22 pronta, falta integrar** (14/10/2026): o commit `decc30b` do
  branch `fase/22-categoria-na-tarefa-api`, na vaga 1, passou na verificação
  completa do construtor (741 testes da API, 178 do E2E) e na revisão. O
  rebase sobre a `main` `948010a` conflita só em `docs/plano/v2/decisoes.md`
  (as seções novas das fases 22 e 26 no fim; a `main` agora tem também a 24,
  `104fd35`). **Atenção ao revalidar:** o `categorias.spec.ts` da 26 exclui
  "Carreira" (com Concursos, Faculdade e Trabalho) e "Sono" esperando
  sucesso; se a massa da 22 puser tarefa numa delas, o E2E quebra (aviso da
  fase 24). A massa `040` da 24 usa só Habilidades sociais, Aparência,
  Tratamento da dor, Atividade física e Alimentação. Parado a pedido do usuário,
  para poupar tokens. Ao retomar: devolver ao subcoordenador da 22 (ou a um
  novo, na vaga 1) para resolver e revalidar, e integrar. Sem migração. Ao
  integrar, mover para baixo as três pendências marcadas "(fase 22)".
- **Vigia da manhã sem o guarda do botão** (fase 24, revisor): o `pointermove`
  de `mover-tarefa/ui/_usePressionarSemArrastar.ts` não confere `ev.buttons`.
  Se o `pointerup` se perder, o próximo clique de verdade é engolido uma vez.
  O conserto é o guarda do `useArraste`.
- **API de teste cai com `ECONNRESET`** (fase 24): o pool do `pg` não tem
  `on("error")`, e um reset do Postgres num cliente ocioso derruba a API e o
  resto da suíte E2E. Na fase 26, o Postgres compartilhado entrou uma vez em
  recuperação (`57P03`) durante o E2E.
- **Fantasma sobre a faixa** (fase 24, revisor): ao arrastar uma tarefa longa
  para a faixa "dia inteiro", o fantasma fica com a altura do bloco. Só visual.
- **§5.5 sem o fantasma de 1 h** (fase 24): fica para a fase 25, que reescreve
  o §5.5.
- **As duas partes da meia-noite têm o mesmo nome acessível** (fase 24): os
  E2E das fases 25, 28 e 32 procuram o bloco dentro da coluna. As fases 27,
  28 e 30 não excluem as cinco subcategorias da massa `040` nem FAR e Saúde.
- **Categoria conferida fora da transação** (fase 22, revisor): o
  `GestorTarefa` lê a categoria pelo repositório da fase 20, fora da
  transação da tarefa. Numa corrida, uma categoria excluída entre a
  conferência e a escrita dá 500, e cada `PATCH` segura dois clientes do pool.
  O conserto é ler pela conexão da transação.
- **Frase do 409 da arquivada duplicada** (fase 22): igual em `GestorTarefa`
  e em `GestorCategoria`. Quem mudar uma muda a outra, ou exporta uma comum.
- **Excluir com "Esta tarefa" limpa a edição** (fase 22, muda a fase 05):
  antes, a ocorrência excluída prendia a categoria e a exclusão da categoria
  era recusada. O design §8.3 já descreve isso. `PATCH` com
  `categoriaId: null` já responde 422; a 27 só torna obrigatório no `POST`.

Vêm da v1 e da v1.1 e continuam valendo, copiadas na montagem do plano. As
que uma fase da v2 resolve dizem qual.

- **Imagens antigas do diário** (fase 07, revisor): coluna nova em `tarefa` ou
  `ocorrencia` volta nula ao desfazer uma alteração gravada antes dela (e dá
  500 se for `not null`). *Resolvida pelas migrações da v2:* a `005` só traz
  colunas nulas, e a `006` e a `007` limpam o diário (decisões da montagem).
- **Comentários com "barra lateral" e "minicalendário"** (fase 23, revisor):
  continuam em `features/produtividade` (README, `PainelProdutividade`,
  `_SeletorData`, `_CabecalhoDoSeletor`, `_GradeDoSeletor`), no comentário do
  `SEMANAS_SELETOR_DATA` e no nome de um cenário do `produtividade.spec.ts`.
  *A fase 30, dona da calculadora, limpa.*
- **Popover do "+N mais" sem marca acessível de hoje** (fase 17, revisor): o
  número do dia em `_PopoverDia.tsx` marca hoje só pela classe `bg-hoje`, sem
  `aria-current`. *Entra na fase 28, que mexe nesse popover.*
- **Página de edição duplica a criação** (fase 13): `PESOS`, o campo de peso,
  os de data e hora e o início padrão repetem os de `features/criar-tarefa`.
  *As fases 25 e 27 põem o término e a categoria num lugar só; a duplicação
  que já existe continua.*
- **Spec do migrador com lacunas** (fase 00, revisor): o caso "migração que
  falha não deixa rastro" passaria sem o `begin`/`rollback`; o caso "em
  ordem" não detecta a falta do `sort`; e nenhum teste fixa que o hash de um
  arquivo em LF não muda. Fortalecer quando alguém mexer em
  `api/scripts/migrar.cjs`.
- **Parser de `date[]`** (fase 00, revisor): os ramos `'{}'` → `[]` e `NULL`
  não têm teste; array de duas dimensões ou com limites volta lixo sem erro.
  Se uma fase usar `date[]` além de `array_agg` simples, troque pelo
  `arrayParser` do `pg-types` e cubra os ramos.
- **Semgrep com erro intermitente** (fase 03): uma rodada do `check:static`
  imprimiu "config files produced errors", mas saiu com código 0. Na fase 16,
  um `PermissionError` em `C:\Users\ronal\.semgrep\settings.yml`, com outra
  vaga rodando o Semgrep. Na fase 20, uma rodada saiu com código 2, com as
  outras vagas rodando o Semgrep; as duas seguintes saíram com 0. Se voltar
  com código ≠ 0, comece por aí.
- **O Semgrep só vê arquivos que o git rastreia** (fase 05, revisor): arquivo
  novo só é examinado depois do `git add`. Em toda fase, dê `git add` antes de
  validar.
- **"Sair" com a rede fora** (fase 08, revisor): o `sair()` relança o erro e
  vira promessa rejeitada sem tratamento no menu, e o cookie fica.
- **Falha de carga sem aviso** (fase 09): um 500 ou a rede fora no
  `GET /ocorrencias` deixa a grade vazia e só marca `falhou`. Na falha, o
  painel de produtividade mostra "—". Também não aparece aviso quando uma
  operação falha depois que o usuário já abriu outro popover (fase 12).
- **Faixa expandida sem limite de altura** (fase 09, revisor): com ~27 ou mais
  tarefas sem hora num dia ela aperta a grade, e com ~31 a grade some.
- **Teste de custo da produtividade com folga curta** (fase 06): a folga é de
  ~1,8× e pode reprovar sob a carga de E2E de outras vagas. Se reprovar, rode
  de novo e registre; não afrouxe o limite. *A fase 29 mede a Análise do mesmo
  jeito.*
- **Regra duplicada na soma** (fase 06): o que conta no período tem duas
  cópias em `SomaDoPeriodo` (`somar` e `somarVarias`), e o peso da editada
  também (`percorrerPesos` e `ocorrenciaDaSerie`). Um teste de equivalência e
  a referência pela rota as prendem; quem mexer numa mexe na outra. *A fase 29
  não cria uma terceira cópia.*
- **Referência ingênua duplicada** (fase 06): a da fase 03 está copiada em
  `api/spec/modulos/produtividade/referenciaIngenua.ts`.
- **`nomeDaTarefa` duplicada** (fase 10): está em `features/grade-horarios` e
  em `features/grade-mensal`. Se uma terceira precisar dela, desça-a para
  `entities/ocorrencia`.
- **Operação durante um desfazer** (fase 07, revisor): uma operação sobre a
  mesma tarefa que espere a trava do desfazer responde 404. Janela de
  milissegundos.
- **"+N mais" do Mês com o fantasma** (fase 12, revisor): numa célula onde só
  cabe uma linha, o rótulo vira "+(n+1) mais" com só n escondidas.
- **Excluir duas vezes a mesma tarefa** (fase 12, revisor): com o `DELETE`
  pendente, excluir de novo dá 404 e uma mensagem de erro.
- **Decisão de produto em aberto** (fase 12): com a criação ou os detalhes
  abertos, um clique num horário vazio fecha o popover e abre a criação ali; o
  Google só fecha.
- **Arraste durante um movimento pendente, ordem otimista no Mês e na faixa,
  recarga atropelada, arraste sem limpeza na desmontagem, toque e rolagem
  automática** (fase 14, revisor): janelas curtas e uso com mouse; nenhuma
  perde dado.
- **Fechar a aba com mudança não salva** (fase 13): sem `beforeunload`.
- **Atalho enganoso numa ocorrência movida** (fase 13, revisor) e
  **ocorrência movida aberta pelo endereço** (fase 13).
- **E2E intermitente** (fases 13 e 15): a linha da hora 2 px fora
  (`grade-horarios.spec.ts:211`) e "o clique fora descarta a criação sem
  salvar"; passam sozinhos. A página de login em branco é
  `net::ERR_NETWORK_CHANGED`, aceita pelo usuário: nova rodada, sem
  investigar.
- **Aviso de desfazer que volta** (fase 15, revisor): ao voltar da página de
  edição sem salvar, o aviso antigo reaparece com mais 8 s.
- **Respostas fora de ordem** (fase 15, revisor): uma operação lenta que
  termina depois de uma mais nova é a última a registrar. Sem fase, por
  decisão do usuário (escopo da v2, §8).
- **Volta depois de criar pela página completa** (fase 13, achada na 16): o
  retorno usa a data digitada, não a do início da série.
- **Ocorrência que some com "Todas"** (fase 18) e **dias úteis com "Todas" e a
  data mudada** (fase 19, revisor): o comportamento decidido no design §3.1
  pode fazer a ocorrência editada ou arrastada sumir, e conclusões de semanas
  passadas sumirem. O usuário decide se aceita. Detalhe nos handoffs 18 e 19.
- **Tela de Categorias com a carga falhando** (fase 26, revisor): se a primeira
  carga falha, aparecem juntos "Não foi possível carregar as categorias." e
  "Nenhuma categoria ativa.". Se a ação passa e a recarga depois dela falha,
  a árvore antiga fica na tela sem aviso (`TelaCategorias.tsx`,
  `_useExecutar.ts`).
- **Lacunas de teste das categorias no app** (fase 26, revisor): nenhum E2E
  cobre a troca de usuário nem o sair e entrar, que busca de novo; o código
  está certo. O teste de contraste não confere se o `-foreground` existe, e um
  texto herdado do body poderia passar.
- **Corridas nas categorias** (fase 20, revisor): as checagens do
  `GestorCategoria` rodam fora da transação. Mover uma subcategoria para A
  enquanto A é arquivada pode deixá-la ativa sob a arquivada; nome repetido
  numa corrida, ou tarefa criada entre a checagem e o `delete`, dá 500. Com
  um usuário e chamadas em sequência, o risco é baixo.
- **Lacunas de teste da 005** (fase 20, revisor): o laço da `005` sobre os
  usuários existentes só foi conferido à mão, e nenhum teste fixa que o
  `cadastrar` desfaz o usuário quando a função da lista inicial falha.
- **Página de edição aberta pelo endereço acha a véspera** (fase 21, revisor):
  `_useCarregarEdicao.ts` lê o `GET /ocorrencias`, que agora traz a véspera
  que atravessa a meia-noite. Acha a ocorrência que "Esta tarefa" levou para
  a véspera; antes mostrava a série. É mais correto e não aparece na agenda.
  As fases 24 e 25 sabem disso pelo handoff 21.
- **Senha na linha de comando** (fase 16): o `pnpm usuario:criar` deixa a senha
  no histórico do PowerShell; o README avisa e ensina a apagar.
