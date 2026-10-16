# Estado do plano — v2.1

> Só o coordenador escreve aqui, na worktree principal; os subcoordenadores,
> cada um na sua vaga, só leem. Protocolos em
> [.claude/commands/continuar.md](../../../.claude/commands/continuar.md)
> (coordenador) e [.claude/agents/subcoordenador.md](../../../.claude/agents/subcoordenador.md).
> O que a versão pede está no [escopo.md](escopo.md); as decisões da
> montagem, no [decisoes.md](decisoes.md).

**Em andamento:** — (todas as fases concluídas) · **Vagas:** removidas no fim da v2.1
**Última atualização:** 16/10/2026 · **Último commit integrado:** `44b83b0` (fase 34)

---

## Antes de começar — com você

O coordenador confere esta lista antes da fase 33 e para se faltar algo.

- [x] **Os bancos e os `.env` da v1** continuam valendo: o banco de
  desenvolvimento, o de testes e os `api/.env.development` e `api/.env.test`
  completos (`ESTADO.md` da v1). A v2.1 não pede variável nova.

O banco de desenvolvimento já tem tarefas, porque o uso real começou com a
v2. As migrações desta versão, `008` (fase 33) e `009` (fase 37), só
acrescentam colunas nulas e uma tabela nova. Nenhuma tem guarda, e nenhuma
apaga ou reescreve dado (decisões da montagem).

---

## Fases

Uma fase ⬜ fica **pronta** quando todas as fases da coluna "Depende de"
estão ✅. Ela começa assim que houver vaga livre, sem esperar as outras.

| #   | Fase                                                      | Depende de | Situação    | Vaga | Commit    | Handoff                           |
| --- | --------------------------------------------------------- | ---------- | ----------- | ---- | --------- | --------------------------------- |
| 33  | ["Não fiz" na API](fases/33-nao-fiz-api.md)               | —          | ✅ concluída | —    | `65587b8` | [33](handoffs/33-nao-fiz-api.md)  |
| 34  | ["Não fiz" na tela](fases/34-nao-fiz-tela.md)             | 33         | ✅ concluída | —    | `44b83b0` | [34](handoffs/34-nao-fiz-tela.md) |
| 35  | [Carga planejada na API](fases/35-carga-api.md)           | —          | ✅ concluída | —    | `41073e4` | [35](handoffs/35-carga-api.md)    |
| 36  | [A carga no cabeçalho dos dias](fases/36-carga-tela.md)   | 35         | ✅ concluída | —    | `673466d` | [36](handoffs/36-carga-tela.md)   |
| 37  | [Preferências: a visão inicial](fases/37-preferencias.md) | —          | ✅ concluída | —    | `199431a` | [37](handoffs/37-preferencias.md) |

Situações: ⬜ a fazer · 🔄 em andamento (a coluna Vaga diz onde) ·
⛔ bloqueada (o motivo fica em Pendências) · ✅ concluída (integrada na
`main`)

A 33, a 35 e a 37 começam juntas, uma em cada vaga. A 34 e a 36 vêm quando a
fase de que dependem estiver na `main`. O caminho mais longo tem duas fases.

**Migrações:** `008` (fase 33) e `009` (fase 37). Podem chegar à `main` em
qualquer ordem.

**Arquivos que mais colidem nesta versão:** `api/src/rotas/registrarRotas.ts`,
`api/src/instanciador/Instanciador.ts` e `api/docs/openapi.yaml` (33, 35 e
37); `api/src/modulos/analise/**` (33 mexe no que conta, e 35 acrescenta a
carga); os §4.4, §8.4 e §11 do `docs/design.md`; os page objects do E2E.

---

## Vagas

Cada vaga é uma worktree do git fora do repositório, com o branch da fase,
e com banco de testes e portas próprios no `api/.env.test` dela. Nenhuma tem
`api/.env.development`. O coordenador as monta no começo da versão, pela
receita do handoff da 01b (`docs/plano/v1/handoffs/01b-vagas.md`). São no
máximo três fases ao mesmo tempo, uma por vaga.

| Vaga      | Pasta               | Banco de testes  | API de teste | App de teste | Fase |
| --------- | ------------------- | ---------------- | ------------ | ------------ | ---- |
| principal | este repositório    | `agenda_teste`   | 4001         | 4173         | —    |
| 1         | `../agenda-vagas/1` | `agenda_teste_1` | 4011         | 4183         | —    |
| 2         | `../agenda-vagas/2` | `agenda_teste_2` | 4021         | 4193         | —    |
| 3         | `../agenda-vagas/3` | `agenda_teste_3` | 4031         | 4203         | —    |

---

## Marcos

- **"Não fiz"** (33 e 34 ✅): nos detalhes, marcar que não fez. A tarefa
  fica em contorno no dia dela e conta como não concluída, inclusive a
  futura.
- **A carga dos dias** (35 e 36 ✅): no Dia e na Semana, hoje e os dias
  futuros dizem quantos pontos e horas estão planejados neles.
- **Preferências** (37 ✅): o menu do avatar abre as Preferências, e a
  agenda abre na visão escolhida.
- **Entrega** (todas ✅): tag `v2.1`, em 16/10/2026.

## Ajustes depois da entrega

Pedidos do usuário depois da tag `v2.1`, pequenos demais para uma fase: sem
contrato nem handoff, feitos direto na worktree principal, com teste e o
design atualizado. Não mudam a API nem o banco.

- **O ícone da tarefa alterna a situação** (16/10/2026): antes, toda tarefa
  mostrava o ✓ desde o começo, e concluir ou marcar "Não fiz" pedia abrir os
  detalhes. Agora o ícone antes do título diz a situação (círculo vazio na
  pendente, ✓ na concluída, ✕ na "Não fiz") e é clicável: pendente →
  concluída → "Não fiz" → pendente, sem abrir os detalhes, com o aviso de
  desfazer de cada passo. Vale no bloco, nas duas partes da meia-noite, na
  faixa "dia inteiro" e nas sem hora do Mês (também no "+N mais"); a com hora
  do Mês fica com o ponto da cor, sem o ícone. Os botões dos detalhes
  continuam. Usa as rotas de sempre (`PUT /tarefas/:id/conclusao` e
  `/nao-feita`). Design §5.3, §5.4, §5.6 e §11 (v2.1, decisão 10); a feature
  nova `features/alternar-situacao` e o `AlternadorDaSituacao` de
  `entities/ocorrencia`; E2E em `app/spec/e2e/alternador.spec.ts`.

## Pendências abertas

*(o coordenador registra aqui o que uma fase deixou para trás e ainda não
foi resolvido, a partir do relatório do subcoordenador)*

Vêm da v2 e das versões anteriores e continuam valendo, copiadas na montagem
do plano. As que uma fase da v2.1 resolve ou toca dizem qual.

**Da v2.1:**

- **Versão do `openapi.yaml`** (fase 35): ficou em `0.10.0` de propósito,
  porque a 33, a 35 e a 37 mexeram no contrato ao mesmo tempo, e a 34 e a 36
  não o tocam. Nenhuma fase da v2.1 subiu a versão: fica para a próxima fase
  que tocar o contrato (`0.11.0`). O `openapi.html` continua sem regenerar,
  como antes.
- **Números da massa fixos** (fase 35): os testes `dosDias` de
  `GestorAnalise.spec.ts` e `AnaliseControlador.spec.ts` fixam números da
  massa do usuário 1 em outubro (114 pontos, a semana de 04 a 10/10). Se a 33
  acrescentar tarefas nessa massa, esses testes mudam no rebase, junto com os
  da Análise.
- **Diálogo de Preferências com a carga falhada** (fase 37, revisor): se o
  `GET /preferencias` falhou ou ainda não chegou, o diálogo marca Semana. O
  Salvar manda sempre o campo, então salvar nesse estado sobrescreve o que
  estava gravado (`features/preferencias/ui/_FormularioPreferencias.tsx`).
- **Recarga depois de salvar** (fase 37, revisor): se o `PATCH` passa e o
  `GET` do `recarregar` falha, o diálogo fecha como sucesso. Até recarregar a
  página, `/` abre a visão antiga (`_useSalvarPreferencias.ts`).
- **Logs das vagas no mesmo scratchpad** (fase 37): o scratchpad é um só para
  as três vagas, e um log de E2E da vaga 1 sobrescreveu o da vaga 3. Os
  subcoordenadores passaram a nomear os logs com a vaga (`vaga3-*.log`).
- **O "·" cortado da carga sem E2E** (fase 36): quando a carga quebra em duas
  linhas, o "·" é cortado pelo `overflow`, e o `toBeVisible` não vê esse
  corte. Também ficam sem E2E próprio a carga pedida de novo na virada (o
  número é o mesmo) e a volta de uma semana a outra sem passar pelo Mês (a
  mesma linha do descarte que o cenário "ao voltar do Mês" protege).
- **Asserções "sem %" por construção** (fase 36): em dias só futuros da
  Semana, algumas continuam e passam sempre, porque o cabeçalho não desenha %
  de hoje em diante (`jornada.spec.ts` passo 4, o "antes" da virada em
  `produtividade.spec.ts` e `virada-do-dia.spec.ts`).
- **A aparência da "Não fiz" está escrita em cinco lugares** (fase 34,
  revisor): `grade-horarios/ui/_contorno.ts`, `grade-mensal/ui/_TarefaMes.tsx`,
  `grade-mensal/ui/_MarcadorDaLinha.tsx`, `mover-tarefa/ui/_CaixaDoFantasma.tsx`
  e `detalhes-tarefa/ui/_QuadradinhoDaTarefa.tsx`. A cor sai de um ponto só,
  mas mudar a aparência pede cinco edições. Um auxiliar de estilo em
  `@/entities/categoria` juntaria isso.
- **Nenhum teste prova que a carga não muda com o "Não fiz"** (fases 35/36 ×
  33/34, revisor): hoje vale porque a soma nem recebe o estado da tarefa. A
  regra está no `decisoes.md`; faltaria um caso no Vitest (`Carga.spec.ts`).

**Da v2:**

- **Vigia da manhã sem o guarda do botão** (fase 24, revisor): o `pointermove`
  de `mover-tarefa/ui/_usePressionarSemArrastar.ts` não confere `ev.buttons`.
  Se o `pointerup` se perder, o próximo clique de verdade é engolido uma vez.
  O conserto é o guarda do `useArraste`.
- **API de teste cai com `ECONNRESET`** (fase 24): o pool do `pg` não tem
  `on("error")`, e um reset do Postgres num cliente ocioso derruba a API e o
  resto da suíte E2E (e também o `pnpm dev`). Na fase 26, o Postgres
  compartilhado entrou uma vez em recuperação (`57P03`) durante o E2E.
- **Fantasma sobre a faixa** (fase 24, revisor): ao arrastar uma tarefa longa
  para a faixa "dia inteiro", o fantasma fica com a altura do bloco. Só visual.
- **Ano nas pontas do calendário** (fase 30, revisor): em
  `/analise/ano/9999/1/1`, "Próximo ano" lança `RangeError` no clique e nada
  acontece; o mesmo vale para "Ano anterior" em `/analise/ano/1/2/1`
  (`entities/visao/model/periodoDaAnalise.ts:93-95`).
- ~~**A Análise pede `GET /produtividade/dias` sem usar**~~ (fase 30):
  *resolvida pela fase 36*: os dias e a carga ficaram opcionais no provedor, a
  Análise não os pede, e um E2E confere.
- ~~**Resto da calculadora em `entities/produtividade`**~~ (fase 30, revisor):
  *resolvida pela fase 36*: saíram `hoje` e `versao` do `ValorProdutividade` e
  o comentário da calculadora.
- **Regra do Personalizado em duas cópias** (fase 30, revisor):
  `personalizadoDe` em `entities/visao` (a URL) e `validarPeriodo` em
  `features/analise` (os campos, com as mensagens). Hoje dão o mesmo resultado.
- **Massa da Análise** (fase 30): `api/sql/teste/050-analise.sql`, usuário 5
  (`usuario.analise@example.com`), categorias 50 a 61 e tarefas 60 a 75. A
  primeira categoria criada pela API tem id 62, e o primeiro usuário, o 6.
- **Concluída esmaecida nos popovers** (fase 28, revisor): a cor da concluída
  se mistura com `--background`, mas os popovers do "+N mais" e dos detalhes
  usam `--popover`. No escuro, o bloco concluído fica mais escuro que o fundo
  do popover. Só visual. *O contorno da "Não fiz" (fase 34) não usa mistura e
  não tem o problema.*
- **Candidatas a fase futura** (veredito da fase 32): `pool.on("error")`, o
  guarda do botão na vigia da manhã, o `TS2352` com o `tsc` dos specs no
  `check:static`, a limpeza do resto da calculadora em `entities/produtividade`
  e o `api/docs/openapi.html`, que nunca é regenerado (apagar ou ganhar um
  comando). Ficaram fora da v2.1 (escopo §4), menos a limpeza, que a fase 36
  fez.
- **VERSOES-INSTALADAS incompleto** (fase 32): o `app/VERSOES-INSTALADAS.md`
  não lista o `cmdk` 1.1.1 nem o `@fontsource-variable/roboto` 5.3.0.
- **Comentário velho na massa** (fase 32, revisor):
  `api/sql/teste/007-categorias.sql:16` diz que a primeira categoria criada
  pela API tem id 50. Desde a `050-analise.sql` é o 62.
- **Specs do app fora do typecheck** (fase 32, revisor): o `tsc -b` não
  confere `app/spec/**`, porque o `spec/tsconfig.json` não está nas
  `references`.
- **"Mais opções" sem page object** (fase 32, revisor): quatro specs acham o
  botão direto. É candidato a um localizador no `PopoverCriacao`.
- **`react-is` emprestado** (fase 31, revisor): o peer do Recharts é
  satisfeito pelo `react-is@16.13.1` que vem do `eslint-plugin-react`. Com
  React 19, um `<Cell>` dentro de fragmento é descartado sem erro.
- **`chart.tsx` com o import trocado** (fase 31): um `shadcn add chart
  --overwrite` volta ao `{ cn } from "cn"` e traz de novo o pacote `cn`.
- **Tons que se repetem** (fase 31, revisor): numa categoria com cinco ou
  mais subcategorias, a 1ª e a 5ª têm o mesmo tom.
- **A web-design-guidelines não foi aplicada** na fase 31, porque não havia
  rede.
- **A Agenda pede `GET /analise` a cada carga** (fase 31): é a pizza da
  gaveta. A carga da fase 36 é outra consulta, só no Dia e na Semana.
- **Spec da API com erro de tipo fora da verificação** (fase 27):
  `tsc -p api/spec/tsconfig.json` aponta um `TS2352` antigo em
  `api/spec/modulos/alteracao/GestorAlteracao.spec.ts:421`. O Vitest e o
  `check:static` não conferem os tipos dos specs.
- **A duração se perde quando o Início passa por vazio** (fase 25, revisor):
  numa tarefa de 14:00 a 16:30, apagar a hora do Início e digitar "15" dá
  15:00 a 16:00, e não 15:00 a 17:30 (`entities/tarefa/model/horario.ts`,
  `comInicio`).
- **O texto do fantasma repete o do bloco** (fase 25, revisor):
  `_BlocoFantasma.tsx` refaz a marcação de duas linhas de `_TextoDoBloco.tsx`.
  Se o texto do bloco mudar, o fantasma não acompanha sozinho.
- **As duas partes da meia-noite têm o mesmo nome acessível** (fase 24): os
  E2E procuram o bloco dentro da coluna.
- **Regra da massa do usuário 1** (fases 22 e 24): o `categorias.spec.ts` da
  26 exclui Carreira (com Concursos, Faculdade e Trabalho) e Sono esperando
  sucesso. Tarefa do usuário 1 na massa só em Saúde, FAR, Alimentação,
  Atividade física, Tratamento da dor, Aparência e Habilidades sociais.
- **Categoria conferida fora da transação** (fase 22, revisor): o
  `GestorTarefa` lê a categoria pelo repositório da fase 20, fora da
  transação da tarefa. Numa corrida, uma categoria excluída entre a
  conferência e a escrita dá 500, e cada `PATCH` segura dois clientes do pool.
- **Frase do 409 da arquivada duplicada** (fase 22): igual em `GestorTarefa`
  e em `GestorCategoria`.
- **Tela de Categorias com a carga falhando** (fase 26, revisor): se a
  primeira carga falha, aparecem juntos "Não foi possível carregar as
  categorias." e "Nenhuma categoria ativa.". Se a ação passa e a recarga
  depois dela falha, a árvore antiga fica na tela sem aviso.
- **Lacunas de teste das categorias no app** (fase 26, revisor): nenhum E2E
  cobre a troca de usuário nem o sair e entrar, que busca de novo. O teste de
  contraste não confere se o `-foreground` existe.
- **Corridas nas categorias** (fase 20, revisor): as checagens do
  `GestorCategoria` rodam fora da transação. Com um usuário e chamadas em
  sequência, o risco é baixo.
- **Lacunas de teste da 005** (fase 20, revisor): o laço da `005` sobre os
  usuários existentes só foi conferido à mão, e nenhum teste fixa que o
  `cadastrar` desfaz o usuário quando a função da lista inicial falha.

**Da v1 e da v1.1:**

- **Página de edição duplica a criação** (fase 13): `PESOS`, o campo de peso,
  os de data e hora e o início padrão repetem os de `features/criar-tarefa`.
  O par Início/Término e a categoria já estão uma vez só, em
  `entities/tarefa/ui`.
- **Spec do migrador com lacunas** (fase 00, revisor): o caso "migração que
  falha não deixa rastro" passaria sem o `begin`/`rollback`; o caso "em
  ordem" não detecta a falta do `sort`; e nenhum teste fixa que o hash de um
  arquivo em LF não muda. Fortalecer quando alguém mexer em
  `api/scripts/migrar.cjs`.
- **Parser de `date[]`** (fase 00, revisor): os ramos `'{}'` → `[]` e `NULL`
  não têm teste; array de duas dimensões ou com limites volta lixo sem erro.
- **Semgrep com erro intermitente** (fases 03, 16 e 20): com outras vagas
  rodando o Semgrep, já saiu "config files produced errors", um
  `PermissionError` em `C:\Users\ronal\.semgrep\settings.yml` e uma vez o
  código 2. Se voltar com código ≠ 0, comece por aí.
- **O Semgrep só vê arquivos que o git rastreia** (fase 05, revisor): arquivo
  novo só é examinado depois do `git add`. Em toda fase, dê `git add` antes de
  validar.
- **"Sair" com a rede fora** (fase 08, revisor): o `sair()` relança o erro e
  vira promessa rejeitada sem tratamento no menu, e o cookie fica. *A fase 37
  mexe no menu e deixa isto como está.*
- **Falha de carga sem aviso** (fase 09): um 500 ou a rede fora no
  `GET /ocorrencias` deixa a grade vazia e só marca `falhou`. Também não
  aparece aviso quando uma operação falha depois que o usuário já abriu outro
  popover (fase 12).
- **Faixa expandida sem limite de altura** (fase 09, revisor): com ~27 ou mais
  tarefas sem hora num dia ela aperta a grade, e com ~31 a grade some.
- **Teste de custo da produtividade com folga curta** (fase 06): a folga é de
  ~1,8× e pode reprovar sob a carga de E2E de outras vagas. Se reprovar, rode
  de novo e registre; não afrouxe o limite. *A fase 33 mexeu na soma e mediu
  de novo (números no handoff 33: 45,6 ms na produtividade e 65,3 ms na
  Análise com a máquina livre; sob o E2E de outras vagas reprovou em 6 de 9
  rodadas, e a `main` também reprovou uma vez). Continua aberta.*
- ~~**Regra duplicada na soma**~~ (fase 06, reduzida na 29): *fechada pela
  fase 33*: `somar` e `somarVarias` chamam uma decisão só, `ultimoDiaQueConta`.
- **Teste de custo da Análise copiado** (fase 29, revisor):
  `AnaliseControlador.spec.ts` repete umas 70 linhas do teste de custo da
  produtividade, com os mesmos ids 10000 a 10299. Hoje não colide
  (`--no-file-parallelism`). *A fase 35 não faz uma terceira cópia.*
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
  *Com a fase 33, o "Não fiz" anda como a conclusão e tem o mesmo destino.*
- **Senha na linha de comando** (fase 16): o `pnpm usuario:criar` deixa a senha
  no histórico do PowerShell; o README avisa e ensina a apagar.
