# Estado do plano — v3.1

> Só o coordenador escreve aqui, na worktree principal; os subcoordenadores,
> cada um na sua vaga, só leem. Protocolos em
> [.claude/commands/continuar.md](../../../.claude/commands/continuar.md)
> (coordenador) e [.claude/agents/subcoordenador.md](../../../.claude/agents/subcoordenador.md).
> O que a versão pede está no [escopo.md](escopo.md); as decisões da
> montagem, no [decisoes.md](decisoes.md).

**Em andamento:** nenhuma — a v3.1 está concluída (tag `v3.1`) · **Vagas:** removidas
**Última atualização:** 30/10/2026 · **Último commit integrado:** fase 52

---

## Antes de começar — com você

O coordenador confere esta lista antes da fase 46 e para se faltar algo.

- [x] **Os bancos e os `.env` da v1** continuam valendo: o banco de
  desenvolvimento, o de testes e os `api/.env.development` e `api/.env.test`
  completos (`ESTADO.md` da v1). Para **construir**, a v3.1 não pede variável
  nova. Os bancos de teste das vagas (`agenda_teste_1` a `_3`) podem ter ficado
  da v3: o `db:recriar:teste` os refaz.

O banco de desenvolvimento tem tarefas e dados reais. A migração desta
versão, `011` (fase 46), cria a tabela `item_backlog` e acrescenta a coluna
opcional `item_backlog_id` na tabela `tarefa`. Não tem guarda e não apaga nem
reescreve dado existente (decisões da montagem).

---

## Fases

Uma fase ⬜ fica **pronta** quando todas as fases da coluna "Depende de"
estão ✅. Ela começa assim que houver vaga livre, sem esperar as outras.

| #   | Fase                                                                             | Depende de | Situação | Vaga | Commit | Handoff |
| --- | -------------------------------------------------------------------------------- | ---------- | -------- | ---- | ------ | ------- |
| 46  | [API do Backlog: modelo, migração e CRUD](fases/46-api-backlog.md)               | —          | ✅ concluída | —    | `6e23c08` | [46](handoffs/46-api-backlog.md) |
| 47  | [API do Agendamento e Ligação Tarefa-Item](fases/47-api-agendamento.md)          | 46         | ✅ concluída | —    | `1f9502e` | [47](handoffs/47-api-agendamento.md) |
| 48  | [A casca e o quadro do Backlog no desktop](fases/48-casca-e-quadro.md)           | 46         | ✅ concluída | —    | `a299350` | [48](handoffs/48-casca-e-quadro.md) |
| 49  | [Detalhes do item, agendamento e ciclo de vida na tela](fases/49-detalhes-e-agendamento.md) | 47, 48 | ✅ concluída | —    | `d1cdef3` | [49](handoffs/49-detalhes-e-agendamento.md) |
| 50  | [Arrastar cartões no desktop](fases/50-arrastar-desktop.md)                      | 48         | ✅ concluída | —    | `2cd3c3d` | [50](handoffs/50-arrastar-desktop.md) |
| 51  | [O Backlog no celular: compacto e toque longo](fases/51-celular-toque.md)        | 49, 50     | ✅ concluída | —    | `aa3d89e` | [51](handoffs/51-celular-toque.md) |
| 52  | [Jornada de ponta a ponta e entrega](fases/52-entrega.md)                        | 51         | ✅ concluída | —    | `eb97965` | [52](handoffs/52-entrega.md) |

Situações: ⬜ a fazer · 🔄 em andamento (a coluna Vaga diz onde) ·
⛔ bloqueada (o motivo fica em Pendências) · ✅ concluída (integrada na
`main`)

A 46 começa primeiro, na vaga 1. Quando ela chegar à `main`, a 47 e a 48
ficam prontas e rodam juntas, uma em cada vaga (API e App sem conflito).
Quando a 48 chega à `main`, a 50 pode rodar em paralelo com a 49 (assim que
a 47 terminar). A 51 une o celular após a 49 e a 50, e a 52 fecha a versão.
O caminho mais longo é 46 → 48 → 49 → 51 → 52: cinco fases em fila.

**Migração:** `011` (fase 46).

**Arquivos que mais colidem nesta versão:** `api/docs/openapi.yaml`,
`api/src/rotas/registrarRotas.ts`, `api/src/instanciador/Instanciador.ts` (46 e
47); `app/src/features/quadro-backlog/**` (48, 49, 50, 51);
`app/src/routes/casca/_destinosDaGaveta.ts` e `router.tsx` (48);
os page objects de `app/spec/e2e/suporte/` (48 a 52); `docs/design.md` (46, 47,
48 e 52).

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

- **API do Backlog pronta** (46): migração 011, entidade `ItemBacklog` e CRUD
  completo com reordenação, descarte e exclusão reversível via `alteracao`.
- **Ligação e Agendamento** (47): criação de tarefas ligadas na grade,
  conclusão sincronizada e histórico completo de agendamentos.
- **O Quadro no desktop** (48): rota `/backlog`, link na gaveta, listas por
  categoria e adição rápida de itens.
- **Ciclo completo na tela** (49): diálogo de detalhes, agendar, "Não fiz e
  agendar de novo", descarte, exclusão com desfazer e marca da tarefa na Agenda.
- **Arraste no desktop** (50): priorização e troca de categoria com mouse.
- **O Backlog no celular** (51): compacto com rolagem lateral ancorada, folhas
  pela base e toque longo com rolagem automática.
- **Entrega** (52): jornada de ponta a ponta, documentação no `design.md`,
  README e tag `v3.1`.

---

## Pendências abertas

*(o coordenador registra aqui o que uma fase deixou para trás e ainda não
foi resolvido, a partir do relatório do subcoordenador)*

**Da v3.1:**

- **O plano da v3.1 não estava commitado** (29/10/2026): a fase 46 começou
  com a montagem só no disco. O coordenador a commitou em `3a2f7b5`
  ("plano: monta a v3.1…") antes de integrar a 46. Resolvido; fica como
  registro.
- **O desfazer do item** (fase 46, revisto na 47): o `do update set` do
  upsert de `item_backlog` no desfazer (`RepositorioAlteracaoEmBDR`) só põe
  `situacao`, `concluido_em`, `descartado_em` e `atualizado_em`. Coluna nova
  de `item_backlog` entra no `insert`, e no `update` só se for de situação.
- **A emenda da 46 ao contrato da 47** já está no contrato (item 7 de "A
  regra"), e as decisões da 46 estão no `decisoes.md`.
- **A verificação no rebase só de documentação** (30/10/2026): a 48 mudou de
  hash no rebase (`87b9393` → `03044f1`) só por causa do `6dbf13b`, o ajuste
  do protocolo, que mexe só em `.md`. Como o código era o mesmo verificado, o
  coordenador não repetiu a verificação, de acordo com o aviso da sessão que
  fez o ajuste.
- **A marca da agenda no cartão** (fase 48): resolvida na 49, que desenha a
  marca e manda o `hoje` do navegador no `GET /backlog`.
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
- **A rolagem nas bordas com o mouse e a folha dos detalhes no compacto**
  (fases 49 e 50, para a 51): resolvidas na 51.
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

Vêm da v3 e das versões anteriores e continuam valendo, copiadas na montagem
deste plano.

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

