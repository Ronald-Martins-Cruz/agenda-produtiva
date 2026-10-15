# Estado do plano — v2

> Só o coordenador escreve aqui, na worktree principal; os subcoordenadores,
> cada um na sua vaga, só leem. Protocolos em
> [.claude/commands/continuar.md](../../../.claude/commands/continuar.md)
> (coordenador) e [.claude/agents/subcoordenador.md](../../../.claude/agents/subcoordenador.md).
> O que a versão pede está no [escopo.md](escopo.md); as decisões da
> montagem, no [decisoes.md](decisoes.md).

**Em andamento:** — · **Vagas:** removidas no fim da v2
**Última atualização:** 15/10/2026 · **Último commit integrado:** `12a3b6f` (fase 32) · **Tag:** `v2.0`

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
| 22 | [A tarefa ganha categoria, na API](fases/22-categoria-na-tarefa-api.md) | 20, 21 | ✅ concluída | — | `d8a43a5` | [22](handoffs/22-categoria-na-tarefa-api.md) |
| 23 | [Gaveta de navegação](fases/23-gaveta.md) | — | ✅ concluída | — | `f64cefc` | [23](handoffs/23-gaveta.md) |
| 24 | [A grade desenha a duração](fases/24-grade-duracao.md) | 20, 21 | ✅ concluída | — | `104fd35` | [24](handoffs/24-grade-duracao.md) |
| 25 | [Término no popover, na página e nos detalhes](fases/25-termino-tela.md) | 24 | ✅ concluída | — | `45d1b59` | [25](handoffs/25-termino-tela.md) |
| 26 | [Tela de Categorias](fases/26-tela-categorias.md) | 20, 23 | ✅ concluída | — | `948010a` | [26](handoffs/26-tela-categorias.md) |
| 27 | [Categoria obrigatória](fases/27-categoria-obrigatoria.md) | 22, 25, 26 | ✅ concluída | — | `b79d1ff` | [27](handoffs/27-categoria-obrigatoria.md) |
| 28 | [A cor da categoria na agenda](fases/28-cores-agenda.md) | 22, 25, 26 | ✅ concluída | — | `67214ba` | [28](handoffs/28-cores-agenda.md) |
| 29 | [Análise na API](fases/29-analise-api.md) | 22 | ✅ concluída | — | `e75f25f` | [29](handoffs/29-analise-api.md) |
| 30 | [Análise: período, alternador e tabela](fases/30-analise-tela.md) | 23, 26, 29 | ✅ concluída | — | `d950875` | [30](handoffs/30-analise-tela.md) |
| 31 | [Gráficos da Análise e pizza da barra lateral](fases/31-analise-graficos.md) | 30 | ✅ concluída | — | `d150db0` | [31](handoffs/31-analise-graficos.md) |
| 32 | [Ponta a ponta e entrega](fases/32-entrega.md) | 27, 28, 31 | ✅ concluída | — | `12a3b6f` | [32](handoffs/32-entrega.md) |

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
| 1 | `../agenda-vagas/1` | `agenda_teste_1` | 4011 | 4183 | — |
| 2 | `../agenda-vagas/2` | `agenda_teste_2` | 4021 | 4193 | — |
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
- **Ano nas pontas do calendário** (fase 30, revisor): em
  `/analise/ano/9999/1/1`, "Próximo ano" lança `RangeError` no clique e nada
  acontece; o mesmo vale para "Ano anterior" em `/analise/ano/1/2/1`
  (`entities/visao/model/periodoDaAnalise.ts:93-95`). Escolher Personalizado a
  partir do Ano 9999, ou de uma semana que começa antes de 01/02/0001, gera uma
  URL que não vale e leva à semana de hoje.
- **A Análise pede `GET /produtividade/dias` sem usar** (fase 30): o
  indicador reaproveita o `ProvedorProdutividade`, que sempre pede os dias. O
  conserto é tornar os dias opcionais em `entities/produtividade`.
- **Resto da calculadora em `entities/produtividade`** (fase 30, revisor):
  ninguém mais lê os campos `hoje` e `versao` do `ValorProdutividade`, e o
  comentário da linha 23 de `ValorProdutividade.ts` ainda fala da calculadora.
- **Regra do Personalizado em duas cópias** (fase 30, revisor):
  `personalizadoDe` em `entities/visao` (a URL) e `validarPeriodo` em
  `features/analise` (os campos, com as mensagens). Hoje dão o mesmo resultado.
- **Massa da Análise** (fase 30): `api/sql/teste/050-analise.sql`, usuário 5
  (`usuario.analise@example.com`), categorias 50 a 61 e tarefas 60 a 75. A
  primeira categoria criada pela API tem id 62, e o primeiro usuário, o 6.
- **Concluída esmaecida nos popovers** (fase 28, revisor): a cor da concluída
  se mistura com `--background`, mas os popovers do "+N mais" e dos detalhes
  usam `--popover`. No escuro, o bloco concluído fica mais escuro que o fundo
  do popover. Só visual.
- **Candidatas a fase futura** (veredito da fase 32): `pool.on("error")` (o
  `ECONNRESET` também derruba o `pnpm dev`), o guarda do botão na vigia da
  manhã, o `TS2352` com o `tsc` dos specs no `check:static`, a limpeza do resto
  da calculadora em `entities/produtividade`, e o `api/docs/openapi.html`, que
  nunca é regenerado (apagar ou ganhar um comando). As outras pendências ficam
  aceitas, cada uma com o motivo no handoff 32.
- **VERSOES-INSTALADAS incompleto** (fase 32): o `app/VERSOES-INSTALADAS.md`
  não lista o `cmdk` 1.1.1 nem o `@fontsource-variable/roboto` 5.3.0. A linha
  do `recharts` já entrou.
- **Comentário velho na massa** (fase 32, revisor):
  `api/sql/teste/007-categorias.sql:16` diz que a primeira categoria criada
  pela API tem id 50. Desde a `050-analise.sql` é o 62.
- **Specs do app fora do typecheck** (fase 32, revisor): o `tsc -b` não
  confere `app/spec/**`, porque o `spec/tsconfig.json` não está nas
  `references`. Hoje está limpo. É o par, no app, do spec da API fora da
  verificação.
- **"Mais opções" sem page object** (fase 32, revisor): quatro specs acham o
  botão direto. É candidato a um localizador no `PopoverCriacao`.
- **`react-is` emprestado** (fase 31, revisor): o peer do Recharts é
  satisfeito pelo `react-is@16.13.1` que vem do `eslint-plugin-react`. Com
  React 19, um `<Cell>` dentro de fragmento é descartado sem erro. Se alguém
  precisar de fragmento num gráfico, `react-is@19` resolve.
- **`chart.tsx` com o import trocado** (fase 31): um `shadcn add chart
  --overwrite` volta ao `{ cn } from "cn"` e traz de novo o pacote `cn`.
- **Tons que se repetem** (fase 31, revisor): o tom sai da posição da
  subcategoria na árvore, num ciclo de quatro. Numa categoria com cinco ou
  mais subcategorias, a 1ª e a 5ª têm o mesmo tom. A lista inicial tem no
  máximo três.
- **Sobras da fase 31:** a skill `web-design-guidelines` não foi aplicada
  porque não havia rede.
- **A Agenda pede `GET /analise` a cada carga** (fase 31): é a pizza da gaveta.
- **Bancos de teste parados na 006 com a massa** (fase 27): o seed aplica as
  migrações antes de limpar a massa, e a guarda da 007 o barra. Rode
  `pnpm -C api db:recriar:teste` uma vez em cada cópia que passar pela 27
  (a principal já foi recriada).
- **Spec da API com erro de tipo fora da verificação** (fase 27):
  `tsc -p api/spec/tsconfig.json` aponta um `TS2352` antigo em
  `api/spec/modulos/alteracao/GestorAlteracao.spec.ts:421`. O Vitest e o
  `check:static` não conferem os tipos dos specs.
- **A duração se perde quando o Início passa por vazio** (fase 25, revisor):
  numa tarefa de 14:00 a 16:30, apagar a hora do Início e digitar "15" dá
  15:00 a 16:00, e não 15:00 a 17:30 (`entities/tarefa/model/horario.ts`,
  `comInicio`). A tela mostra antes de salvar.
- **O texto do fantasma repete o do bloco** (fase 25, revisor):
  `_BlocoFantasma.tsx` refaz a marcação de duas linhas de `_TextoDoBloco.tsx`.
  Se a 28 mudar o texto do bloco, o fantasma não acompanha sozinho, e ele fica
  neutro.
- **As duas partes da meia-noite têm o mesmo nome acessível** (fase 24): os
  E2E das fases 25, 28 e 32 procuram o bloco dentro da coluna. As fases 27,
  28 e 30 não excluem as cinco subcategorias da massa `040` nem FAR e Saúde.
- **Regra da massa do usuário 1** (fases 22 e 24): o `categorias.spec.ts` da
  26 exclui Carreira (com Concursos, Faculdade e Trabalho) e Sono esperando
  sucesso. Tarefa do usuário 1 na massa só em Saúde, FAR, Alimentação,
  Atividade física, Tratamento da dor, Aparência e Habilidades sociais. Vale
  para as fases 25, 27 e 28; a 27 troca o `page.route` da 26 por uma tarefa
  real numa delas.
- **Categoria conferida fora da transação** (fase 22, revisor): o
  `GestorTarefa` lê a categoria pelo repositório da fase 20, fora da
  transação da tarefa. Numa corrida, uma categoria excluída entre a
  conferência e a escrita dá 500, e cada `PATCH` segura dois clientes do pool.
  O conserto é ler pela conexão da transação.
- **Frase do 409 da arquivada duplicada** (fase 22): igual em `GestorTarefa`
  e em `GestorCategoria`. Quem mudar uma muda a outra, ou exporta uma comum.

Vêm da v1 e da v1.1 e continuam valendo, copiadas na montagem do plano. As
que uma fase da v2 resolve dizem qual.

- **Imagens antigas do diário** (fase 07, revisor): coluna nova em `tarefa` ou
  `ocorrencia` volta nula ao desfazer uma alteração gravada antes dela (e dá
  500 se for `not null`). *Resolvida pelas migrações da v2:* a `005` só traz
  colunas nulas, e a `006` e a `007` limpam o diário (decisões da montagem).
- **Página de edição duplica a criação** (fase 13): `PESOS`, o campo de peso,
  os de data e hora e o início padrão repetem os de `features/criar-tarefa`.
  *As fases 25 e 27 põem o término e a categoria num lugar só; a duplicação
  que já existe continua. O par Início/Término já está uma vez só, em
  `entities/tarefa/ui/CamposHorario.tsx` (fase 25), e a categoria em
  `entities/tarefa/ui/CampoCategoria.tsx` (fase 27).*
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
- **Regra duplicada na soma** (fase 06, reduzida na 29): o que conta no
  período tem duas cópias em `SomaDoPeriodo` (`somar` e `somarVarias`). O peso
  da editada já está num lugar só (`camposDe`), e `percorrerPesos` virou
  `percorrerContaveis`.
- **Teste de custo da Análise copiado** (fase 29, revisor):
  `AnaliseControlador.spec.ts` repete umas 70 linhas do teste de custo da
  produtividade, com os mesmos ids 10000 a 10299. Hoje não colide
  (`--no-file-parallelism`).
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
- **Senha na linha de comando** (fase 16): o `pnpm usuario:criar` deixa a senha
  no histórico do PowerShell; o README avisa e ensina a apagar.
