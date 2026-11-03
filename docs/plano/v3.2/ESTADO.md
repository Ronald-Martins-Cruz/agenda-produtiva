# Estado do plano — v3.2

> Só o coordenador escreve aqui, na worktree principal; os subcoordenadores,
> cada um na sua vaga, só leem. Protocolos em
> [.claude/commands/continuar.md](../../../.claude/commands/continuar.md)
> (coordenador) e [.claude/agents/subcoordenador.md](../../../.claude/agents/subcoordenador.md).
> O que a versão pede está no [escopo.md](escopo.md); as decisões da
> montagem, no [decisoes.md](decisoes.md).

**Em andamento:** nenhuma — a v3.2 está concluída, tag `v3.2` · **Vagas:** removidas
**Última atualização:** 03/11/2026 · **Último commit integrado:** `6a8f1f5` (fase 61)

---

## Antes de começar — com você

O coordenador confere esta lista antes das fases 53 e 54 e para se faltar
algo.

- [x] **Os bancos e os `.env` da v1** continuam valendo: o banco de
  desenvolvimento, o de testes e os `api/.env.development` e `api/.env.test`
  completos (`ESTADO.md` da v1). Para **construir**, a v3.2 não pede variável
  nova. Os bancos de teste das vagas (`agenda_teste_1` a `_3`) podem ter ficado
  da v3.1: o `db:recriar:teste` os refaz.

O banco de desenvolvimento tem tarefas e dados reais. As migrações desta
versão só acrescentam: a `012` (fase 53) põe a coluna opcional
`duracao_minutos` em `tarefa` e em `ocorrencia`; a `013` (fase 54) cria as
tabelas `meta` e `meta_valor`; a `014` (fase 55) põe a coluna opcional
`minutos_realizados` em `tarefa` e em `ocorrencia`. Nenhuma tem guarda, e
nenhuma apaga ou reescreve dado existente (decisões da montagem).

---

## Fases

Uma fase ⬜ fica **pronta** quando todas as fases da coluna "Depende de"
estão ✅. Ela começa assim que houver vaga livre, sem esperar as outras.

| #   | Fase                                                                                   | Depende de | Situação | Vaga | Commit | Handoff |
| --- | -------------------------------------------------------------------------------------- | ---------- | -------- | ---- | ------ | ------- |
| 53  | [API: a duração na tarefa de dia inteiro](fases/53-api-duracao-dia-inteiro.md)         | —          | ✅ concluída | —    | `46d0050` | [53](handoffs/53-api-duracao-dia-inteiro.md) |
| 54  | [API: as metas, modelo e cadastro](fases/54-api-metas-cadastro.md)                     | —          | ✅ concluída | —    | `05fbd81` | [54](handoffs/54-api-metas-cadastro.md) |
| 55  | [API: o tempo realizado](fases/55-api-tempo-realizado.md)                              | 53         | ✅ concluída | —    | `b4e6b42` | [55](handoffs/55-api-tempo-realizado.md) |
| 56  | [App: a duração na tela](fases/56-duracao-na-tela.md)                                  | 53         | ✅ concluída | —    | `3a321e6` | [56](handoffs/56-duracao-na-tela.md) |
| 57  | [API: o progresso das metas](fases/57-api-progresso-metas.md)                          | 54, 55     | ✅ concluída | —    | `93309db` | [57](handoffs/57-api-progresso-metas.md) |
| 58  | [App: o tempo realizado na tela](fases/58-tempo-realizado-na-tela.md)                  | 55, 56     | ✅ concluída | —    | `e5ef3f9` | [58](handoffs/58-tempo-realizado-na-tela.md) |
| 59  | [App: a tela Metas](fases/59-tela-metas.md)                                            | 57         | ✅ concluída | —    | `a940681` | [59](handoffs/59-tela-metas.md) |
| 60  | [App: o painel "Metas da semana"](fases/60-painel-metas-da-semana.md)                  | 57         | ✅ concluída | —    | `e756ec3` | [60](handoffs/60-painel-metas-da-semana.md) |
| 61  | [Jornada de ponta a ponta e entrega](fases/61-entrega.md)                              | 58, 59, 60 | ✅ concluída | —    | `6a8f1f5` | [61](handoffs/61-entrega.md) |

Situações: ⬜ a fazer · 🔄 em andamento (a coluna Vaga diz onde) ·
⛔ bloqueada (o motivo fica em Pendências) · ✅ concluída (integrada na
`main`)

A 53 e a 54 começam juntas, nas vagas 1 e 2. Com a 53 na `main`, a 55 (API) e
a 56 (App) ficam prontas e rodam lado a lado. A 57 espera a 54 e a 55; a 58,
a 55 e a 56. Com a 57 na `main`, a 59 e a 60 rodam juntas, e a 61 fecha a
versão. O caminho mais longo é 53 → 55 → 57 → 59 → 61: cinco fases em fila.

**Migrações:** `012` (fase 53), `013` (fase 54) e `014` (fase 55). O migrador
aplica as que faltam na ordem do número, então a `013` pode chegar antes da
`012`.

**Suíte completa de E2E:** na 59 (a massa `080-metas.sql`, com o usuário 7,
muda o que outros specs veem) e na 61 (a entrega).

**Arquivos que mais colidem nesta versão:** `api/docs/openapi.yaml` (53, 54,
55 e 57: cada uma sobe a versão a partir da que está na `main`);
`api/src/rotas/registrarRotas.ts` e `api/src/instanciador/Instanciador.ts`
(54 e 57); `api/src/modulos/tarefa/**` e `api/src/modulos/analise/**` (53 e
55, em fila); `app/src/features/editar-tarefa/**`, `criar-tarefa/**` e
`detalhes-tarefa/**` (56 e 58, em fila); `app/src/entities/meta/**` e a gaveta
(`app/src/routes/casca/_destinosDaGaveta.ts`, `features/casca/**`) (59 e 60,
juntas); os page objects de `app/spec/e2e/suporte/` (56 a 61);
`api/sql/teste/` (54 e 59); `docs/design.md` (todas).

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
| 1         | `../agenda-vagas/1` | `agenda_teste_1` | 4011         | 4183         | removida |
| 2         | `../agenda-vagas/2` | `agenda_teste_2` | 4021         | 4193         | removida |
| 3         | `../agenda-vagas/3` | `agenda_teste_3` | 4031         | 4203         | removida |

---

## Marcos

- **A duração na API** (53): a de dia inteiro com duração entra nas horas e
  vai e volta da faixa com ela.
- **As metas guardadas** (54): criar, mudar o valor com vigência, encerrar e
  excluir.
- **O tempo realizado na API** (55): o concluído proporcional, com teto nos
  pontos e sem teto nas horas.
- **A duração na tela** (56): o campo, a faixa e os textos do "fora".
- **O progresso das metas** (57): as três medidas, o veredito, o histórico e
  a semana.
- **O tempo realizado na tela** (58): "Feito em" e os pontos com uma casa.
- **A tela Metas** (59) e **o painel da gaveta** (60).
- **Entrega** (61): a jornada, o `design.md`, o README e a tag `v3.2`.

---

## Pendências abertas

*(o coordenador registra aqui o que uma fase deixou para trás e ainda não
foi resolvido, a partir do relatório do subcoordenador)*

**Da v3.2:**

- **O `tarefaAgendada` e o histórico do item do backlog não trazem a
  duração** (fase 53): o contrato não pedia. Fazer só se o uso pedir.
- **A soma das categorias da Análise só fecha com o painel em milésimos**
  (fase 55, para a 58): somar os `pontos.concluido` de três casas em ponto
  flutuante não dá o `pontosConcluidos`. Some `Math.round(v × 1000)`.
- **O scratchpad é o mesmo em todas as vagas** (fase 55): o log de E2E de
  uma vaga recebeu linhas de outra. Os construtores devem pôr o número da
  fase no nome dos arquivos.
- **Desmarcar e remarcar "Dia inteiro" na edição dá 1 h à tarefa que não
  tinha duração** (fase 56, revisor). Salvar a faz entrar nas horas.
- **Os textos vazios dos gráficos em Horas** ainda dizem "Nenhuma tarefa com
  horário…" (`_textosDosGraficos.ts`, design §5.11) e poderiam dizer "com
  duração" (fase 56).
- **O fantasma da criação na faixa e o bloco que anda não mostram a
  duração** (fase 56). O contrato não pedia.
- **O rótulo do `CampoDuracao` sempre aparece** (fase 56). Se o "Feito em"
  da 58 precisar do campo sem o rótulo à vista, falta uma prop.
- **Dois lugares decidem as categorias do alvo** (fase 57): o `idsDoAlvo` de
  `meta/ProgressoMeta.ts`, nas vezes, e o `ramosDe` da Análise. Hoje decidem
  igual, e o teste de referência acusa se divergirem. Quem mudar um tem de
  mudar o outro.
- **O `hoje` não tem teto nas metas** (fase 57, aceito): com um `hoje` muito
  adiantado no navegador, a API lê da criação da meta até ele (500 anos à
  frente: ~180 ms na parte pura, mais as leituras no banco).
- **O "Feito em" da edição fica com o planejado antigo** (fase 58, revisor):
  numa concluída de 08:00 a 13:00 sem tempo informado, mudar o término para
  12:00 deixa o campo em "5 h 0"; salvando sem mexer nele, os detalhes ficam
  "4 h de 4 h". O gravado está certo (escopo §2); a tela mostra 5 h ao salvar.
- **O "Feito em" da edição não foi conferido no compacto** (fase 58), nem tem
  cenário o sumiço dele com "Dia inteiro" e a Duração vazia.
- **Flaky de rede** (fase 58): `categoria-tarefa.spec.ts:199`, com
  `ERR_NO_BUFFER_SPACE` no `page.goto`.
- **Painel Metas da semana sem E2E de editar, mover e excluir tarefa e da
  virada do dia** (fase 60): passam pelo mesmo gatilho (`versao`) e pela
  mesma chave (`hoje`) que concluir e desfazer, que têm cenário. A jornada da
  61 cobre a correção do tempo.
- **A 59 e a 60 duplicam partes das metas** (fase 60): em `entities/meta`, o
  `ProgressoDaMetaDaSemana` com o tipo da 59; a formatação em
  `features/metas-da-semana/ui/_formatacaoDaMeta.ts`; o hook de carga com o
  `useConsulta`, que é privado; e o `semRolagemHorizontalDentro` de
  `suporte/MetasDaSemana.ts`, que pode descer para `painel.ts`. A 59
  confirma (revisor): o tipo do progresso, a barra e a formatação existem em
  `features/metas` e em `features/metas-da-semana`, e a barrinha da gaveta
  arredonda (`Math.round`, `_formatacaoDaMeta.ts:98`) enquanto a da tela
  corta (`Math.floor`). Com 597 de 600 min, a da gaveta fica cheia sem ✓,
  contra o "cheia no valor" do §4.3. Na unificação, o certo é o `floor`.
- **Massa de teste nova** (fase 59): `api/sql/teste/080-metas.sql`, com o
  usuário 7. A primeira categoria criada pela API passa a ser a 89, e a
  primeira meta, a 9.
- **Flaky** (fase 59): `preferencias.spec.ts:131`, na suíte completa. Nem
  ele nem o da 58 voltaram na suíte completa da 61.
- **O README de `docs/mudancas-sem-plano/`** (fase 61): a 04, a 10 e a 11
  estão feitas e seguem no meio da lista, contra a regra "vão para o fim", e
  os links da 13 e da 14, apagadas no `8de50de`, estão quebrados. Mover ou
  apagar fica com você.
- **O cabeçalho do `escopo.md` da v3.2** ainda diz "Decidida, ainda não
  construída" (fase 61). O coordenador só edita o `ESTADO.md`; trocar ao
  montar a próxima versão.
- **O Pixel 7 da `jornada-metas`** não leva o `screen`, como o da
  `jornada-backlog` (fase 61). Se um dia pesar, são dois specs a consertar.
- **O comentário de `suporte/Gaveta.ts`** não cita as Metas da semana
  (fase 60, notado na 61).
- **O veredito das pendências da v3.2** está no
  [handoff da 61](handoffs/61-entrega.md).

Vêm da v3.1 e das versões anteriores e continuam valendo, copiadas na
montagem deste plano.

**Da v3.1:**

- **O desfazer do item** (fase 46, revisto na 47): o `do update set` do
  upsert de `item_backlog` no desfazer (`RepositorioAlteracaoEmBDR`) só põe
  `situacao`, `concluido_em`, `descartado_em` e `atualizado_em`. Coluna nova
  de `item_backlog` entra no `insert`, e no `update` só se for de situação.
- **O desfazer numa tarefa ligada desfaz junto um descartar ou restaurar
  feito no meio** (fase 47, revisor): esses dois não gravam no diário, e o
  desfazer devolve a situação do item que está na imagem. Só acontece se o
  aviso seguir na tela de uma tela para a outra.
- **A ordem das travas** (fase 47): o `GestorTarefa` trava a tarefa e depois
  o item, as rotas do backlog travam o item e depois a tarefa, e o
  `restaurar` não trava. Duas abas no mesmo item ao mesmo tempo podem dar 500
  (deadlock) ou deixar o item no quadro com uma ligada concluída. Aceito, por
  ser usuário único.
- **Menores do revisor** (fase 47): a descrição do desfazer no `openapi.yaml`
  não cita o `atualizadoEm`, que também volta; falta um teste do "Concluir"
  com tarefa pendente em categoria arquivada (responde 200).
- **O `segurarACarga()` do `Backlog.ts` segura também o documento HTML**
  (fase 50, revisor): o filtro olha só o caminho `/backlog`. Um spec que o
  chame e faça `goto` ou `reload` antes de liberar fica pendurado. O
  conserto é filtrar por `resourceType() === "fetch"`.
- **O `erroDaCarga` do `Backlog.ts` casa com qualquer `alert`** do painel
  (fase 50), também com "Não foi possível mover o item.". Com os dois avisos
  na tela, o modo estrito do Playwright reclama.
- **A linha de inserção fica no lugar velho** quando uma carga chega no meio
  do arraste, até o próximo movimento do mouse; a soltura usa o lugar certo
  (fase 50, revisor). E criar um item enquanto o quadro recarrega depois de
  um reordenar faz o cartão voltar ao lugar antigo por um instante.
- **Sem cenário** (fase 50): o filtro do mouse (`pointerType`) e o
  cancelamento por `blur` ou por `pointermove` sem botão.
- **A conciliação da 49 com a 50** (fase 49): a 49 fez o rebase sobre a 50 e
  ficou com os dois lados. O clique do cartão saiu para o hook
  `_useAbrirItem` (`onClick`), e o `_CartaoItem` segue no limite de
  complexidade (10). Um cenário confere que o clique abre os detalhes e o
  arraste não abre. Dois cenários da 50 em `backlog-arraste-desktop.spec.ts`
  passaram a fechar o diálogo depois do clique, sem mudar o que afirmam.
- **O `touchmove` `{ passive: false }` só depois do `touchstart`** (fase 51):
  como na grade da 44. No Chrome do Android, o arraste pode cancelar porque
  o navegador já decidiu rolar. Conferir no celular junto com o toque longo
  da 44; se falhar, consertar a grade e o quadro juntos.
- **Não visto num celular de verdade** (fase 51): o `snap` depois da rolagem
  do dedo (o Chromium emulado não o aplica) e o `contextmenu` do toque longo.
- **O Agendar na folha a 360 px com "(dia seguinte)"** (fase 51): não medido
  (é a pendência da 42). A folha fica num portal, e o
  `semRolagemHorizontalNoPainel` não a confere.
- **Faixa vertical morta** (fase 51, revisor): quem pega um cartão cortado a
  menos de 5 px da borda da parte que rola da lista não consegue rolá-la para
  aquele lado sem soltar e pegar de novo. Aceito por ser raro.
- **A regra da direção na borda** (fase 51) só tem cenário "não rola" na
  borda esquerda.
- **O aviso de desfazer entre telas** (fase 52, revisor): o aviso segue
  entre a Agenda e o Backlog, mas os 8 s recomeçam a cada troca de tela,
  porque o timer mora no `AvisoAberto`. Na Análise e em Categorias o aviso
  não aparece e o tempo não corre; ele volta inteiro ao reabrir a Agenda ou o
  Backlog. Já era assim antes.
- **O desfazer na ligada, com passo a passo** (fase 52, revisor, sobre a
  pendência da 47): marcar "Não fiz" na ligada na Agenda, ir ao Backlog,
  descartar o item e clicar em Desfazer. O item volta ao quadro sem aviso.
- **O Pixel 7 da `jornada-backlog` não leva o `screen`** (fase 52, revisor):
  hoje não pesa, porque o app não lê `window.screen`. O conserto é copiar o
  aparelho sem o `defaultBrowserType`.
- **O nome do teste `gaveta.spec.ts:33`** (fase 52) ainda diz "nas três
  telas"; o revisor o acha certo, porque o teste percorre só três delas.
- **O Agendar não troca o peso nem a subcategoria** (fase 49): o escopo §4
  previa, e a API da 47 aceita `peso` e `categoriaId` no agendar, mas o
  contrato só pedia data e horário (`decisoes.md`). Fazer só se o uso pedir.
- **A saída do item não aparece nos detalhes** (fase 49, revisor): o
  concluído e o descartado não mostram o `concluidoEm` nem o `descartadoEm`,
  que já vêm no item. A decisão 2 do escopo fala da saída no histórico; o
  contrato não pedia.
- **A etapa "Detalhes do item" não tem `DialogTitle`** (fase 49): o nome vem
  do `aria-label`, e o Radix avisa no console, como nas folhas da v3.
- **A carga do quadro cresce com o uso** (fase 48, revisor): o quadro sempre
  pede todos os concluídos e descartados. Se a tela ficar lenta, as seções
  passam a buscar só ao abrir.
- **Massa de teste nova** (fase 48): `api/sql/teste/070-backlog.sql`, com o
  usuário 6 só do backlog. A primeira categoria criada pela API passa a ser a
  77, e o `MigracaoPreferencia.spec.ts` conta 6 usuários.

Vêm da v3 e das versões anteriores e continuam valendo.

**Da v3:**

- **Conferir no celular, com você** (fase 45): o teclado na criação (42), o
  toque longo e o tremor do dedo (44), e o `Host` do `tailscale serve` e o
  `strictPort` (40). O que olhar, o esperado e o conserto de cada um estão no
  [handoff da 45](../v3/handoffs/45-entrega.md), em "Conferência manual no celular".
- **Prints do celular nunca gerados** (fase 45): o `celular.prints.ts` só
  passou no `typecheck` e no `--list`. `pnpm prints` gera as 8 telas novas (o
  Dia, a Semana, a Análise e Categorias, nos dois temas). A primeira rodada
  fica com você.
- **O veredito das pendências antigas** está na tabela do handoff da 45
  (aceitas ou candidatas). A candidata mais provável de aparecer no uso é a
  rede fora pela tailnet: "Falha de carga sem aviso", as das Preferências e
  de Categorias, e o `pool.on("error")`.
- **O cenário "sem porta" e o ambiente** (fase 40, revisor): o `acesso.spec.ts`
  sobe um segundo Vite com `envDir: false`, que não isola do `process.env`.
  Com `VITE_API_PORTA` exportado no shell que roda o E2E, esse cenário falha
  sem o código estar errado.
- **Não conferido sem o celular** (fase 40): se o `tailscale serve` repassa o
  `Host` original e se o `strictPort` do Vite convive com a 4710 publicada.
- **`largo:` e os breakpoints do Tailwind** (fase 39; para a 41, a 42 e a 43):
  no Tailwind 4.3.3, o `largo:` (em px) vem no CSS antes de `sm:`, `md:` e
  `lg:`, e o `max-largo:` antes de `max-xl:` e `max-2xl:`. Combinar `largo:`
  com essas classes na mesma propriedade não funciona. Detalhe no handoff da
  39.
- **A tabela da Análise a 360 px** (fase 43, revisor): invade 4 px da margem
  direita (o conteúdo termina em 344 px e a tabela em 348), sem rolar.
- **Carga com três dígitos no largo estreito** (fase 41, revisor): entre 1024
  e ~1110 px, com a gaveta aberta, "100 pts" aparece como "10…".
- **A área de toque efetiva fica abaixo de 40 px** (fase 41): 32 × 24 px num
  bloco de 30 min e 33 × 22 px na faixa, porque a tarefa corta a área.
- **E2E na bateria** (28/10/2026): na tomada, a suíte passa em 13-17 min; na
  bateria, pode esgotar tempo nos `page.goto`.
- **A folha pula quando o aviso entra ou sai** (fase 42, revisor): com uma
  folha aberta, o conteúdo sobe 68 px quando o aviso de desfazer aparece.
- **A edição a 360 px com "(dia seguinte)"** (fase 42): a página rola na
  horizontal se a linha não quebrar.
- **Teclado do celular na criação** (fase 42, revisor): a folha foca o título
  e abre o teclado, e o Salvar pode ficar atrás dele até a pessoa fechá-lo.
- **O toque longo não foi visto num celular de verdade** (fase 44): no Chromium
  emulado, segurar não dispara `contextmenu`.
- **O tremor do dedo contra o limiar** (fase 44, revisor): se o dedo andar
  mais de 5 px antes dos 500 ms, não arrasta.
- **A formatação das tabelas do `design.md`** (27/10, 23:06): no `git stash`.

**Das versões anteriores (seleção das mais relevantes):**

- **API de teste cai com `ECONNRESET`** (fase 24): o pool do `pg` não tem
  `on("error")`.
- **Números da massa fixos** (fase 35): testes `dosDias` fixam massa do
  usuário 1 em outubro.
- **Diálogo de Preferências com a carga falhada** (fase 37).
- **Recarga depois de salvar** (fase 37).
- **A duração se perde quando o Início passa por vazio** (fase 25).
- **Categoria conferida fora da transação** (fase 22).
- **Falha de carga sem aviso** (fase 09).
