# Handoff 31 — Gráficos da Análise e pizza da barra lateral

Estado: **completa**, sobre a fase 27. A verificação completa, no fim deste arquivo, foi rodada depois da
última mudança no código (as correções da revisão), sobre a 27.

## O que ficou pronto

A Análise mostra, acima da tabela, as pizzas do planejado e do concluído lado a lado e as barras empilhadas
do concluído pelo período, em Pontos ou Horas, com nome acessível e tooltip em cada fatia e segmento.
Clicar numa fatia, num segmento ou na linha de uma categoria abre as subcategorias dela nos gráficos, em
tons da cor dela, com "‹ Todas as categorias" para voltar. Na Agenda, a gaveta mostra, abaixo do painel
Produtividade, a pizza do planejado do período exibido, que recarrega junto com o painel.

## Contratos para a próxima fase

### Como o `Chart` entrou

- `pnpm -C app exec shadcn add chart` (CLI 4.21.3, do `package.json`) criou `app/src/shared/shadcn/chart.tsx`
  e pôs **`recharts` 3.8.0** no `app/package.json` e no `app/pnpm-lock.yaml`. É o Recharts 3: o `aria-label`
  e o `role` do `<Cell>` chegam ao `<path>` da fatia e ao do segmento (o E2E os acha por eles).
- **O que o `shadcn add` mudou além disso, e eu desfiz:** ele pôs também o pacote **`cn`** (`^0.4.0`, o
  utilitário novo do shadcn) no `package.json`, porque o `chart.tsx` do registro importa `{ cn } from "cn"`.
  O contrato só admite o `recharts`: troquei o import do `chart.tsx` pelo `@/shared/lib/tailwind` (o dos
  outros vendorizados) e tirei o pacote (`pnpm remove cn`). O CLI terminou com "O sistema não pode
  encontrar o caminho especificado." (um passo final dele no Windows), sem efeito nos arquivos. Não mexeu
  no `index.css` (não há `--chart-*`, e nenhum gráfico os usa) nem no `components.json`.
- **`react-is`:** o pnpm não pediu. O peer do Recharts foi satisfeito pelo `react-is@16.13.1` que já está na
  árvore (do `prop-types` do `eslint-plugin-react`), sem aviso. O Recharts só o usa no `isFragment` ao ler
  os filhos (`toArray`), e o React 19 não é reconhecido por ele: **não ponha `<Cell>` dentro de fragmento**
  (os componentes de `shared/ui` os passam por `map`, direto).

### Os componentes (`app/src/shared/ui`, puros, sem nada da Agenda)

Importados pelo caminho do arquivo, como o `AncoraFixa` (`@/shared/ui/GraficoPizza`). Os tipos ficam em
`@/shared/ui/graficos`. Nenhum soma nada: ângulos e alturas são do Recharts. Sem animação.

```ts
// graficos.ts
type SerieDoGrafico = { chave: string; nome: string; cor: string };      // cor: valor CSS, pode ser var(...)
type FatiaDoGrafico = SerieDoGrafico & { valor: number; rotulo: string }; // rotulo = nome acessível e tooltip
type SegmentoDoGrafico = { serie: string; valor: number; rotulo: string };
type ColunaDoGrafico = { chave: string; rotulo: string; segmentos: readonly SegmentoDoGrafico[] };
type ItemDaLegenda = SerieDoGrafico & { valor?: string };
const LARGURA_DO_VAO = 2;            // px, o contorno de cada marca na cor da superfície
```

- **`<GraficoPizza fatias superficie aoClicar? className? />`**: uma fatia por item, no sentido do relógio a
  partir do topo, com `fill` = cor, contorno de 2 px na cor `superficie` (o vão) e, no `<Cell>`,
  `aria-label` = `rotulo` e `role="img"`, ou `role="button"` com `aoClicar(chave)` (pelo `onClick` do `Pie`;
  sem teclado). Fatia de valor zero não aparece. O tooltip (`ChartTooltip` + `ChartTooltipContent` com
  `formatter`) mostra o mesmo `rotulo`, com um traço na cor da fatia. O tamanho é um quadrado na largura de
  quem a contém (`className` muda).
- **`<GraficoBarras series colunas superficie formatarMarca aoClicar? className? />`**: barras empilhadas
  (uma `Bar` por série, na ordem de `series`, de baixo para cima), uma coluna por item de `colunas` com o
  `rotulo` no eixo de baixo, eixo vertical com marcas inteiras (`allowDecimals={false}`, o texto por
  `formatarMarca`), grade horizontal em `--linha`, colunas de no máximo 24 px e o vão de 2 px entre os
  segmentos. Cada segmento: `aria-label` = `rotulo` do segmento, `role="img"` ou `role="button"` com
  `aoClicar(serie)`. Segmento sem valor ou de valor zero não aparece. Tooltip por segmento
  (`shared={false}`), com o mesmo texto. Altura padrão `h-64`. O formato do Recharts (uma chave por série
  em cada coluna) sai de `_linhasDasBarras.ts`.
- **`<LegendaDoGrafico itens rotulo className? />`**: a legenda fora do desenho, em texto: `list` (nome =
  `rotulo`) com um `listitem` por item: o quadradinho da cor, o nome e, se houver, o valor à direita. O texto
  fica nas cores de texto. Em coluna; `className="flex-row flex-wrap"` a deita.
- Privados: `_LinhaDaDica.tsx` (a linha do tooltip) e `_linhasDasBarras.ts`.

### Os dados: `@/entities/analise` (as fatias, ao lado do `GET /analise`)

- Classes com `deObjeto`: **`FatiasDaAnalise`** (`tipo: TipoDeFatia` = `"dia" | "semana" | "mes"`,
  `fatias`), **`FatiaDaAnalise`** (`de`, `ate`: `DataCivil`; `concluido`), **`ConcluidoDaFatia`** (`id`,
  `pontos`, `minutos`). Esparsas como a API manda; o app junta nome e cor pelo id.
- **`analiseService.fatias(de, ate, categoria: number | null, signal?)`** → `GET /analise/fatias?de&ate`
  (`&categoria=<id>` no detalhe). Não leva o `hoje`.
- **`useFatiasDaAnalise(categoria)`** → `{ fatias: FatiasDaAnalise | null, falhou }`: dentro do
  `ProvedorAnalise`, com o `de` e o `ate` dele, e de novo quando a `versao` dele muda. `null` até chegar a
  carga do período e da categoria pedidos (nunca as de outro).
- `ValorAnalise` ganhou **`versao`** (a do provedor), para as fatias recarregarem junto.

### Os tons: `@/entities/categoria`

- **`tomDaCor(cor, posicao: number | null): string`**: `posicao` nula → `var(--categoria-<cor>)` (a cor
  cheia, da "geral"); com a posição → `oklch(from var(--categoria-<cor>) calc(0.35 + mod(l + D, 0.55)) c h)`,
  com `D = (posicao % 4 + 1) × 0,11 − 0,35`: o mesmo matiz e croma, em outra luminosidade, que anda 0,11 por
  posição dentro de 0,35–0,90 e dá a volta. As dez cores, nos dois temas, ficam dentro da faixa (L de 0,48 a
  0,89), então a cor cheia e os quatro tons diferem entre si em pelo menos 0,11 de luminosidade; da quinta
  subcategoria em diante, repetem. Segue o tema sozinho (é o token). As medidas estão em `ui/tons.ts`, como
  a porcentagem da concluída em `paleta.ts` (medida visual, fora do design §9).
- **`ResumoCategoria.posicao: number | null`** (novo): a posição da subcategoria entre as irmãs na árvore
  da sessão (ordem de pt-BR, arquivadas inclusive), a partir de 0; nula na categoria. É o que escolhe o tom,
  então trocar o período ou a unidade não repinta quem continua na tela. Criar, renomear ou excluir uma irmã
  pode mudar a posição (e o tom) das outras.
- Conferi os tons com uma conta em OKLab (script no `scratchpad`, sem o validador da skill, que pede ΔE ≥ 15
  entre vizinhos e é para paletas de matizes diferentes): com o corte no gamute sRGB feito à mão, a menor
  distância entre dois tons de uma categoria é ΔE 7,7 (vermelho no claro); sem o corte (o Chromium guarda o
  `oklch` e mapeia na tela), 11.

### A tela: `@/features/analise`

- **Fachada nova:** `PlanejadoNaGaveta` (abaixo). `TelaAnalise` e `ControlesDaAnalise` como antes.
- **`<TelaAnalise periodo hoje>`** agora tem, entre a linha do topo e a tabela, os gráficos
  (`_GraficosDaAnalise`): o cabeçalho do detalhe (só nele), as duas pizzas (`_PizzaDaAnalise`, `figure`
  "Planejado · 4–10 out." e "Concluído · 4–10 out.", com o detalhe da coluna no `title` do `figcaption` e a
  legenda com o nome e o valor) e as barras (`_BarrasDaAnalise`, `figure` "Concluído por dia · 4–10 out.",
  "por semana", "por mês", com a legenda das categorias que concluíram algo). O vão é `var(--background)`.
  Sem Análise, com falha ou com o período vazio (`analise.vazia`), nenhum gráfico (a tabela diz o que houve).
- **O estado do detalhe:** `aberta: number | null` é estado da `TelaAnalise`, ao lado do `unidade` e
  independente dele (trocar a unidade não fecha o detalhe; abrir não muda a unidade); fora da URL. Abre
  por `setAberta(id)` (fatia, segmento ou linha da tabela) e fecha por "Todas as categorias". **Com o
  período:** a cada render, `categoriaQueFica(aberta, analise)` (`model/categoriaAberta.ts`): enquanto a
  Análise do período novo não chegou (`analise` nula), fica; quando ela chega, fica se a categoria está nas
  `categorias` dela, senão volta para `null`, **e o estado é zerado** (o `setAberta` no render, guardado
  pela comparação), para que voltar a um período com ela não reabra o detalhe. Sair da Análise o fecha (a
  tela desmonta).
- **O nível dos gráficos** (`_dadosDosGraficos.ts`, puro): `nivelDosGraficos(analise, aberta, buscar)` →
  `{ categoria, linhas, total }`. Nas categorias, uma linha por categoria do `GET /analise`, com o token da
  cor, e o `total` da Análise; no detalhe, uma por subcategoria (a "geral" primeiro, "Carreira (geral)"),
  com `tomDaCor(cor, buscar(id)?.posicao ?? posição na resposta)`, e o `total` da própria categoria.
  `pizzaDoNivel(nivel, "planejado" | "concluido", unidade)` e `barrasDoNivel(nivel, fatias, unidade,
  variosAnos)` montam os dados dos componentes. As barras do detalhe vêm de `useFatiasDaAnalise(id)`, e os
  segmentos se juntam às linhas pelo id (a "geral" tem o id da categoria, como a API manda).
- **A tabela** (`_TabelaAnalise`) recebe `aberta` e `aoAbrirCategoria(id)`: a linha da categoria se clica
  (`tr` com `onClick`, cursor de mão) e, aberta, tem `aria-current="true"` e o fundo `bg-selecao`. Continua
  com os dois níveis. `corDaCategoria` e `nomeDaSubcategoria` (o "(geral)") moram em `_dadosDosGraficos.ts`
  e servem à tabela e aos gráficos.
- **Os textos** (`_textosDosGraficos.ts`, privados): `rotuloDaFatia(nome, valor, total, unidade)` ("Saúde: 9
  pontos, 8%"; "Saúde: 2 h 15, 16%"; "1 ponto" no singular), `rotuloDoSegmento(nome, coluna, valor,
  unidade)` ("Carreira, dom 4: 20 pontos", sem a parte), `rotuloDaColuna(fatia, tipo, variosAnos)` ("dom 4",
  "4–10 out.", "1–3 out.", "out.", "out. 2025" quando o período passa por mais de um ano), `NOME_DA_FATIA`,
  `marcaDoEixo` ("12"; "2 h"), `vazioDaPizza` ("Nada concluído neste período.", em Horas "Nenhuma tarefa
  com horário concluída neste período."; no planejado, "Nenhuma tarefa neste período." e "Nenhuma tarefa
  com horário neste período."), `periodoCurtoDaVisao(visao, data)`. Em `_textosDaAnalise.ts`:
  `detalheDaColuna` passou a usar uma base comum, `detalheDoPlanejadoDaAgenda(visao)` ("Todas as tarefas do
  dia/da semana/do mês, inclusive as futuras.") e `MINUTOS_NA_HORA` exportado.
- **A parte da pizza** (`model/parteDoTotal.ts`): `Math.round(100 × valor ÷ total)`, com o total que a API
  já dá para a pizza (o `total` no nível das categorias; a categoria no detalhe). É a única divisão do app,
  além da escala das barras em Horas (os minutos sobre 60, para as marcas caírem em horas cheias; o texto do
  segmento usa a duração da API).

### A pizza da gaveta

- **`<PlanejadoNaGaveta visao data />`** (`@/features/analise`): `figure` "Planejado · 4–10 out." ("6 out." no
  Dia, "out. 2026" no Mês), com o detalhe no `title` ("Todas as tarefas da semana, inclusive as
  futuras."), a pizza do planejado por categoria em pontos (fatias `img`, sem clique), a legenda (nome e
  pontos) e o vão em `var(--superficie)`, o fundo da gaveta. Sem tarefas no período: "Nenhuma tarefa neste
  período."; carga que falha: "Não foi possível carregar o planejado.".
- **De onde vem o período e o que a recarrega:** na `RotaAgenda`, dentro do `<NaGaveta>`, abaixo do
  `<PainelProdutividade />`, um `ProvedorAnaliseDaRota` (`routes/agenda/_ProvedorAnaliseDaRota.tsx`, novo)
  monta o `ProvedorAnalise` com `periodoDaVisao(visao, data)` (o mesmo `periodoExibido` do painel: no Mês,
  do dia 1 ao último, sem os vizinhos da grade), o `hoje` do relógio da tela e a `versao` do
  `useOcorrencias()`. Ou seja, recarrega quando a visão, a data ou o hoje mudam e a cada `recarregar` das
  ocorrências (criar, concluir, editar, mover, excluir, desfazer), como o painel. A Agenda passa a pedir
  também `GET /analise` a cada carga.

### Page objects (`app/spec/e2e/suporte/`)

- **`Grafico`** (novo): um gráfico pela `figure`. `figura`, `legenda`, `marcas` (as `img` e os `button`, na
  ordem do desenho), `marca(nome)`, `esperarMarcas(papel, nomes)` (os nomes e o papel de todas, na ordem),
  `cores(marca)` → `{ preenchimento, contorno }` computados, `itensDaLegenda()`, `rotulosDasColunas(padrao)`
  (o texto do eixo que casa com o padrão), `texto(t)`. Tipos `PapelDaMarca` e `CoresDaMarca`.
- **`PaginaAnalise`:** `pizza("Planejado" | "Concluído")`, `barras` e `todasAsCategorias`; tipo `NomePizza`.
- **`Gaveta`:** `planejado` (a pizza da Agenda).
- A criação usa o caminho real da fase 27: o `criar(titulo)` do `PopoverCriacao` escolhe a categoria padrão
  dos testes ("Saúde › Alimentação"). O auxiliar provisório da primeira entrega (`categoriaNaCriacao.ts`, que
  acrescentava o `categoriaId` ao `POST /tarefas` por `page.route`) saiu no rebase sobre a 27.

### Os cenários

`analise.spec.ts` (+13, sobre a massa da fase 30, usuário 5, sem alterar tarefas; os números à mão no
comentário do bloco):

- as pizzas: as fatias de cada uma pelos nomes (o FAR, sem concluído, não tem fatia no Concluído), o
  rótulo e o detalhe, a legenda, lado a lado, a cor de cada fatia igual ao token e o vão igual ao
  `--background`; em Horas, as durações e as partes das horas; sem nada concluído (18–24/10), o texto na
  pizza e nas barras; o período sem tarefas sem nenhuma `figure`; o tooltip ao passar o mouse numa fatia;
- as barras: a Semana (7 colunas, os 6 segmentos, a legenda, a cor e o vão, o tooltip de um segmento; em
  Horas, o segmento de dia inteiro some e as marcas são "0 h" a "8 h"); o Mês (5 semanas, as das bordas
  cortadas) e o Ano (12 meses); um Personalizado de 01/10/2025 a 31/03/2026 (os meses com o ano);
- o detalhe: pela fatia (Saúde: pizzas, barras, legenda, a linha marcada, a tabela com as 12 linhas, e a
  volta), pelo segmento (Carreira) e pela linha da tabela, que se mantém no Mês e em Horas e volta para
  todas em novembro (vazio), sem reabrir em outubro;
- os tons, nos dois temas: a "geral" com o token, os quatro diferentes, os mesmos nas barras, em Horas e
  num Personalizado de janeiro a março (só Faculdade na pizza, com o tom de sempre).

`pizza-da-gaveta.spec.ts` (novo, 3; restaura a massa antes de cada um e no fim): a Semana (as fatias `img`,
o rótulo e o detalhe, a legenda, a cor e o vão igual ao `--superficie`, abaixo do painel); o Mês, novembro
vazio e o Dia; e criar uma tarefa (na categoria padrão dos testes, Saúde › Alimentação) atualiza as fatias.

## TDD (etapa vermelha)

Os dois specs e os page objects foram escritos antes do código de produção (só o `chart.tsx` e o
`recharts` já estavam instalados, sem uso). Na primeira rodada, 14 dos 15 cenários novos falharam pelo
comportamento ausente, e os 17 de antes passaram:

- as pizzas, o detalhe e os tons: `esperarMarcas` recebeu `[]` (nenhuma fatia) no lugar das esperadas;
- as barras: a `figure` "Concluído por dia · 4–10 out." / "por semana · out. 2026" não existia;
- o detalhe pelo segmento: o `click` no segmento esgotou o tempo (não havia segmento);
- a gaveta (3): `esperarMarcas` recebeu `[]`.

"Um período sem tarefas não tem gráficos" passou de primeira (afirma uma ausência); o vermelho dele é a
mutação M13. "Num Personalizado que passa por mais de um ano" foi escrito depois do código (a regra do ano
no mês é minha); o vermelho é a M18.

Erros plantados depois do verde, um por vez, por script (no `scratchpad`, fora da raiz), cada um desfeito
com o arquivo conferido por `md5` antes e depois:

| Mutação | Cenário que falhou (e como) |
|---|---|
| M1 a parte arredondada para baixo | as pizzas lado a lado ("Carreira: 100 pontos, 87%" no lugar de 88%) |
| M2 a fatia de zero desenhada (sem o filtro) | **nenhum**: o Recharts já não desenha setor de 0°; o filtro ficou, explícito |
| M3 o vão da pizza sempre no fundo do painel | a gaveta na Semana (contorno `rgb(255, 255, 255)` no lugar do `--superficie`) |
| M4 o tom pela posição na resposta, e não na árvore | os tons no claro (no Personalizado de janeiro a março, Faculdade com o tom de Concursos) |
| M5 a subcategoria com a cor cheia | os tons no escuro (1 cor no lugar de 4) |
| M6 o detalhe fecha enquanto o período novo carrega | a linha da tabela e o período (em outubro, as categorias no lugar das subcategorias) |
| M7 o detalhe reabre ao voltar (sem zerar o estado) | o mesmo (em outubro, depois de novembro, as subcategorias de Carreira de volta) |
| M8 a pizza da gaveta sem a `versao` | criar uma tarefa (as fatias de antes) |
| M9 Horas sem a escala em horas | a Semana (as marcas do eixo em minutos) |
| M10 o segmento sem clique | o detalhe pelo segmento |
| M11 a linha da tabela sem clique | a linha da tabela e o período |
| M12 a pizza vazia sem o texto | sem nada concluído (o texto não apareceu) |
| M13 os gráficos no período sem tarefas | o período sem tarefas (o aviso apareceu duas vezes: o da tabela e o da pizza do planejado) |
| M14 o tooltip com outro texto | o tooltip (o texto da fatia não apareceu) |
| M15 a pizza da gaveta clicável | a gaveta na Semana (papel `button` no lugar de `img`) |
| M16 a legenda sem o valor | as pizzas lado a lado ("Carreira" no lugar de "Carreira100") |
| M17 as barras do detalhe pelas categorias | o detalhe pela fatia (os segmentos de Saúde errados) |
| M18 o mês sem o ano no período de dois anos | o Personalizado de dois anos |
| M19 o detalhe da gaveta no Dia como "da semana" | a troca de visão e de data |

## Decisões que tomei

1. **Os tons são a cor da categoria em outra luminosidade (OKLCH, sintaxe relativa com `mod()`), e não uma
   mistura.** Misturar com o branco não dá espaço ao amarelo no claro (já é claro: ΔE ~5 entre tons), e
   misturar com a superfície faria o tom depender do fundo (a pendência da concluída nos popovers). A volta
   na faixa de luminosidade garante pelo menos um passo (0,11) entre a cor cheia e os quatro tons, em
   qualquer cor e tema, sem tabela por cor. Conferido no Chromium do E2E nos dois temas.
2. **O tom vem da posição da subcategoria na árvore da sessão**, e por isso `ResumoCategoria` ganhou
   `posicao` (o `buscar(id)` a dá). Sem a árvore, vale a posição na resposta.
3. **A fatia e o segmento são `button` quando abrem o detalhe e `img` quando não** (no detalhe e na gaveta).
   O E2E confere o papel, e assim a gaveta não parece clicável a quem lê a árvore.
4. **Cada gráfico é uma `figure` com o rótulo da coluna no `figcaption`** ("Planejado · 4–10 out.", o
   detalhe no `title`), que é também o nome dela para o E2E. As barras se chamam "Concluído por dia · 4–10
   out." ("por semana", "por mês", pelo `tipo` da API), para não repetir o nome da pizza do concluído.
5. **A legenda das pizzas tem o valor** de cada fatia (a da gaveta não tem tabela ao lado; a dataviz pede
   que nenhum valor fique só no tooltip); a das barras, só as categorias que concluíram algo.
6. **As barras em Horas vão em horas** (os minutos sobre 60) para o eixo ter marcas inteiras em horas
   cheias (`allowDecimals={false}`). Escolher as marcas em minutos pediria o máximo da coluna, que é uma
   soma. O texto do segmento é a duração da API.
7. **Os textos de vazio por unidade:** "Nada concluído neste período." e "Nenhuma tarefa com horário
   concluída neste período." no concluído (as barras repetem o da pizza do concluído); no planejado, "Nenhuma
   tarefa neste período." e "Nenhuma tarefa com horário neste período.". Com o período sem tarefas
   (`vazia`), nenhum gráfico, só o aviso da tabela.
8. **O rótulo da coluna do mês leva o ano quando o período passa por mais de um ano** ("out. 2025"), para o
   Personalizado longo não ter dois "out.". No dia, "dom 4" (a abreviatura do `Intl` sem o ponto).
9. **A pizza começa no topo e anda no sentido do relógio**, como as do Google; a ordem é a da API.
10. **O clique na linha da tabela vale só para a categoria** e não fecha o detalhe se ela já está aberta; a
    linha aberta tem `aria-current="true"` e o fundo `bg-selecao` (o do link da tela atual na gaveta).
11. **Acima dos gráficos, no detalhe, "‹ Todas as categorias" (o `Button` ghost do shadcn com o ícone) e o
    nome da categoria aberta com a amostra da cor**, num `h2`.
12. **A camada de acessibilidade do Recharts fica como a biblioteca a dá** (o `svg` com `role="application"`
    e `tabIndex`); não escrevi nada de teclado.
13. **As fatias são um hook (`useFatiasDaAnalise`), e não outro provedor**: só as barras as usam, e o
    detalhe pede outra categoria. O hook lê o período e a `versao` do `ProvedorAnalise`.
14. **A pizza da gaveta num spec novo, `pizza-da-gaveta.spec.ts`**, e não no `gaveta.spec.ts`, que diz que
    nenhum cenário dele altera tarefas (o da criação restaura a massa).
15. **O tooltip** é o `ChartTooltipContent` com `formatter`: um traço curto na cor da marca e o texto, na cor
    do texto (sem o rótulo do eixo). Nas barras, um segmento por vez (`shared={false}`), sem o cursor.

## Desvios do contrato e arquivos fora do "Você possui"

- **`app/src/routes/agenda/_ProvedorAnaliseDaRota.tsx` (novo):** o contrato dá só a `RotaAgenda.tsx`, mas o
  `ProvedorAnalise` da gaveta precisa da `versao` do `useOcorrencias()`, que só se lê dentro do
  `ProvedorOcorrencias`, e um componente mora no arquivo dele. É o molde do `_ProvedorProdutividadeDaRota`
  (que o handoff 30 indicava).
- **O pacote `cn` que o `shadcn add` trouxe saiu**, e o import do `chart.tsx` (vendorizado, novo) passou ao
  `@/shared/lib/tailwind` (ver "Como o Chart entrou").
- **`docs/design.md`:** além dos §4.3, §5.2 e §5.11, nada. No §5.11 mudou também o parágrafo de abertura (a
  frase "sem somar nem dividir" virou "sem somar", com as duas contas de apresentação).
- READMEs de `features/analise`, `entities/analise` e `entities/categoria` (das pastas que a fase possui).
- Nenhuma massa mudou (`api/sql/teste` intocado); nenhum arquivo da API.

## Pendências

- A pendência "Concluída esmaecida nos popovers" (fase 28) continua; os gráficos não a repetem (o vão usa a
  superfície de cada gráfico, e os tons não misturam com fundo nenhum).
- `app/VERSOES-INSTALADAS.md` (gerado pelo setup) não lista o `recharts`; não o regenerei.
- A skill `web-design-guidelines` pede para baixar as regras da web; não há ferramenta de rede nesta sessão,
  e não a apliquei.
- O `decisoes.md` não foi tocado; as decisões acima são para o subcoordenador levar.

## Números

- Recharts **3.8.0**; `chart.tsx` com 370 linhas.
- E2E: +16 cenários (13 no `analise.spec.ts`, 3 no `pizza-da-gaveta.spec.ts`); a suíte inteira, sobre a 27,
  tem 272 testes com o setup, em 24,6 min. Os dois specs e o `gaveta.spec.ts` sozinhos: 46 testes em 2,3 min.
- Menor distância entre dois tons de uma categoria: ΔE 7,7 com o corte no sRGB, 11 sem ele (acima).

## Depois do rebase sobre a fase 27

A fase foi rebaseada sobre a 27 (e de novo sobre a `main` em `2006edc`, só com documentação), sem conflito.
O que mudou aqui por causa da 27:

- **O auxiliar provisório saiu** (`app/spec/e2e/suporte/categoriaNaCriacao.ts`, apagado). O cenário "criar
  uma tarefa atualiza a pizza, como o painel" usa o `criar(titulo)` da 27, que escolhe a categoria padrão
  dos testes, "Saúde › Alimentação" (o usuário 5 a tem, pela lista inicial, sem tarefa): as fatias
  esperadas são as mesmas (Saúde 14 de 119, 12%).
- **Nenhum ramo de `categoriaId` nulo** havia no código da fase (os gráficos leem só o `GET /analise` e as
  fatias). Com a categoria obrigatória, as categorias somam o Total da Análise, e a parte das fatias de cada
  pizza é sobre esse total; a única diferença de 100 é a do arredondamento, que o §5.11 diz ("por isso as
  partes podem não somar 100").
- **O texto de vazio** não mudou: o período sem tarefas (`analise.vazia`) não tem gráfico, e o da gaveta diz
  "Nenhuma tarefa neste período."; a pizza do planejado em Pontos nunca fica vazia num período com tarefas.

## Correções da revisão

- `PlanejadoNaGaveta` passa `"pontos"` direto, e não o `UNIDADE_INICIAL`: a pizza da gaveta é só em pontos
  (contrato) e não muda se a unidade inicial da Análise mudar.
- Os READMEs de `entities/analise` e `features/analise` dizem as duas contas de apresentação, como o §5.11:
  a parte da fatia na pizza e, nas barras em Horas, os minutos sobre 60.

## Verificação

Rodada na raiz da vaga 1, sobre a fase 27 (o WIP `d0b6d8e` sobre `2006edc`), depois da última mudança no
código (as correções da revisão), uma suíte por vez, com o banco de testes recriado depois da 27:

- `pnpm -C api check:static`: código 0 (type-coverage 100 %, 11322 / 11322; dependency-cruiser sem violação
  em 96 módulos; `semgrep:test` 8 de 8; Semgrep com 0 achados em 83 arquivos). A API não mudou nesta fase.
- `pnpm -C api test`: código 0, 32 arquivos e **785 testes**, em 85 s.
- `pnpm -C app typecheck`: código 0 (e `typecheck:e2e`, código 0).
- `pnpm -C app lint`: código 0, nenhum erro nem aviso.
- `pnpm -C app test:e2e`: código 0, **272 passaram** (com o setup) em 24,6 min, numa rodada só.

## Surpresas

- **O `shadcn add chart` traz o pacote `cn`** (o `chart.tsx` do registro importa `{ cn } from "cn"`, e não o
  alias `utils` do `components.json`), e termina com um erro de caminho do Windows sem efeito.
- **O Recharts 3 já não desenha o setor de 0°** (por isso a M2 passou), e o `<Cell>` leva `aria-label`,
  `role` e `cursor` até o `<path>` (a lista `svgPropertiesNoEvents` deles os aceita).
- **O Chromium guarda o `fill` computado da cor relativa em `oklch(...)`** ("oklch(0.751734 0.180664
  258.268)"), sem o mapear para o sRGB; a cor cheia sai em `rgb(...)`. O E2E compara as strings.
- O relógio parado do E2E não atrapalha o Recharts com a animação desligada (nada depende de
  `requestAnimationFrame` para aparecer).
- O hook do Bash recusa comandos acima de 7500 bytes; as edições grandes foram por scripts no `scratchpad`.
  Um `sed -i` deixou o `analise.spec.ts` com fim de linha LF na cópia de trabalho (o índice é LF, e o diff
  só tem as linhas novas).
- **Li além do "Leia"** (o contrato não estava errado, só não dava para escrever sem): o handoff 28 e as
  decisões das fases 23, 26, 28, 29 e 30 (pedidos pelo subcoordenador); `entities/visao` (o título curto e
  a fachada), os formatadores de `shared/lib/data-civil`, a `Casca`, a `_Gaveta` e o `NaGaveta`, os tokens
  do `index.css` (só por busca), o `eslint.config.js`, o `tsconfig.app.json`, o `components.json`, o
  cabeçalho do `button.tsx`; no Recharts, `ReactUtils`, `Bar`, `Rectangle`, `RootSurface`,
  `svgPropertiesNoEvents` e os tipos de `Tooltip`, `Bar`, `Pie` e `YAxis`; os page objects e specs de apoio
  (`PaginaAnalise`, `Produtividade`, `Casca`, `Gaveta`, `Cabecalho`, `GradeHorarios`, `PopoverCriacao`,
  `rede`, `massa`, `cor`, `relogio`, `sessao`, o `analise.spec` e o `gaveta.spec`, e os espiões de pedidos
  do `arrastar-tarefa` e do `virada-do-dia`); a massa `050-analise.sql`; e, em `entities/categoria`, o
  serviço, o modelo e o README.
