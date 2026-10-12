# Handoff 11: Produtividade na tela

Estado: **completa**. Na vaga 2: `pnpm -C app typecheck`, `typecheck:e2e`, `lint` (0 erros; os 2 avisos de antes,
nos vendorizados do shadcn) e `test:e2e` (**68** com o setup; 22 deles são do spec novo) passam. A API não foi tocada, e por isso **não rodei** `api check:static` nem
`api test` (nenhum arquivo da API mudou; o teste de custo não entrou em jogo).

## O que ficou pronto

O % do período aparece no cabeçalho ("78%", "—" sem nada que conte, "18 de 23 pontos" no `title`), o painel
"Produtividade" na barra lateral (recolhível, com percentual, barra, "18 de 23 pontos" e a calculadora de
período) e o % de cada dia até hoje nas colunas do Dia e da Semana e nas células do Mês (inclusive as dos
meses vizinhos, esmaecidas). Tudo vem da API; o app não faz conta de produtividade (nem o percentual).

## Contratos para a próxima fase

### O ponto único de recarregar e quem o chama

- `useOcorrencias().recarregar()` (fase 09) **continua sendo o único ponto**, com a mesma assinatura: estável,
  lê o período visível na hora da chamada, nunca rejeita. Agora ele **também muda `versao`** (novo campo de
  `ValorOcorrencias`: `versao: number`), e a produtividade refaz as duas chamadas quando `versao` muda. A
  navegação **não** passa pelo `recarregar` público (usa a função interna `carregar`): a produtividade já
  recarrega sozinha quando o período muda, então navegar não duplica requisições.
- Quem chama hoje: **ninguém** (nenhuma tela altera tarefa). As fases 12 a 15 chamam só `recarregar()` e o % se
  atualiza junto. Conferi a ligação por um spec descartável (removido): uma chamada de `recarregar()` gerou
  exatamente 3 requisições (`/ocorrencias`, `/produtividade` e `/produtividade/dias`, com o período da tela).
  **Não há E2E permanente dessa ligação**, porque não existe caminho de tela para chamar o `recarregar`; as fases
  que passarem a chamá-lo devem ter o cenário "alterar e ver o % mudar".

### Como cada visão monta `de`, `ate` e `hoje`

`hoje` = `hoje()` do navegador (o `dataDeHoje` da rota), em toda chamada. A rota (`RotaAgenda`) passa ao
`ProvedorProdutividadeDaRota` dois períodos:

| Visão | `/produtividade` (cabeçalho e painel): `periodoDaVisao` | `/produtividade/dias`: o mesmo período que o `ProvedorOcorrencias` carrega |
|---|---|---|
| Dia | o dia | o dia |
| Semana | domingo a sábado | domingo a sábado |
| Mês | dia 1 ao último dia (ex.: 01 a 31/10) | `periodoDaGrade(data)` (ex.: 27/09 a 31/10; agosto: 26/07 a 05/09) |

Sem importar `grade-mensal` na feature de produtividade: a rota, que já tinha o `periodo` do provedor de
ocorrências, passa esse mesmo objeto como `periodoDosDias`. `periodoDaGrade` **não desceu** para `entities/visao`.

### Camadas (onde está cada coisa)

- `@/entities/produtividade` (novo): `Produtividade` e `ProdutividadeDoDia` (classes, `deObjeto`;
  `percentual: number | null`), `produtividadeService.doPeriodo(de, ate, hoje, signal?)` e `.dosDias(...)`,
  `textoDoPercentual(p)` ("78%" ou "—") e `textoDosPontos(p)` ("18 de 23 pontos"),
  `ProvedorProdutividade({ de, ate, diasDe, diasAte, hoje, versao })`, `useProdutividade()`
  (`{ periodo, carregando, falhou, dias: Map<DataCivil, ProdutividadeDoDia>, hoje, versao }`) e
  `<PercentualDoDia dia doMes? className? />`. Fica em `entities` porque a casca e a grade mensal desenham o
  % do dia e uma feature não importa outra.
- `@/features/produtividade` (novo): `IndicadorProdutividade` e `PainelProdutividade` (e, internos, a
  calculadora, o campo de data e o seletor).
- `routes/agenda/_ProvedorProdutividadeDaRota.tsx`: lê `versao` do `useOcorrencias` e a passa ao provedor
  (entidade não importa entidade, então a ponte é na rota). A árvore é
  `ProvedorOcorrencias > ProvedorProdutividadeDaRota > Casca`.
- Encaixes: `_CabecalhoColunas.tsx` (casca) e `_CelulaDia.tsx` (grade mensal) desenham `<PercentualDoDia>`.

### Nomes acessíveis (alvos de teste; o page object `Produtividade` os usa)

| Elemento | Papel e nome |
|---|---|
| Indicador do cabeçalho | `status` "Produtividade do período"; texto "78%"/"—"/vazio (carregando); `title` com os pontos |
| Painel | `region` "Produtividade" (título é um `button` "Produtividade", `aria-expanded`) |
| Período exibido | `group` "Período exibido": `status` "Produtividade do período", `progressbar` (`aria-valuenow`), texto "18 de 23 pontos" (só quando conta) |
| Calculadora | `group` "Período personalizado": campos "De" e "Até" (texto dd/mm/aaaa), botões "Escolher a data: De"/"Escolher a data: Até" (abrem um `dialog` com o mesmo nome), `alert` (erro), `status` "Resultado do período personalizado" |
| % do dia | `img` "Produtividade do dia: 80%" (texto "80%", `title` "8 de 10 pontos"), dentro do `columnheader` ou da célula |

### Page object e massa (`spec/e2e/suporte/Produtividade.ts`)

`indicador`, `painel`, `alternarPainel`, `percentualDoPainel`, `barra`, `pontosDoPainel`, `calculadora`, `de`,
`ate`, `resultado`, `pontosDoResultado`, `erro`, `doDia(onde)`, `seletor()`, `abrirSeletor("De"|"Até")` e
`opacidade(locator)`. Não mudei a massa. Valores na massa (hoje = 06/10/2026), conferidos contra a API: semana
04 a 10/10 → 18 de 23 (78%); dias 04 = 100%, 05 = 0%, 06 = 80% (e 07 = 100% com hoje = 07/10); outubro → 34 de 51
(66%); 30/09 = 0%, 01/10 = 100%; 01/09 a 06/10 → **20 de 42 (47%)**; 11 a 17/10 → nada que conte; 18 a 24/10 →
9 de 9 (concluídas adiantadas), sem dia mostrando %.

## TDD (etapa vermelha por comportamento)

Os 17 cenários da primeira versão (escritos antes do código; 16 falharam, 1 passou: o que só confere a ausência de %) falharam por elemento ausente: `waiting for getByRole('banner')
.getByRole('status', { name: 'Produtividade do período' })`, o botão "Produtividade" do painel, o `img`
"Produtividade do dia…" na coluna e na célula, e o campo "De" da calculadora. Todos passaram no primeiro verde
(depois, +1 cenário "carga que não chega", describes divididos por causa do lint, e os 5 da revisão). Mutações (cada uma desfeita):

- **% da célula do Mês no fluxo** (sem `absolute`): reprovou "o percentual da célula não muda a altura da lista".
- **Vizinhos sem esmaecer** (`doMes={true}`): reprovou o cenário do Mês (opacidade < 1).
- **Número velho** (período atual = o último carregado, sem a chave): reprovou "enquanto a produtividade do período
  novo não chega, nada do período anterior aparece" (esse cenário foi acrescentado depois de ver que o da falha
  sozinho passava mesmo com a mutação: a falha logo vira "—").
- **`/dias` só com o mês** (`periodoDosDias = periodoDaVisao`): reprovou o cenário do Mês (30/09 sem %).
- **Ligação com `recarregar`**: spec descartável (acima).
- **Revisão** (correções feitas com o código antes do teste; o vermelho veio por mutação, cada uma desfeita):
  sem o limite `ehDataExibivel` reprovam os 2 cenários de data extrema; sem o singular, os 2 de singular; barra
  com `aria-valuenow=0`, o da semana futura; só dois dígitos, o da calculadora ("1/9/2026"); indicador depois do
  espaçador (como estava), o cenário "ao lado do título".

## Decisões que o contrato não fechava

- **Datas da calculadora: campo de texto dd/mm/aaaa + botão de calendário** (popover com o mês, copiando o estilo do
  minicalendário: setas, 6 semanas, hoje em `bg-hoje`, selecionada em `bg-selecao`). O contrato pedia "seletor de
  data"; o texto permite testar o limite de `PERIODO_MAXIMO_DIAS` sem clicar por 10 anos de meses. Com os campos
  vazios, nada aparece (sem erro nem chamada). Erro de formato só com 10 caracteres (antes é "incompleta").
  Validação local: formato, `de <= ate` e `diasEntre > PERIODO_MAXIMO_DIAS` (3660 passa, 3661 reprova), sem chamar a
  API; a API também valida (422).
- **Falha da produtividade**: o indicador e o painel mostram "—" (dica "Não foi possível carregar a
  produtividade"), as colunas e células não mostram % nenhum. Nunca um número de outro período. Enquanto carrega,
  o texto fica **vazio** (não "—", que diria "nada conta"). Isso não resolve o aviso geral de falha de carga (pendência
  aberta da fase 09), só impede o número errado.
- **Datas aceitas na calculadora (revisão):** dia e mês com um ou dois dígitos ("1/9/2026" = 01/09/2026); ano
  com 4. Texto que ainda pode virar uma data (prefixo, como "1/9/20") é "incompleto", sem erro; o que não pode
  (letras, "1/9/20266") é erro de formato. A data que existe mas está fora de `ehDataExibivel` (0001-02-01 a
  9999-11-30) é inválida, com erro em texto ("Use datas entre 01/02/0001 e 30/11/9999.") e não chama a API; o
  seletor só recebe datas válidas, então abre no mês de hoje nesse caso (antes `RangeError` derrubava a tela).
- **Plural:** "0 de 1 ponto", "1 de 1 ponto", "N de M pontos" com M diferente de 1.
- **Barra sem número:** sem percentual (carregando, falha, "—") a barra não tem `aria-valuenow`.
- **Seta do painel:** para cima aberto, para baixo recolhido (como o Google). A fase 08 não tem outra seção
  recolhível na barra lateral (só o minicalendário), então não havia convenção local a seguir.
- **Indicador:** logo depois do título do período, antes do espaçador `flex-1` (design §4.3).
- **`textos.ts`** (`textoDoPercentual`, `textoDosPontos`) mora em `entities/produtividade/model/` (`lib` não importa `model`).
- **A calculadora também refaz a chamada quando `versao` muda** (as alterações), e usa o `hoje` do provedor.
- **`recarregar` ganhou `versao` em vez de um segundo ponto**: ver acima.
- **% do dia em `absolute`** nos dois lugares: no Dia/Semana no canto superior direito do `columnheader` (que ganhou
  `relative`), e no Mês no canto da faixa do número (`top-1 right-1 h-6`), fora do fluxo. O N do "+N mais" não
  mudou (o `grade-mensal.spec.ts` passa sem alteração).
- **Percentual do dia**: o `title` ("8 de 10 pontos") também vai no % de cada dia.
- **`ProdutividadeDoDia extends Produtividade`** (classe de entidade com `static override deObjeto`).
- **Indicador como `role="status"`** (região viva): leitores de tela anunciam a mudança do número.

## Desvios do contrato

- Nenhum de comportamento. De forma: o "seletor de data" é campo de texto **mais** seletor (acima), não só seletor.

## Arquivos fora do "Você possui"

- `app/src/entities/ocorrencia/ui/ProvedorOcorrencias.tsx` e `ValorOcorrencias.ts` (fase 09): `versao` e a divisão
  `carregar`/`recarregar`. Assinatura e comportamento do `recarregar` não mudaram.
- `app/src/routes/agenda/RotaAgenda.tsx`: a composição (o contrato fala em "encaixes").
- READMEs novos das duas pastas. `docs/plano/v1/ESTADO.md` não foi tocado. Tudo o que é da fase está no índice do git (`git add`), sem commit.
- Revisão: `_Cabecalho.tsx` (casca), `features/casca/README.md` e `features/grade-mensal/README.md` (agora exigem o `ProvedorProdutividade`).

## Pendente

- Aviso na tela para a falha de carga (fases 09 e 11): continua sem aviso.
- E2E permanente de "alterar e ver o % mudar" nas fases 12 a 15, que passam a chamar `recarregar` (ver acima).
- Virada da meia-noite: `hoje` vem da rota e só muda no próximo render, como o resto (fase 09).
- `api/docs/openapi.html` não foi tocado.

## Números

- E2E completo: 68 (rodada final, ver o relatório). O spec novo: 22 cenários (17 da primeira versão + 5 da revisão: indicador ao lado do título, 2 datas extremas, 2 singulares) em ~45 s.
- Lint: 0 erros, 2 avisos (vendorizados), os mesmos de antes.

## Surpresas

- **`pnpm test:e2e -- spec/e2e/x.spec.ts` não filtra** (rodou a suíte inteira). Para um spec só:
  `pnpm exec playwright test --project=chromium produtividade.spec.ts`.
- **O hook de comandos recusa Bash acima de 7500 bytes**, inclusive heredocs com vários arquivos: usei Write.
- A semana 18 a 24/10 tem 100% (9 de 9, concluídas adiantadas) mas **nenhum dia mostra %** (dia futuro nunca
  aparece, nem concluído). Virou cenário.
- O contrato dizia que a "semana futura" mostra "—": vale para 11 a 17/10 (só pendentes futuras); a 18 a 24/10 não.
- Não precisei do `shadcn add` (usei `button`, `input`, `label` e `popover` já vendorizados).
- O handoff 09 diz "recarregar nunca rejeita": mantido, e a carga da produtividade também não vira promessa
  rejeitada (os dois ramos do `.then` tratam, e a resposta abortada é ignorada).
- **"Leia" completa para o necessário**, mas li além dela: `RotaAgenda`, `Casca` e seus filhos
  (`_CabecalhoColunas`, `_BarraLateral`, `_Cabecalho`, `_MiniCalendario` e partes), `GradeMensal`, `_CelulaDia`,
  `ProvedorOcorrencias`, `RequisicaoService`, `entities/visao`, `data-civil`, `constantes.ts`, os shadcn
  `popover`/`input`/`label`, os page objects e o `playwright.config.ts`.
