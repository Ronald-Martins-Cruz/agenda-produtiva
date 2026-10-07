# Handoff 12: Criar, ver, concluir e excluir

Estado: **completa**. Retomada de um construtor que caiu depois da etapa de testes (specs, page objects,
a constante `MINUTOS_TRECHO_CLIQUE`, o formatador `diaDaSemanaDiaEMes` e os shadcn `checkbox`, `dialog`,
`native-select`, `radio-group` e `textarea`), sem handoff. Os cinco comandos passam na vaga 1:
`pnpm -C api check:static` (código 0, type-coverage 100 %, dependency-cruiser sem violação, Semgrep com
0 achados, arquivos novos no índice por `git add`, sem commit), `pnpm -C api test` (23 arquivos, 544
testes; a API não mudou), `pnpm -C app typecheck` (e `typecheck:e2e`), `pnpm -C app lint` (0 erros; os 2
avisos de sempre, nos vendorizados `button.tsx` e `field.tsx`) e `pnpm -C app test:e2e` (**91**: os 68
de antes e os 23 novos). Os dois specs novos rodaram com `--repeat-each=2`: 42 de 42 (antes dos 2
cenários do ajuste da revisão; depois do ajuste, a suíte inteira rodou de novo e passou).

**Ajuste da revisão (pedido do subcoordenador):** uma operação que termina só fecha o popover se ele
ainda for o da mesma abertura que a iniciou (ver "Corrida da operação que termina", em Decisões).

## O que ficou pronto

Clicar num horário vazio (Dia e Semana, em trechos de 30 min), na faixa "dia inteiro", num dia do Mês ou
em "Criar" abre o popover rápido (título, data, hora ou "Dia inteiro", peso e descrição), com o bloco
fantasma na grade. Clicar numa tarefa abre os detalhes (data e hora no formato do Google, repetição em
texto, peso, descrição), de onde se conclui, desmarca, edita (vai a `/tarefas/:id/editar`, ainda um
aviso) e exclui; a repetida pergunta o escopo num diálogo reaproveitável. Toda alteração guarda o
`alteracaoId` num ponto único e chama o `recarregar`: a grade e a produtividade acompanham.

## Contratos para as próximas fases

### Depois de toda alteração (o padrão que 13, 14 e 15 seguem)

```ts
const { recarregar } = useOcorrencias();      // @/entities/ocorrencia
const { registrar } = useAlteracoes();        // @/entities/alteracao
const alteracaoId = await tarefaService.excluir(alvo, escopo);   // qualquer método que altera
registrar(alteracaoId, "excluir");            // "criar" | "editar" | "concluir" | "desmarcar" | "mover" | "excluir"
await recarregar();                           // grade + produtividade
```

### `@/entities/alteracao` (novo): o ponto único do `alteracaoId`

- `ProvedorAlteracoes`, montado em `app/App.tsx` **acima do `RouterProvider`** (sobrevive a ir à página
  de edição e voltar).
- `useAlteracoes()` → `{ ultima: { id, acao } | null, registrar(id, acao) }`. `registrar` é estável e
  cada chamada cria um objeto novo em `ultima` (mesmo com o mesmo id). Só guarda: não chama a API.
- **Para a fase 15:** a `acao` diz o texto do aviso ("excluir" → "Tarefa excluída" etc.), e `"criar"` /
  `"editar"` são os que fecham o aviso aberto sem mostrar desfazer. O `desfazer` (POST
  `/alteracoes/:id/desfazer`) pode morar nesta mesma entidade.

### `@/entities/tarefa` (novo)

- `Tarefa` e `Repeticao` (classes, `deObjeto`), de `GET /tarefas/:id`. `Repeticao` achata a união da API:
  `frequencia`, `intervalo`, `diasSemana` (só na semanal; vazio nas outras), `mensal` (`{ tipo:
  "diaDoMes" } | { tipo: "diaDaSemana", ordinal: 1|2|3|4|-1 }`, só na mensal) e `termino` (`nunca`, `em`
  com `data`, `apos` com `ocorrencias`).
- Tipos: `Escopo` e `ESCOPOS`, `RespostaEscopo` (`Escopo | "cancelado"`), `InicioTarefa` (`{ data, hora }`,
  hora nula = dia inteiro), `Rascunho` (`InicioTarefa & { titulo }`), `DadosNovaTarefa` (corpo do POST),
  `AlvoOcorrencia` (`{ tarefaId, dataOriginal }`).
- **`tarefaService`**: `criar(dados): Promise<number>`, `buscar(id, signal?): Promise<Tarefa>`,
  `definirConclusao(alvo, concluida): Promise<number>`, `excluir(alvo, escopo | null): Promise<number>`.
  Os `Promise<number>` são o `alteracaoId`. Com `alvo.dataOriginal === null` (avulsa), não manda
  `dataOriginal` nem `escopo`. Resposta não-ok vira `Error`. **A fase 13 acrescenta aqui o `editar`
  (PATCH) e a 14 o `mover`**, no mesmo estilo.
- **`descreverRepeticao(repeticao, inicio): string`** (`inicio` = a `data` da série, de onde saem o dia do
  mês, o dia da semana da mensal e o dia e o mês da anual). Textos: "Diariamente" / "A cada N dias";
  "Semanal: cada segunda-feira, quarta-feira e sexta-feira" / "A cada N semanas: cada …" / "Todos os dias
  úteis (segunda a sexta-feira)" (semanal de intervalo 1 em seg a sex); "Mensal no dia 6" / "Mensal na
  última sexta-feira" / "Mensal no primeiro sábado" (domingo e sábado no masculino) / "A cada N meses …";
  "Anual em 6 de outubro" / "A cada N anos em …"; término: ", até 30 de outubro de 2026", ", 4 vezes",
  ", 1 vez". Os atalhos do seletor de repetição da fase 13 ("Semanal: cada terça-feira" etc.) batem com
  estes textos.
- **`DialogoEscopo({ aberto, titulo, escopos?, aoResponder })`**: modal (Radix Dialog) com o título dado
  (ex.: "Excluir tarefa recorrente"), as opções `radio` "Esta tarefa", "Esta e as seguintes", "Todas as
  tarefas" (`escopos` escolhe quais e a ordem; padrão os três; a fase 13 passa `["seguintes", "todas"]`
  ao mudar a repetição), a primeira oferecida marcada, e os botões "Cancelar" e "OK".
  `aoResponder(resposta)` é chamado **uma vez por abertura**: o escopo no OK, `"cancelado"` em Cancelar,
  Esc ou clique fora. Quem abre fecha (`aberto = false`); mudar `aberto` por prop não chama
  `aoResponder`. O conteúdo remonta a cada abertura (a seleção volta à primeira).
- `nomeDoFantasma(rascunho)` ("Nova tarefa: <título ou (Sem título)>[, hora]"), `tituloDoRascunho` e
  `TEXTO_DO_ESCOPO`.

### `@/features/criar-tarefa` (novo)

- `useCriacao(): ControleCriacao` (estado guardado pela rota): `abrir(inicio, ancora: DOMRect)`,
  `abrirAgora(ancora)` (o "Criar"), `alterar(campos)`, `fechar()` (fecha o que estiver aberto: a rota,
  ao abrir os detalhes), **`fecharAbertura(abertura)`** (fecha só se o aberto ainda é aquela abertura:
  o próprio popover e o salvar que termina), `rascunho` (o que as grades desenham), `formulario`,
  `ancora`, `abertura` (número da abertura atual; muda a cada `abrir`).
- `PopoverCriacao({ criacao })`: `dialog` "Nova tarefa". Dentro do `ProvedorOcorrencias` e do
  `ProvedorAlteracoes`. Salvar: `POST /tarefas` → `registrar(id, "criar")` → **espera o `recarregar`** →
  fecha **a própria abertura** (assim o fantasma some junto com a tarefa de verdade aparecendo; se o
  usuário já abriu outra criação, ela fica). Recusa: `alert` "Não foi
  possível salvar a tarefa." e continua aberto.
- **"Mais opções" (fase 13):** o formulário vive em `useCriacao().formulario` (`FormularioCriacao`:
  `titulo`, `data`, `hora` como texto dos campos, `diaInteiro`, `peso`, `descricao`); o botão pode ir no
  `_FormularioCriacao.tsx`, que já recebe o formulário inteiro.

### `@/features/detalhes-tarefa` (novo)

- `useDetalhes(): ControleDetalhes` (`alvo`, `abertura`, `abrir(ocorrencia, ancora)`, `fechar()`,
  `fecharAbertura(abertura)`, com o mesmo sentido da criação).
- `PopoverDetalhes({ detalhes, hoje })`: `dialog` "Detalhes da tarefa". Concluir/desmarcar e excluir
  fecham depois que a API aceita e então chamam o `recarregar` (sem esperar a carga para fechar). Excluir
  numa ocorrência de série troca o popover pelo `DialogoEscopo`; "cancelado" fecha tudo.
- `caminhoDaEdicao(ocorrencia)` (interno): `/tarefas/:id/editar`, com `?data=<dataOriginal>` numa
  ocorrência de série.

### Rotas

- **`/tarefas/:id/editar`** (`routes/tarefa/RotaEditarTarefa.tsx`, registrada em `app/router.tsx` dentro
  do `ExigeSessao`): por enquanto, `heading` "Editar tarefa", o texto "A página de edição ainda não está
  pronta." e o link "Voltar à agenda". **A fase 13 troca o componente** (o caminho fica).
- `RotaAgenda` guarda `useCriacao()` e `useDetalhes()` (antes dos `return` antecipados), liga as grades e
  o "Criar", e põe `<PopoverCriacao>` e `<PopoverDetalhes>` dentro dos dois provedores. Abrir um fecha o
  outro.

### Encaixes nas grades e na casca

- `GradeHorarios({ dias, rascunho?, aoAbrirTarefa?, aoClicarHorario? })` e `GradeMensal({ data, hoje,
  rascunho?, aoAbrirTarefa?, aoClicarDia? })`; os detalhes nos READMEs das duas.
- `aoAbrirTarefa(ocorrencia, ancora)`: `onClick` dos botões de tarefa (faixa, bloco, célula e popover do
  "+N mais"); `ancora` = `getBoundingClientRect()` do botão.
- `aoClicarHorario` / `aoClicarDia`: `onClick` na **coluna** (`group` "Horários de …"), na **célula da
  faixa** e na **célula do Mês**, filtrado por `cliqueNoEspacoLivre` (`@/shared/lib/clique`): o alvo
  está dentro do elemento no DOM e não está dentro de um `button` (o que vem do portal do "+N mais" não
  conta).
- **Atenção, fase 14:** os botões de tarefa já têm `onClick` (abrem os detalhes), e a coluna e as células
  têm `onClick` (abrem a criação). Um arraste termina com um `click` no ancestral comum do
  `pointerdown` e do `pointerup`: soltar uma tarefa noutro horário da mesma coluna dispararia a criação, e
  soltar no lugar dispararia os detalhes. O arraste precisa engolir esse `click` (passou de
  `LIMIAR_ARRASTE_PX` → `preventDefault`/`stopPropagation` no `click` seguinte, ou um sinalizador).
- Fantasmas: `img` "Nova tarefa: …" na coluna (bloco de `MINUTOS_BLOCO_TAREFA`, largura toda, `z-10`,
  `pointer-events-none`), na célula da faixa (linha depois das tarefas) e na célula do Mês (primeira
  linha; conta como uma linha no "+N mais").
- `Casca.aoCriar` mudou de `() => void` para **`(ancora: DOMRect) => void`** (o retângulo do botão Criar).

### Âncora dos popovers

`AncoraFixa({ retangulo })` (`@/shared/ui/AncoraFixa`): `PopoverAnchor` com `virtualRef` num retângulo
capturado no clique. O popover não pula quando o elemento clicado some ou muda (o "+N mais" fecha, a
grade recarrega). Os dois popovers usam `side="right"`, `align="start"`, `sideOffset={8}`,
`collisionPadding={16}` (o Radix vira para a esquerda sem espaço). O "Criar" ancora no próprio botão.

### Page objects e suporte (`app/spec/e2e/suporte/`)

- `PopoverCriacao`: `dialogo`, `titulo`, `data` (`AAAA-MM-DD`), `hora` (`HH:mm`), `diaInteiro`
  (checkbox), `peso` (combobox, `selectOption("7")`), `descricao`, `salvar`, `erro`; `criar(titulo)`.
- `PopoverDetalhes`: `dialogo`, `titulo` (heading), `concluir`, `desmarcar`, `editar`, `excluir`,
  `fechar`, `erro`; `texto(linha)` (texto exato de uma linha).
- `DialogoEscopo(page, titulo)`: `dialogo`, `opcoes`, `ok`, `cancelar`, `opcao(nome)`;
  **`escolher(nome)` marca, confirma e espera o diálogo sumir** (ver Surpresas).
- `GradeHorarios`: `fantasma(onde)`, `clicarNoHorario(dia, minutos)` (meio da largura, na altura do
  minuto), `clicarNaFaixa(dia)` (4 px acima do fim da célula). `GradeMensal`: `fantasma(onde)`,
  `clicarNoDia(dia)` (8 px acima do fim da célula).
- `rede.ts` (ajuste da revisão): `segurarResposta(page, padrao, metodo)` → `{ pedido, liberar }`. Prende
  os pedidos `metodo` que casam com o glob até `liberar()`; `pedido` resolve quando o primeiro chega à
  rota. Para agir na tela com uma operação pendente (a fase 15 pode usar no desfazer).
- `massa.ts`: `restaurarMassa()` roda `pnpm db:seed` da API (o mesmo do setup, banco de `.env.test`). Os
  specs que **alteram** tarefas chamam no `beforeEach` e no `afterAll`, para os outros specs lerem a
  massa intacta. As fases 13 a 15 devem fazer o mesmo.

## Granularidade de clique

`MINUTOS_TRECHO_CLIQUE = 30` (`shared/config/constantes.ts`, já posta pelo construtor anterior): o minuto
sob o ponteiro (`minutoNaColuna(y, altura)` = `floor(y / altura × 1440)`, entre 0 e 1439) vai para o
começo do seu trecho de 30 min (`inicioDoTrecho`): 15:40 → 15:30, 16:10 → 16:00. É o que o Google faz na
grade de 1 hora. A âncora é o trecho (a altura de um bloco).

## TDD (etapa vermelha)

**Vermelho de partida (do construtor anterior, confirmado e repassado pelo subcoordenador):** os 21
cenários dos dois specs rodaram sem código de feature e falharam pelo comportamento ausente; o
`typecheck` passava. Por comportamento:

- criar por horário (Semana e Dia), fantasma, "Dia inteiro", faixa, Mês, "Criar", data e hora digitadas,
  título vazio, clique fora e recusa da API: o `dialog` "Nova tarefa" não existia (o clique na grade e o
  "Criar" não faziam nada);
- detalhes da avulsa e da repetida (Semana, Mês e "+N mais"): o `dialog` "Detalhes da tarefa" não
  existia (o clique na tarefa não fazia nada);
- concluir e desmarcar, excluir a avulsa, os três escopos, cancelar o escopo e editar: os cliques nos
  botões do popover estouravam o tempo.

**Verde:** os 21 passaram depois da implementação, com as duas correções de spec da seção abaixo.

**Ajuste da revisão (corrida da operação que termina), 2 cenários novos, escritos antes do conserto:**

- "um salvar que termina depois de abrir outra criação não fecha a nova": com o POST preso, abre outra
  criação noutro horário e digita; ao soltar, a primeira tarefa apareceu na grade e então
  `toBeVisible()` do `dialog` "Nova tarefa" falhou (`element(s) not found`): o `fechar` do primeiro
  salvar fechou a criação nova;
- "um concluir que termina depois de abrir os detalhes de outra tarefa não fecha os novos": com o PUT
  preso, abre os detalhes de E; ao soltar, D ficou riscada e `toBeVisible()` de "Detalhes da tarefa"
  falhou (`element(s) not found`).

Verdes depois de `fecharAbertura`. O vermelho dos dois é o código antigo (o `fechar` global), que é
exatamente a mutação que eles guardam.

**Mutações** (cada uma desfeita; rodadas em lote, cada mutação mirando cenários diferentes):

| Mutação | Cenário que falhou |
|---|---|
| Trecho de 60 min no lugar de 30 | Semana (`Expected "15:30", Received "15:00"`) e fantasma |
| Título sem `trim` | título vazio (`Salvar` habilitado com espaços) |
| Próxima hora cheia sem o `+1` | "Criar" (`Expected "11:00", Received "10:00"`) |
| Detalhe sempre sem o ano | data e hora digitadas (2027) |
| Sem o `alert` de erro | recusa da API |
| `onOpenChange` da criação ignorado | clique fora (`Expected 0, Received 1`) |
| Fantasma do Mês não desenhado | Mês |
| Término "N ocorrências" no lugar de "N vezes" | repetição em texto |
| Edição sem `?data=` | editar (`/tarefas/21/editar` sem a data) |
| Sem o `recarregar` depois de concluir/excluir | concluir, concluir na série, avulsa, "Esta tarefa", "Esta e as seguintes", "Todas" (os 4 de excluir, depois da correção do `escolher`) |
| Escopo sempre "todas" | "Esta tarefa" e "Esta e as seguintes" (`Expected 1, Received 0`) |
| Cancelar exclui "esta" | cancelar o escopo |
| "Dia inteiro" mandando a hora | "Dia inteiro", faixa, Mês e fantasma |
| Conclusão sempre `true` | desmarcar (`Expected "D, 14:00", Received "D, 14:00, concluída"`) |

## Mudanças nos specs herdados (nenhum item da tarefa 5 se perdeu)

1. **Lint** (pedido no prompt): `import type { Casca }` em `criar-tarefa.spec.ts`, e o `describe` "criar
   pelo clique num horário vazio" (106 linhas) dividido em dois: o mesmo nome com os 3 cenários com hora
   e "criar sem hora no Dia e na Semana" com os 2 sem hora. Nenhum cenário mudou.
2. **Percentuais errados no spec** (`detalhes-tarefa.spec.ts`): concluir D dá 20 de 23 = 86,96 % e o
   spec esperava "87%"; excluir D dá 18 de 21 = 85,71 % e o spec esperava "86%". O design §4.1 e a API
   (`Math.floor`) arredondam **para baixo**: "86%" e "85%". Corrigi a expectativa, com um comentário.
3. **`DialogoEscopo.escolher` passou a esperar o diálogo sumir.** Sem isso, "Esta e as seguintes" passava
   mesmo sem o `recarregar` (achado por mutação; ver Surpresas). O cenário continua afirmando o mesmo; só
   deixou de passar no vazio.

## Decisões que o contrato não fechava

- **Âncora fixa** (retângulo do clique, `virtualRef`) em vez do elemento: a tarefa clicada dentro do
  "+N mais" some quando ele fecha (clique fora), e o popover pularia para o canto no meio do clique.
- **"Criar" ancora no próprio botão**, à direita. O Google abre a criação no meio da tela; aqui o popover
  fica ao lado do botão, e o fantasma aparece na grade se hoje está visível.
- **Abrir sem hora (Mês, faixa) já deixa uma hora no campo**, a do próximo horário cheio de agora, para o
  usuário desmarcar "Dia inteiro" sem ter de digitar. Sem número novo.
- **Salvar desabilitado também com data ou hora inválidas** (`dadosDaTarefa` devolve `null`), além do
  título vazio. O fantasma some enquanto a data ou a hora estão inválidas.
- **Criar espera o `recarregar` antes de fechar**; concluir e excluir fecham assim que a API aceita e
  recarregam depois (o popover não fica parado na tela esperando a grade).
- **Excluir uma ocorrência**: o popover dá lugar ao diálogo (como no Google); "cancelado" fecha tudo; se
  a API recusar, o popover volta com o erro.
- **A repetição em texto vem de `GET /tarefas/:id`**, pedida ao abrir os detalhes, e só nas repetidas: a
  ocorrência não traz a regra. Até a resposta, a linha não aparece.
- **Data no detalhe**: o ano aparece só quando difere do de hoje (como o Google). Formatador novo
  `diaEMes` ("6 de outubro") no `data-civil`, para a anual.
- **Clique noutro horário com a criação aberta**: o `pointerdown` fecha (clique fora do Radix) e o
  `click` abre outra criação no lugar novo. O Google só fecha. Barato de mudar se incomodar.
- **`descreverRepeticao`, `nomeDoFantasma` e os textos do escopo no segmento `ui/` da entidade**:
  vocabulário de tela (skill separacao-dominio-ui). `Escopo`, `Rascunho` etc. no `model/`.
- **Corrida da operação que termina** (ajuste da revisão, decisão do subcoordenador). Os dois controles
  guardam o número da abertura junto com o estado (`useRef` contador, a cada `abrir`), e o popover só
  fecha a si mesmo: `PopoverCriacao` e `PopoverDetalhes` passam aos filhos `fecharAbertura(abertura)` no
  lugar do `fechar` global (Esc, clique fora, Fechar, salvar, concluir, excluir, cancelar o escopo,
  editar). Se o usuário abriu outro popover no meio, a operação ainda guarda o `alteracaoId` e chama o
  `recarregar`, mas não mexe no popover novo. O erro de uma operação recusada é estado da instância que
  a começou (o popover remonta a cada abertura, `key={abertura}`), então nunca aparece no novo. O
  `fechar()` global ficou só para a rota (abrir a criação fecha os detalhes e vice-versa).
- **Pendência 1 (`nomeDaTarefa` duplicada): não mexi.** Nenhuma feature desta fase precisou dela; o
  fantasma tem nome próprio (`nomeDoFantasma`, em `entities/tarefa`, já único).
- **Horas como texto num lugar só para o código novo:** `@/shared/lib/hora` (`ehHora`, `minutosDaHora`,
  `horaDosMinutos`). O `textoDaHora` da grade de horários (fase 09) ficou como estava.

## Arquivos fora do "Você possui" (mudança mínima)

- `app/src/app/App.tsx` (o `ProvedorAlteracoes`) e `app/src/app/router.tsx` (a rota de edição).
- `app/src/routes/agenda/RotaAgenda.tsx` (a composição) e `app/src/routes/tarefa/RotaEditarTarefa.tsx`
  (novo; a fase 13 possui a rota e troca o componente).
- Casca: `Casca.tsx`, `_BarraLateral.tsx`, `_BotaoCriar.tsx` e o README (`aoCriar` com a âncora).
- `entities/alteracao` (novo) e `entities/tarefa` (novo; o contrato só citava o `descreverRepeticao`).
- `shared/lib/clique.ts`, `shared/lib/hora.ts`, `shared/ui/AncoraFixa.tsx` (novos) e
  `shared/lib/data-civil` (`diaEMes`).
- `grade-mensal/ui/_NumeroDaCelula.tsx` (novo): o número do dia saiu do `_CelulaDia.tsx` para a função
  caber nas 80 linhas do lint depois do clique e do fantasma. Sem mudança de comportamento.
- Nada de pacote novo: `package.json` e o lockfile não mudaram.

## O que ficou pendente

- Nada da fase. "Mais opções" é da fase 13; o aviso de desfazer, da 15.
- **Da revisão, ficam como pendência (decisão do subcoordenador):** o "+N mais" numa célula do Mês que
  só tem lugar para uma linha, ocupada pelo fantasma; e a cobertura de `descreverRepeticao` (o E2E só
  passa por "Diariamente, N vezes", "Semanal: cada …, até …" e "Mensal na última …").
- **Criar pelo teclado num horário vazio** não existe (só o mouse e o "Criar", que é botão).
- As pendências de antes não mudaram: falha de carga sem aviso (fases 09/11), virada da meia-noite, o
  "Sair" com a rede fora.

## Números

- E2E completo: 91 em 3,9 min (68 de antes + 23 novos). Antes do ajuste da revisão: 89 em 3,7 min. Os dois specs novos: 23 cenários (21 + os 2 da revisão), ~1,8 min para os 21
  (cada cenário restaura a massa, ~2 a 3 s); com `--repeat-each=2`, 42 de 42 em 3,3 min.
- API: 23 arquivos, 544 testes (sem mudança). Lint: 0 erros, 2 avisos (vendorizados).

## Surpresas

- **`toHaveCount(0)` passa no vazio com um diálogo modal na tela.** O Radix Dialog põe `aria-hidden` em
  tudo fora dele (e mantém durante a animação de saída, que não passa pelo relógio falso). Uma busca por
  papel na grade não acha nada, e "a tarefa sumiu" passa sem ela ter sumido. Achado porque "Esta e as
  seguintes" continuou verde sem o `recarregar`. Daí o `escolher` que espera o diálogo sumir. Vale para
  todo spec que afirma ausência logo depois de fechar um modal (fases 13 e 14).
- **Dois percentuais errados no spec herdado** (arredondamento para cima em vez de para baixo).
- **lucide-react 1.52** não tem `AlignLeft` nem `Trash2`: são `TextAlignStart` e `Trash`.
- O Radix Popover 1.7 já exporta `PopoverTitle`/`PopoverDescription`; não usei (o nome do popover vem de
  `aria-label`).
- O gancho do ambiente recusa comandos de shell acima de 7500 bytes (usei Write).
- **O contrato estava incompleto na seção "Leia".** Além dela, li: o esquema de repetição da API
  (`api/src/modulos/repeticao/ValidadorRepeticao.ts`, para a forma de `repeticao`), o arredondamento em
  `api/src/modulos/produtividade/Produtividade.ts` (para diagnosticar o spec), trechos dos contratos 13 e
  15 (a rota de edição com `?data=` e o que a 15 espera do `alteracaoId`) e de `decisoes.md`
  (`dataOriginal`), e o código que a fase encaixa: rota, roteador, `App`, `ExigeSessao`, casca, as duas
  grades, `entities/ocorrencia`, `RequisicaoService`, `data-civil`, constantes, os shadcn usados, o
  `eslint.config.js`, o `playwright.config.ts`, o setup do banco e os page objects.
