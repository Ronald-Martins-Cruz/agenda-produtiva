# Estado do plano — v3

> Só o coordenador escreve aqui, na worktree principal; os subcoordenadores,
> cada um na sua vaga, só leem. Protocolos em
> [.claude/commands/continuar.md](../../../.claude/commands/continuar.md)
> (coordenador) e [.claude/agents/subcoordenador.md](../../../.claude/agents/subcoordenador.md).
> O que a versão pede está no [escopo.md](escopo.md); as decisões da
> montagem, no [decisoes.md](decisoes.md).

**Em andamento:** — (todas as fases concluídas) · **Vagas:** removidas no fim da v3
**Última atualização:** 28/10/2026 · **Último commit integrado:** `171809c` (fase 45)

---

## Antes de começar — com você

O coordenador confere esta lista antes da fase 38 e para se faltar algo.

- [x] **O ajuste do bloco agrupado (27/10/2026) está commitado na `main`**, e
  `git status --short` na worktree principal está vazio. Na montagem deste
  plano, os arquivos do ajuste (`grade-horarios/model/grupos.ts`,
  `ui/_BlocoDoGrupo.tsx`, `_ConteudoDoGrupo.tsx`, `_TarefaDoGrupo.tsx`,
  `_TextoDoGrupo.tsx`, `api/sql/teste/060-bloco-agrupado.sql`,
  `app/spec/e2e/bloco-agrupado.spec.ts` e o `design.md` §5.3) estavam fora
  do git. As vagas nascem da `main`, e as fases 41, 42 e 44 contam com o
  bloco agrupado e com o popover dele. O `prompt.md` da raiz não entra no
  commit.
- [x] **Os bancos e os `.env` da v1** continuam valendo: o banco de
  desenvolvimento, o de testes e os `api/.env.development` e `api/.env.test`
  completos (`ESTADO.md` da v1). Para **construir**, a v3 não pede variável
  nova; o `playwright.config.ts` passa o que o app de teste precisa. Os
  bancos de teste das vagas (`agenda_teste_1` a `_3`) podem ter ficado da
  v2.1: o `db:recriar:teste` os refaz.

O banco de desenvolvimento tem tarefas e pode ter a preferência `mes`. A
migração desta versão, `010` (fase 38), converte `mes` em `semana` e aperta a
restrição; não apaga nem reescreve mais nada (decisões da montagem).

## Depois da fase 40 — com você (para usar no celular)

Não trava fase nenhuma: o E2E emula o celular. É o que você faz, uma vez,
para abrir a agenda no celular de verdade, seguindo o README ("No celular")
e o [handoff da fase 40](handoffs/40-acesso-celular.md):

- [x] em `app/.env.development`, tirar `VITE_API_URL=http://localhost:4711`
  e pôr `VITE_API_PORTA=4711` e `HOSTS_PERMITIDOS=.ts.net`; o mesmo
  `VITE_API_PORTA=4711` no `app/.env.production`, se ele existir;
  *(feito pelo coordenador em 27/10/2026; o `VITE_API_URL` antigo está no
  `app/.env.development.bak-antes-da-40`)*
- [ ] em `api/.env.development`,
  `ORIGIN=http://localhost:4710,http://<maquina>.<tailnet>.ts.net:4710`;
- [ ] o Tailscale no PC e no celular; no PC, uma vez,
  `tailscale serve --bg --http=4710 4710` e
  `tailscale serve --bg --http=4711 4711` (`tailscale serve status` confere,
  `tailscale serve reset` desfaz);
- [ ] fechar e reabrir a API e o app (ou o atalho), abrir
  `http://<maquina>.<tailnet>.ts.net:4710` no celular e, no Chrome,
  "Adicionar à tela inicial";
- [ ] HTTPS, se quiser: "Enable HTTPS" na tailnet, `reset` e os dois
  comandos com `--https`, e a `ORIGIN` com `https://`. Pelo Wi-Fi sem a
  tailnet continua sem acesso.

**Atenção:** a fase 40 está na `main` (`0df4632`). O `pnpm dev` do app só
acha a API com `VITE_API_PORTA=4711` no `app/.env.development`; sem ele, o
login mostra o aviso "Falta VITE_API_PORTA no app/.env.development…" e
nenhuma requisição sai.

---

## Fases

Uma fase ⬜ fica **pronta** quando todas as fases da coluna "Depende de"
estão ✅. Ela começa assim que houver vaga livre, sem esperar as outras.

| #   | Fase                                                                             | Depende de | Situação | Vaga | Commit | Handoff |
| --- | -------------------------------------------------------------------------------- | ---------- | -------- | ---- | ------ | ------- |
| 38  | [Sai a visão Mês](fases/38-sai-visao-mes.md)                                     | —          | ✅ concluída | —    | `a7742f4` | [38](handoffs/38-sai-visao-mes.md) |
| 39  | [A casca compacta](fases/39-casca-compacta.md)                                   | —          | ✅ concluída | —    | `37a7f2f` | [39](handoffs/39-casca-compacta.md) |
| 40  | [A Agenda alcançável pelo celular](fases/40-acesso-celular.md)                   | —          | ✅ concluída | —    | `0df4632` | [40](handoffs/40-acesso-celular.md) |
| 41  | [A grade compacta: Dia e Semana](fases/41-grade-compacta.md)                     | 38, 39     | ✅ concluída | —    | `f1c9490` | [41](handoffs/41-grade-compacta.md) |
| 42  | [As janelas da tarefa no compacto](fases/42-janelas-compactas.md)                | 39         | ✅ concluída | —    | `b19e51a` | [42](handoffs/42-janelas-compactas.md) |
| 43  | [Análise e Categorias no compacto](fases/43-analise-categorias-compactas.md)     | 39         | ✅ concluída | —    | `04df9b2` | [43](handoffs/43-analise-categorias-compactas.md) |
| 44  | [Arrastar no toque](fases/44-arrastar-toque.md)                                  | 41, 42     | ✅ concluída | —    | `1163743` | [44](handoffs/44-arrastar-toque.md) |
| 45  | [Jornada no celular e entrega](fases/45-entrega.md)                              | 40, 43, 44 | ✅ concluída | —    | `171809c` | [45](handoffs/45-entrega.md) |

Situações: ⬜ a fazer · 🔄 em andamento (a coluna Vaga diz onde) ·
⛔ bloqueada (o motivo fica em Pendências) · ✅ concluída (integrada na
`main`)

A 38, a 39 e a 40 começam juntas, uma em cada vaga. Quando a 39 chega à
`main`, a 42 e a 43 ficam prontas; a 41 espera também a 38. A 44 vem depois
da 41 e da 42, e a 45 fecha. O caminho mais longo é 38/39 → 41 → 44 → 45:
quatro fases em fila. A 44 é a que pode ficar ⛔ pelo risco do item 0 do
contrato; se ficar, a 45 roda sem ela (o contrato da 45 diz como).

**Migração:** `010` (fase 38).

**Arquivos que mais colidem nesta versão:** `docs/design.md` (o §5.2 entre a
38 e a 39; o §5.3 entre a 41 e a 42); `app/src/features/casca/**` (a 38 tira
o ramo do Mês, a 39 faz o compacto); `app/src/features/grade-horarios/ui/_BlocoDoGrupo.tsx`
e `_ConteudoDoGrupo.tsx` (a 41 e a 42); os page objects de
`app/spec/e2e/suporte/` (todas); `README.md` (a 38 e a 40);
`app/src/shared/config/constantes.ts` (a 38, a 39 e a 44).

---

## Vagas

Cada vaga é uma worktree do git fora do repositório, com o branch da fase,
e com banco de testes e portas próprios no `api/.env.test` dela. Nenhuma tem
`api/.env.development`. O coordenador as monta no começo da versão, pela
receita do handoff da 01b (`docs/plano/v1/handoffs/01b-vagas.md`). São no
máximo três fases ao mesmo tempo, uma por vaga.

*Removidas em 28/10/2026, no fim da v3. Os bancos de teste ficaram.*

| Vaga      | Pasta               | Banco de testes  | API de teste | App de teste | Fase |
| --------- | ------------------- | ---------------- | ------------ | ------------ | ---- |
| principal | este repositório    | `agenda_teste`   | 4001         | 4173         | —    |
| 1         | `../agenda-vagas/1` | `agenda_teste_1` | 4011         | 4183         | —    |
| 2         | `../agenda-vagas/2` | `agenda_teste_2` | 4021         | 4193         | —    |
| 3         | `../agenda-vagas/3` | `agenda_teste_3` | 4031         | 4203         | —    |

---

## Marcos

- **Sem o Mês** (38): a Agenda com Dia e Semana; `/mes` leva à semana; as
  Preferências com Dia ou Semana.
- **A casca cabe no celular** (39): o cabeçalho em duas linhas e a gaveta
  como folha abaixo de 1024 px; o E2E ganha o Pixel 7.
- **A agenda abre no celular** (40): o app chama a API no host da página;
  o README diz como publicar as portas na tailnet.
- **A agenda se usa no celular** (41, 42, 43): a grade, as janelas da
  tarefa, a Análise e Categorias no compacto, pelo toque.
- **Arrastar no toque** (44): pressionar e segurar move a tarefa.
- **Entrega** (45): a jornada no celular, o design, o README e a tag `v3.0`.

## Pendências abertas

*(o coordenador registra aqui o que uma fase deixou para trás e ainda não
foi resolvido, a partir do relatório do subcoordenador)*

Vêm da v2.1 e das versões anteriores e continuam valendo, copiadas na
montagem do plano. As que uma fase da v3 resolve ou toca dizem qual. As que
ajustes depois da v2.1 fecharam estão riscadas.

**Da v3:**

- **Conferir no celular, com você** (fase 45): o teclado na criação (42), o
  toque longo e o tremor do dedo (44), e o `Host` do `tailscale serve` e o
  `strictPort` (40). O que olhar, o esperado e o conserto de cada um estão no
  [handoff da 45](handoffs/45-entrega.md), em "Conferência manual no celular".
- **Prints do celular nunca gerados** (fase 45): o `celular.prints.ts` só
  passou no `typecheck` e no `--list`. `pnpm prints` gera as 8 telas novas (o
  Dia, a Semana, a Análise e Categorias, nos dois temas). A primeira rodada
  fica com você.
- **O veredito das pendências antigas** está na tabela do handoff da 45
  (aceitas ou candidatas). A candidata mais provável de aparecer no uso é a
  rede fora pela tailnet: "Falha de carga sem aviso", as das Preferências e
  de Categorias, e o `pool.on("error")`.
- **A fase 45 parou antes da revisão** (28/10/2026), a seu pedido, e foi
  retomada no mesmo dia: o revisor aceitou os cinco desvios declarados, e a
  suíte completa (373) rodou na bateria, em 32,4 min, sem `flaky`.
- **Ajuste de 27/10/2026 (`6ee8518`), fora das fases:** o `test:e2e` repete uma vez o
  teste que falhou (`--retries=1`; o que passa na repetição sai como `flaky`
  e se registra), e a suíte completa de E2E roda uma vez por fase, depois da
  revisão (`.claude/agents/*.md`, `continuar.md`, README do plano). As
  verificações das fases 38, 39 e 40 feitas antes do ajuste continuam
  valendo: ele não toca o código testado. Motivo: no mesmo dia, uma falha
  instável fez cada vaga rodar a suíte inteira de novo, e uma suspensão do
  notebook por bateria (13:45 a 14:44) derrubou as três rodadas de uma vez.
- **O cenário "sem porta" e o ambiente** (fase 40, revisor): o `acesso.spec.ts`
  sobe um segundo Vite com `envDir: false`, que não isola do `process.env`.
  Com `VITE_API_PORTA` exportado no shell que roda o E2E, esse cenário falha
  sem o código estar errado.
- **Não conferido sem o celular** (fase 40): se o `tailscale serve` repassa o
  `Host` original e se o `strictPort` do Vite convive com a 4710 publicada.
  O revisor espera que sim nos dois casos. *Conferir no celular, com você
  (handoff da 45 traz o plano B da 8710).*
- ~~**`dev:rede` no `app/CLAUDE.md`**~~ (fase 40): continua como "`dev` exposto
  na rede local", sem dizer que não é o caminho do celular. *Fechada pela 45,
  também no README.*
- ~~**O design ainda lista o celular como fora de escopo**~~ (fase 40; linha 42
  do `design.md`): *fechada pela 45.*
- ~~**Comentários da casca que ainda citam o Mês**~~ (fase 38): `_SeletorVisao.tsx`,
  `ControlesDaAgenda.tsx` e `features/casca/README.md` ainda dizem "Dia /
  Semana / Mês"; a 38 os deixou para não colidir com a 39. *Fechada pela 39, no
  rebase.*
- ~~**Carga sobre o número do dia no largo estreito**~~ (fase 39, revisor): entre
  1024 e ~1150 px, na Agenda com a gaveta aberta, a carga "10 pts · 30 min"
  cobre o número do dia. Antes, essas larguras tinham rolagem horizontal; com
  o `minWidth` fora, passaram a ser desenhadas assim. A fase 36 só testa a
  1280 px. *Fechada pela 41: a carga não passa de duas linhas e corta pela
  direita.*
- ~~**Seletor sobre o avatar a 1024 px**~~ (fase 39, revisor): na Análise da semana
  que vira o ano, o seletor "Período" se sobrepõe ao avatar em 33 px, sem
  rolagem. *Fechada pela 43: o título da Análise corta com reticências.*
- **`largo:` e os breakpoints do Tailwind** (fase 39; para a 41, a 42 e a 43):
  no Tailwind 4.3.3, o `largo:` (em px) vem no CSS antes de `sm:`, `md:` e
  `lg:`, e o `max-largo:` antes de `max-xl:` e `max-2xl:`. Combinar `largo:`
  com essas classes na mesma propriedade não funciona. Detalhe no handoff da
  39. A 39 também emendou o contrato da 43 (os campos De e Até ficam no
  conteúdo da Análise e só vão ao cabeçalho no compacto).
- **O commit da 39 foi fechado pelo coordenador** (27/10/2026): o
  subcoordenador caiu com a sessão depois de verificar e antes de amendar e
  relatar. O coordenador amendou as cinco mudanças em stage (cobertas pela
  verificação das 16:41 às 17:06) e escreveu o parágrafo final da seção
  Verificação do handoff.
- **A tabela da Análise a 360 px** (fase 43, revisor): invade 4 px da margem
  direita (o conteúdo termina em 344 px e a tabela em 348), sem rolar. A
  375 px e no Pixel 7 fica certa; numa janela de ~340 px o painel começaria
  a rolar.
- ~~**A Agenda a 1024 px na semana que vira o ano**~~ (fase 43): não foi medida.
  O `TituloDaTela` da casca continua `whitespace-nowrap` no largo; se o
  seletor de visão cobrir o avatar, o conserto é o mesmo da Análise
  (`min-w-0 truncate`). *Fechada pela 45, por medição: o seletor vai até
  960 px, e o avatar começa em 968.*
- ~~**Conferência de rolagem no painel**~~ (fase 43; para a 41): a 43 criou
  `app/spec/e2e/suporte/painel.ts` (`semRolagemHorizontalNoPainel`), porque o
  `semRolagemHorizontal` da 39 só mede o documento. *Fechada pela 41: a grade
  usa a mesma conferência, e o `GradeHorarios.transbordoHorizontal()` saiu.*
- **O `title` das colunas da Análise** (fase 43): o contrato dizia que "o
  período continua no `title`", mas ele nunca esteve lá. Vale o período no
  `h1` e o `title` sem mudança (`decisoes.md`, fase 43).
- **A formatação das tabelas do `design.md`** (27/10, 23:06): uma mudança só
  de alinhamento, sem commit, fora das fases (provavelmente o formatador do
  editor). Voltou sem conflito depois da 43, mas não depois da 41: está no
  `git stash` ("formatacao das tabelas do design.md"), e o `design.md` da
  worktree principal é o da `main`. *Com você:* descartar
  (`git stash drop`, o que a 45 recomenda, porque o `design.md` mudou muito)
  ou reformatar.
- **Carga com três dígitos no largo estreito** (fase 41, revisor): entre 1024
  e ~1110 px, com a gaveta aberta, "100 pts" aparece como "10…". O corte é
  pela direita e o `title` traz a carga inteira, mas ainda mostra outro
  número num caso raro.
- ~~**A prova de "o dedo não arrasta" é instantânea**~~ (fase 41, revisor): só a
  conferência com 8 px andados separa o código novo do antigo. *A 44 mantém
  um cenário em que o dedo que anda antes do temporizador não arrasta.* O
  toque é tratado por `ehToque` em `_usePressionarSemArrastar.ts`, e o handoff
  da 41 diz o que a 44 troca. *Fechada pela 44.*
- **A área de toque efetiva fica abaixo de 40 px** (fase 41): 32 × 24 px num
  bloco de 30 min e 33 × 22 px na faixa, porque a tarefa corta a área.
  Decisão registrada (`decisoes.md`, fase 41), com a área presa ao
  `pointer-coarse:`.
- **E2E na bateria** (28/10/2026): com o notebook na bateria (de 98 % a 65 % em
  ~40 min) e duas vagas rodando, as suítes da 41 e da 42 levaram ~50 min, e
  algumas caíram por tempo esgotado no `page.goto` e no login, sem nenhuma
  suspensão. Na tomada, a da 41 passou inteira em 17,6 min, e a da 42 em
  13,2 min (356). Com duas suítes juntas, `repeticao.spec.ts` e
  `repeticao-gravada.spec.ts` (muitos `page.goto` por cenário) são os primeiros
  a esgotar os 30 s; pior na bateria ou com E2E de outro projeto rodando.
- **A folha pula quando o aviso entra ou sai** (fase 42, revisor): com uma
  folha aberta, o conteúdo sobe 68 px quando o aviso de desfazer aparece e
  desce 8 s depois. Na folha do grupo, um toque rápido na posição antiga pode
  cair noutra linha. Se incomodar no aparelho: reservar o espaço sem deslocar,
  ou animar.
- **A edição a 360 px com "(dia seguinte)"** (fase 42): a página rola na
  horizontal, porque a linha das horas de `entities/tarefa/ui/CamposHorario.tsx`
  não quebra (um `flex-wrap` resolveria). A 412 px cabe.
- **Teclado do celular na criação** (fase 42, revisor): a folha foca o título
  e abre o teclado, e o Salvar provavelmente fica atrás dele até a pessoa
  fechá-lo. *Conferir no celular, com você.*
- **O toque longo não foi visto num celular de verdade** (fase 44): no Chromium
  emulado, segurar não dispara `contextmenu`. Se no Android o arraste cair
  perto dos 500 ms, o conserto é um `preventDefault` no `contextmenu` enquanto
  a pressão do dedo está armada (`mover-tarefa/ui/_pressao.ts`). *Conferir no
  celular, com você.*
- **O tremor do dedo contra o limiar** (fase 44, revisor): o dedo que anda
  `LIMIAR_ARRASTE_PX` (5 px) antes dos 500 ms não arrasta, e a folga do Android
  é de 8 dp (~21 px no Pixel 7). Se o arraste falhar no aparelho, a saída é um
  limiar próprio do dedo, no §9. *Conferir no celular, com você.*
- **O CDP solta os dedos por id crescente** (fase 44; para a 45): no
  `touchEnd`, não pela ordem da lista. O `suporte/toque.ts` tem
  `tocarESegurar`, `segurarEArrastar` e `DoisDedos`.
- **Guarda sem etapa vermelha** (fase 42): o `!porCimaDasFolhas` do
  `onFocusOutside` do `PopoverOuFolha` é defesa sem caminho alcançável hoje;
  nenhum teste a prova.
- **Comentários que só falam em popover** (fase 42): `_BlocoDoGrupo.tsx:35-37`
  e `_TarefaDoGrupo.tsx:24-28`; o README de `grade-horarios` já fala na folha.
- **A folha do grupo é modal** (fase 42; para a 44): com ela aberta, o `body`
  fica sem eventos de ponteiro e a grade sai da árvore de acessibilidade. Em
  E2E no compacto, com uma folha aberta, um `toHaveCount(0)` do que está atrás
  passa no vazio (use `includeHidden`); confira "aberta" pelo `data-state`.
  Detalhe no handoff da 42.

**Da v2.1:**

- ~~**Versão do `openapi.yaml`**~~ (fase 35): *fechada depois da v2.1*: o
  contrato está em `0.12.0` desde a fase 38.
- **Números da massa fixos** (fase 35): os testes `dosDias` de
  `GestorAnalise.spec.ts` e `AnaliseControlador.spec.ts` fixam números da
  massa do usuário 1 em outubro (114 pontos, a semana de 04 a 10/10). Quem
  mexer nessa massa muda esses testes junto.
- **Diálogo de Preferências com a carga falhada** (fase 37, revisor): se o
  `GET /preferencias` falhou ou ainda não chegou, o diálogo marca Semana. O
  Salvar manda sempre o campo, então salvar nesse estado sobrescreve o que
  estava gravado (`features/preferencias/ui/_FormularioPreferencias.tsx`).
- **Recarga depois de salvar** (fase 37, revisor): se o `PATCH` passa e o
  `GET` do `recarregar` falha, o diálogo fecha como sucesso. Até recarregar a
  página, `/` abre a visão antiga (`_useSalvarPreferencias.ts`).
- **Logs das vagas no mesmo scratchpad** (fase 37): o scratchpad é um só para
  as três vagas, e um log de E2E da vaga 1 sobrescreveu o da vaga 3. Os
  subcoordenadores nomeiam os logs com a vaga (`vaga3-*.log`).
- **O "·" cortado da carga sem E2E** (fase 36): quando a carga quebra em duas
  linhas, o "·" é cortado pelo `overflow`, e o `toBeVisible` não vê esse
  corte. *Fechada no compacto pela 41; no largo continua.*
- **Asserções "sem %" por construção** (fase 36): em dias só futuros da
  Semana, algumas continuam e passam sempre, porque o cabeçalho não desenha %
  de hoje em diante (`jornada.spec.ts` passo 4, o "antes" da virada em
  `produtividade.spec.ts` e `virada-do-dia.spec.ts`).
- **A aparência da "Não fiz" está escrita em cinco lugares** (fase 34,
  revisor): `grade-horarios/ui/_contorno.ts`, `grade-mensal/ui/_TarefaMes.tsx`,
  `grade-mensal/ui/_MarcadorDaLinha.tsx`, `mover-tarefa/ui/_CaixaDoFantasma.tsx`
  e `detalhes-tarefa/ui/_QuadradinhoDaTarefa.tsx`. *Desde a fase 38 são três:
  os dois da grade mensal saíram.*
- **Nenhum teste prova que a carga não muda com o "Não fiz"** (fases 35/36 ×
  33/34, revisor): hoje vale porque a soma nem recebe o estado da tarefa.
  Faltaria um caso no Vitest (`Carga.spec.ts`).

**Da v2:**

- **Vigia da manhã sem o guarda do botão** (fase 24, revisor): o `pointermove`
  de `mover-tarefa/ui/_usePressionarSemArrastar.ts` não confere `ev.buttons`.
  Se o `pointerup` se perder, o próximo clique de verdade é engolido uma vez.
  O conserto é o guarda do `useArraste`. *Nem a 41 nem a 44 fecharam (era
  opcional).*
- **API de teste cai com `ECONNRESET`** (fase 24): o pool do `pg` não tem
  `on("error")`, e um reset do Postgres num cliente ocioso derruba a API e o
  resto da suíte E2E (e também o `pnpm dev`).
- **Fantasma sobre a faixa** (fase 24, revisor): ao arrastar uma tarefa longa
  para a faixa "dia inteiro", o fantasma fica com a altura do bloco. Só visual.
- **Ano nas pontas do calendário** (fase 30, revisor): em
  `/analise/ano/9999/1/1`, "Próximo ano" lança `RangeError` no clique e nada
  acontece; o mesmo vale para "Ano anterior" em `/analise/ano/1/2/1`
  (`entities/visao/model/periodoDaAnalise.ts`).
- **Regra do Personalizado em duas cópias** (fase 30, revisor):
  `personalizadoDe` em `entities/visao` (a URL) e `validarPeriodo` em
  `features/analise` (os campos, com as mensagens). Hoje dão o mesmo resultado.
- **Massa da Análise** (fase 30): `api/sql/teste/050-analise.sql`, usuário 5
  (`usuario.analise@example.com`), categorias 50 a 61 e tarefas 60 a 75. A
  primeira categoria criada pela API tem id 62, e o primeiro usuário, o 6.
- **Concluída esmaecida nos popovers** (fase 28, revisor): a cor da concluída
  se mistura com `--background`, mas os popovers do "+N mais" e dos detalhes
  usam `--popover`. No escuro, o bloco concluído fica mais escuro que o fundo
  do popover. Só visual. *Desde a fase 38 ficam o dos detalhes e o
  da faixa.*
- **Candidatas a fase futura** (veredito da fase 32): `pool.on("error")`, o
  guarda do botão na vigia da manhã e o `api/docs/openapi.html`, que nunca é
  regenerado (apagar ou ganhar um comando). *O `TS2352` dos specs no
  `check:static` foi fechado por um ajuste depois da v2.1.* Ficaram fora da
  v3 (escopo §9).
- ~~**VERSOES-INSTALADAS incompleto**~~ (fase 32): o `app/VERSOES-INSTALADAS.md`
  não lista o `cmdk` 1.1.1 nem o `@fontsource-variable/roboto` 5.3.0. *Fechada
  pela 45.*
- **Comentário velho na massa** (fase 32, revisor):
  `api/sql/teste/007-categorias.sql:16` diz que a primeira categoria criada
  pela API tem id 50. Desde a `050-analise.sql` é o 62.
- ~~**Specs do app fora do typecheck**~~ (fase 32, revisor): *fechada por um
  ajuste depois da v2.1*: o `typecheck` do app confere `spec/**`.
- **"Mais opções" sem page object** (fase 32, revisor): quatro specs acham o
  botão direto. *A 42 criou `PopoverCriacao.maisOpcoes`, e o spec novo o usa;
  os quatro specs antigos continuam achando o botão direto.*
- **`react-is` emprestado** (fase 31, revisor): o peer do Recharts é
  satisfeito pelo `react-is@16.13.1` que vem do `eslint-plugin-react`. Com
  React 19, um `<Cell>` dentro de fragmento é descartado sem erro.
- **`chart.tsx` com o import trocado** (fase 31): um `shadcn add chart
  --overwrite` volta ao `{ cn } from "cn"` e traz de novo o pacote `cn`. *A
  fase 39 roda `shadcn add sheet`: confira que o `chart.tsx` não voltou.*
- **Tons que se repetem** (fase 31, revisor): numa categoria com cinco ou
  mais subcategorias, a 1ª e a 5ª têm o mesmo tom.
- ~~**A web-design-guidelines não foi aplicada**~~ na fase 31, porque não havia
  rede. *Fechada pela 43: aplicada à Análise e a Categorias, sem a parte de
  teclado e leitor de tela.*
- **A Agenda pede `GET /analise` a cada carga** (fase 31): é a pizza da
  gaveta. A carga da fase 36 é outra consulta, só no Dia e na Semana.
- ~~**Spec da API com erro de tipo fora da verificação**~~ (fase 27):
  *fechada por um ajuste depois da v2.1*: o `typecheck` da API confere os
  specs, e o `TS2352` foi corrigido.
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
  vira promessa rejeitada sem tratamento no menu, e o cookie fica.
- **Falha de carga sem aviso** (fase 09): um 500 ou a rede fora no
  `GET /ocorrencias` deixa a grade vazia e só marca `falhou`. Também não
  aparece aviso quando uma operação falha depois que o usuário já abriu outro
  popover (fase 12). *No celular, pela tailnet, a rede fora é mais comum:
  candidata a fase futura.*
- **Faixa expandida sem limite de altura** (fase 09, revisor): com ~27 ou mais
  tarefas sem hora num dia ela aperta a grade, e com ~31 a grade some. *No
  compacto piorou pouco (fase 41): a 412 × 915, com 27 a grade fica com 9 px,
  e com 28 some.*
- **Teste de custo da produtividade com folga curta** (fase 06): a folga é de
  ~1,8× e pode reprovar sob a carga de E2E de outras vagas. Se reprovar, rode
  de novo e registre; não afrouxe o limite. A fase 33 mediu de novo (45,6 ms
  na produtividade e 65,3 ms na Análise com a máquina livre; sob o E2E de
  outras vagas reprovou em 6 de 9 rodadas). Continua aberta.
- **Teste de custo da Análise copiado** (fase 29, revisor):
  `AnaliseControlador.spec.ts` repete umas 70 linhas do teste de custo da
  produtividade, com os mesmos ids 10000 a 10299. Hoje não colide
  (`--no-file-parallelism`).
- **Referência ingênua duplicada** (fase 06): a da fase 03 está copiada em
  `api/spec/modulos/produtividade/referenciaIngenua.ts`.
- ~~**`nomeDaTarefa` duplicada**~~ (fase 10): está em `features/grade-horarios` e
  em `features/grade-mensal`. *Fechada pela fase 38.*
- **Operação durante um desfazer** (fase 07, revisor): uma operação sobre a
  mesma tarefa que espere a trava do desfazer responde 404. Janela de
  milissegundos.
- ~~**"+N mais" do Mês com o fantasma**~~ (fase 12, revisor): numa célula onde só
  cabe uma linha, o rótulo vira "+(n+1) mais" com só n escondidas. *Fechada pela fase 38.*
- **Excluir duas vezes a mesma tarefa** (fase 12, revisor): com o `DELETE`
  pendente, excluir de novo dá 404 e uma mensagem de erro.
- **Decisão de produto em aberto** (fase 12): com a criação ou os detalhes
  abertos, um clique num horário vazio fecha o popover e abre a criação ali; o
  Google só fecha. *No compacto ficou decidida pela 42 (§5.5): a folha é
  modal e o toque fora só fecha, como no Google. No largo, continua.*
- **Arraste durante um movimento pendente, ordem otimista no Mês e na faixa,
  recarga atropelada, arraste sem limpeza na desmontagem, toque e rolagem
  automática** (fase 14, revisor): janelas curtas e uso com mouse; nenhuma
  perde dado. *A parte do Mês saiu com a fase 38; o toque e a rolagem
  automática, com a 44. O laço da rolagem automática também não para na
  desmontagem: se a grade sair da tela no meio de um arraste, o
  `requestAnimationFrame` segue até o gesto acabar, sem efeito (fase 44,
  revisor).*
- **Fechar a aba com mudança não salva** (fase 13): sem `beforeunload`.
- **Atalho enganoso numa ocorrência movida** (fase 13, revisor) e
  **ocorrência movida aberta pelo endereço** (fase 13).
- **E2E intermitente** (fases 13 e 15): a linha da hora 2 px fora
  (`grade-horarios.spec.ts`) e "o clique fora descarta a criação sem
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
  Com a fase 33, o "Não fiz" anda como a conclusão e tem o mesmo destino.
- **Senha na linha de comando** (fase 16): o `pnpm usuario:criar` deixa a senha
  no histórico do PowerShell; o README avisa e ensina a apagar.
