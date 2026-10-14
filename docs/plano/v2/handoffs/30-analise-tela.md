# Handoff 30 — Análise: período, alternador e tabela

Estado: **completa**. Verificação no fim deste arquivo, rodada depois da última mudança no código.

## O que ficou pronto

A tela Análise escolhe o período (Semana, Mês, Ano ou Personalizado) no cabeçalho, com Hoje, ‹ ›, o título,
o indicador de produtividade e a URL de cada um, e mostra a tabela das categorias e subcategorias com o
planejado, o concluído e o cumprimento, em Pontos ou em Horas, cada coluna dizendo o que calcula e de que
período. A calculadora saiu do painel da Agenda e virou o Personalizado da Análise (os mesmos campos, o
mesmo seletor de data e os mesmos erros, num lugar só).

## Contratos para a próxima fase (31)

### A rota (`routes/analise/RotaAnalise.tsx`)

```tsx
<ProvedorProdutividade de={inicio} ate={fim} diasDe={inicio} diasAte={fim} hoje={hoje} versao={0}>
  <ProvedorAnalise de={inicio} ate={fim} hoje={hoje}>
    <NoCabecalho>
      <ControlesDaAnalise periodo={periodo} hoje={hoje} produtividade={<IndicadorProdutividade />} />
    </NoCabecalho>
    <TelaAnalise periodo={periodo} hoje={hoje} />
  </ProvedorAnalise>
</ProvedorProdutividade>
```

- `periodo = periodoDosSegmentos(resto) ?? semanaDaAnalise(hoje)`, e `Navigate replace` para a forma
  canônica (como na fase 23). `{ inicio, fim } = intervaloDaAnalise(periodo)` são o `de` e o `ate` das duas
  consultas; `hoje = useHoje()` (a virada do dia consulta as duas de novo, sem mexer na URL).
- `versao` é 0: a Análise não altera tarefas (não há popover nem desfazer nela).

| Período | URL | `de` – `ate` | Título (o `h1`) | Rótulo curto das colunas |
|---|---|---|---|---|
| Semana | `/analise/semana/2026/10/6` | 2026-10-04 – 2026-10-10 | "4 – 10 de out. de 2026" | "4–10 out." |
| Semana entre meses | `/analise/semana/2026/9/29` | 2026-09-27 – 2026-10-03 | "27 de set. – 3 de out. de 2026" | "27 set.–3 out." |
| Semana entre anos | `/analise/semana/2026/1/1` | 2025-12-28 – 2026-01-03 | "28 de dez. de 2025 – 3 de jan. de 2026" | "28 dez. 2025–3 jan. 2026" |
| Mês | `/analise/mes/2026/10/6` | 2026-10-01 – 2026-10-31 | "outubro de 2026" | "out. 2026" |
| Ano | `/analise/ano/2026/10/6` | 2026-01-01 – 2026-12-31 | "2026" | "2026" |
| Personalizado | `/analise/personalizado/2026-10-01/2026-10-06` | 2026-10-01 – 2026-10-06 | "1 – 6 de out. de 2026" (um dia só: "6 de out. de 2026") | "1–6 out." |

- **Hoje**: o mesmo tipo, com a data de hoje. **‹ ›**: uma semana, um mês (o dia se mantém, ou vira o
  último) ou um ano. No Personalizado, não há Hoje nem ‹ ›.
- **O seletor** (`button` "Período: Semana", itens `menuitemradio` Semana, Mês, Ano, Personalizado): Semana,
  Mês e Ano guardam a data de referência; do Personalizado, a data é o `de` dele. O Personalizado começa com o
  `de` e o `ate` do período que estava na tela (da Semana de 04 a 10/10, `/analise/personalizado/2026-10-04/
  2026-10-10`).
- Toda troca empilha no histórico (`navigate`, sem `replace`); ir para onde já se está não empilha nada.

### O período em `@/entities/visao` (era `routes/analise/periodoDaAnalise.ts`)

Desceu para a entidade porque a feature monta a URL (handoff 23 previa `entities/analise`; ver Decisões):

- `PeriodoAnalise`, `TipoComReferencia` (`semana | mes | ano`), `TipoDePeriodo` (os quatro),
  `TIPOS_DE_PERIODO`, `ehTipoDePeriodo`;
- `caminhoDaAnalise`, `periodoDosSegmentos`, `semanaDaAnalise`, `analiseDaAgenda` (como antes);
- `intervaloDaAnalise(periodo): Periodo` (os dias, para `de` e `ate`), `deslocarAnalise(tipo, data, passos)`,
  `trocarTipoDaAnalise(periodo, tipo)`;
- `tituloDaAnalise(periodo)` e `periodoCurtoDaAnalise(periodo)` (em `ui/tituloDaAnalise.ts`);
- `periodoDoAno(data)` em `model/periodo.ts` (interno; a Análise o usa pelo `intervaloDaAnalise`).

`routes/casca/_destinosDaGaveta.ts` importa de `@/entities/visao` (só o caminho do import mudou).

### Os dados: `@/entities/analise` (nova)

- Classes com `deObjeto`, uma por arquivo: `Analise` (`categorias`, `total`, `vazia` = nenhuma ocorrência:
  `total.pontos.planejado === 0`), `CategoriaDaAnalise` (`id`, `nome`, `cor: string`, `arquivada`, `pontos`,
  `minutos`, `diaInteiro`, `subcategorias`), `SubcategoriaDaAnalise` (`id`, `nome`, `geral`, `arquivada`,
  `pontos`, `minutos`, `diaInteiro`), `TotalDaAnalise` (`pontos`, `minutos`, `diaInteiro`) e
  `NumerosDaAnalise` (`planejado`, `concluido`, `contam`, `cumprimento: number | null`).
- `cor` vem como texto: quem pinta confere com `ehCorDaPaleta` (`@/entities/categoria`) e usa
  `tokensDaCor`. Uma entidade não importa outra.
- `analiseService.doPeriodo(de, ate, hoje, signal?)`. **Para a fase 31:** as fatias
  (`GET /analise/fatias?de&ate[&categoria]`) entram como outro método do mesmo serviço, com classes novas.
- `ProvedorAnalise({ de, ate, hoje, versao?, children })` + `useAnalise()` → `{ analise, carregando, falhou,
  de, ate, hoje }`. Carrega quando `de`, `ate`, `hoje` ou `versao` mudam; uma carga nova cancela a anterior;
  depois de trocar de período, nada do anterior aparece (`analise` nulo até chegar). Os `de`, `ate` e `hoje`
  do valor são os das fatias.
- **Para a pizza do planejado na gaveta da Agenda (fase 31):** monte o `ProvedorAnalise` na `RotaAgenda` com
  o período da visão e a `versao` do `useOcorrencias` (como o `_ProvedorProdutividadeDaRota`), e ponha a
  pizza (exportada por `@/features/analise`) no `NaGaveta`, abaixo do `PainelProdutividade`.

### A tela: `@/features/analise` (nova)

- `<ControlesDaAnalise periodo hoje produtividade?>`: no `NoCabecalho`. Hoje, ‹ › ("Semana anterior",
  "Próxima semana", "Mês anterior", "Próximo mês", "Ano anterior", "Próximo ano"), o `h1` com o título, o
  indicador e o seletor de período.
- `<TelaAnalise periodo hoje>`: o painel principal (`min-h-0 flex-1 overflow-auto`). No topo, à esquerda, o
  Personalizado (só nele); à direita, o alternador. Embaixo, a tabela.
- **O alternador** é estado da `TelaAnalise` (`useState<Unidade>(UNIDADE_INICIAL)`, `"pontos" | "horas"`):
  começa em Pontos, fica fora da URL, dura entre os períodos (a rota não remonta a tela ao navegar) e volta a
  Pontos quando a Análise sai da tela. `numerosNa(unidade, linha)` escolhe `pontos` ou `minutos` de qualquer
  linha (categoria, subcategoria, total, e as fatias da fase 31, se tiverem os dois campos).
- **Onde a fase 31 liga os gráficos:** na `TelaAnalise`, entre a linha do topo e a `<TabelaAnalise>`, com a
  mesma `unidade`. A categoria aberta no detalhe é estado novo da mesma `TelaAnalise` (fora da URL, como o
  alternador); a tabela recebe um `aoAbrirCategoria(id)` para o clique numa linha de categoria (hoje ela não
  tem clique). A tabela continua mostrando os dois níveis no detalhe.
- **Textos** (privados, em `ui/_textosDaAnalise.ts`; a fase 31 está na mesma feature e pode usá-los):
  `textoDaDuracao(minutos)` ("12 h 30", "12 h", "45 min", "0 min"), `textoDoValor(valor, unidade)`,
  `textoDoCumprimento(numeros)` ("62%" ou "—"), `detalheDoCumprimento(numeros, unidade)` ("50 de 80
  pontos", "11 h 30 de 18 h", "Nenhuma tarefa conta neste período"), `detalheDaColuna(coluna, tipo, unidade,
  diaInteiro)`, `NOME_DO_PERIODO`, `ROTULO_ANTERIOR`, `ROTULO_PROXIMO`.
- **O Personalizado** (`ui/_PeriodoPersonalizado.tsx`): `group` "Período personalizado", campos "De" e "Até"
  (dd/mm/aaaa, `_CampoData`), o seletor de data de cada um (`button` e `dialog` "Escolher a data: De"), o erro
  em `alert`. Guarda o que foi escrito; uma mudança que forma um período válido **e diferente** do da URL
  navega para ele; erro ou incompleto não consulta nada, e a tela fica no último período válido. Quando a URL
  muda por outro caminho (voltar), os campos passam a mostrar o período dela. A regra pura está em
  `model/periodoPersonalizado.ts` (`validarPeriodo`, `periodoEscolhido`, `camposDizem`, `camposDoPeriodo`).

### Nomes acessíveis da tabela

`table` "Análise por categoria"; `columnheader` "Categoria", "Planejado · 4–10 out.", "Concluído · 4–10
out.", "Cumprimento · 4–10 out." (o detalhe no `title`); uma `row` por linha, com o `rowheader` no nome
("Carreira", "Carreira (geral)", "Concursos", "Total") e três `cell` (o `title` do cumprimento é o
detalhe). Cada categoria é um `tbody`; o Total, o `tfoot`. A categoria tem a `AmostraCor`
(`data-testid="amostra-cor"`); a subcategoria, recuada, não. Sem tarefa: o texto "Nenhuma tarefa neste
período." (sem tabela); falha: "Não foi possível carregar a Análise.".

### Page objects (`app/spec/e2e/suporte/`)

- **`PaginaAnalise`** (novo): `seletorPeriodo`, `escolherPeriodo(nome)`, `alternador`, `unidade(nome)`,
  `mostrar(nome)`, `tabela`, `coluna(nome)`, `linha(nome)`, `cabecalhoDaLinha(nome)`, `celula(linha,
  coluna)`, `esperarValores(linha, [planejado, concluido, cumprimento])`, `nomesDasLinhas()`,
  `xDoNome(nome)` (o recuo), `corDaLinha(nome)`, `vazio`, `falha`, `personalizado`, `de`, `ate`, `erro`,
  `seletor()`, `hojeNoSeletor()`, `abrirSeletor(campo)`. Tipos `NomePeriodo`, `NomeUnidade`, `NomeColuna`.
  **Para a fase 31:** as pizzas e as barras entram nele.
- `Cabecalho.anterior` e `proximo` aceitam também "Ano anterior" e "Próximo ano".
- `Produtividade`: saíram `calculadora`, `de`, `ate`, `resultado`, `pontosDoResultado`, `erro`,
  `seletor()`, `hojeNoSeletor()` e `abrirSeletor()` (foram para a `PaginaAnalise`). O `indicador` vale na
  Agenda e na Análise.
- `entrar(page, caminho?, usuario?)` (`sessao.ts`): o terceiro argumento opcional entra com outro usuário
  da massa (`Credenciais = { email, senha }`).

### A massa nova (`api/sql/teste/050-analise.sql`)

Um usuário só da Análise, por decisão do subcoordenador: **usuário 5**, `usuario.analise@example.com`,
senha `senha-correta`, com a lista inicial (`criar_categorias_iniciais(5)`, ids 50 a 61). Trabalho
(subcategoria de Carreira) e FAR inteira (com Aparência e Habilidades sociais) estão arquivadas. Tarefas
60 a 75, todas com categoria, nenhuma repetida. Com hoje = terça, 06/10/2026:

| Linha | Semana 04–10/10, pontos | Horas |
|---|---|---|
| Carreira | 100, 50, 62% (50 de 80) | 22 h 30, 11 h 30, 63% (11 h 30 de 18 h) |
| Carreira (geral) | 20, 10, 50% (uma de dia inteiro) | 1 h, 1 h, 100% |
| Concursos | 30, 20, 100% | 6 h, 4 h, 100% |
| Faculdade | 30, 10, 50% | 7 h 30, 2 h 30, 50% |
| Trabalho (arquivada) | 20, 10, 50% | 8 h, 4 h, 50% |
| FAR (arquivada) / Aparência | 5, 0, — | 1 h, 0 min, — |
| Saúde | 9, 9, 100% | 2 h 15, 2 h 15, 100% |
| Saúde (geral) | 2, 2, 100% (Exames: dia inteiro, adiantada) | 0 min, 0 min, — |
| Atividade física / Sono | 3, 3, 100% / 4, 4, 100% | 45 min / 1 h 30 |
| **Total** | **114, 59, 66% (59 de 89, o painel)** | 25 h 45, 13 h 45, 67%; 2 de dia inteiro fora |

Fora da semana: outubro tem 122 planejados (a Prova de 20/10, futura, em Concursos); 2026 tem 128, 65 de 95
(68%), com a Matrícula de 10/03 (Faculdade, concluída); de 01 a 06/10, 87, 57 de 87 (65%); de 11 a 17/10 e em
2025, nada. **Ids que mudaram:** a primeira categoria criada pela API passa de 50 a **62**, e o primeiro
usuário criado pela API, de 5 a **6**. Nenhum spec dependia deles (a suíte da API passou inteira).

## O que saiu do `produtividade.spec.ts` e para onde foi

Os cenários da calculadora foram para o `analise.spec.ts`, no Personalizado, afirmando o mesmo sobre a
massa do usuário 1:

| Era (`produtividade.spec.ts`) | Agora (`analise.spec.ts`) | O que mudou na afirmação |
|---|---|---|
| "de 01/09 a 06/10 mostra o resultado da regra para o período" | "de 01/09 a 06/10 mostra os números do período" | O resultado "47%" e "20 de 42 pontos" agora são o indicador e o cumprimento do Total (texto e `title`), e a URL é a do período. Saiu "o período exibido não muda" (78%): o indicador da Análise é o do Personalizado. |
| "escolher as datas pelo seletor do estilo do minicalendário" | "escolher as datas pelo seletor de data" | O mesmo caminho no seletor; no fim, o indicador em 47%. |
| "de depois de até mostra um erro e não chama a API" | "de depois de até mostra um erro e não consulta a API" | O mesmo erro; a espiã olha `/analise?` e `/produtividade`, e a URL não muda. Como o Personalizado começa com a semana, o "De" 06/10 é digitado antes (um período válido) e o "Até" 01/09 depois. |
| "um período acima do máximo mostra um erro e não chama a API; no limite, chama" | "… e não consulta a API; no limite, consulta" | 3661 dias: erro e nenhuma consulta; 3660: a URL do período e uma consulta a `/analise?de=2016-09-28`. |
| "uma data inexistente mostra um erro" | o mesmo nome | O mesmo erro; a URL não muda. |
| "a data 15/01/0001 / 15/12/9999 é fora do intervalo exibível…" (2) | os mesmos nomes | O mesmo erro, o seletor abre em outubro de 2026, e o indicador continua no período válido (78%). |

Ficaram no `produtividade.spec.ts` os do painel, do indicador, do % por dia e os dois do singular (num
`describe` "singular"). O "painel recolhe e expande" perdeu a linha `calculadora toBeHidden`, e entrou "o
painel tem o percentual, a barra e os pontos, sem a calculadora, que virou o Personalizado da Análise".

**Fora do `produtividade.spec.ts`, também mudaram** (o contrato não os listava):

- `virada-do-dia.spec.ts`: "a calculadora com um período que inclui o dia novo recalcula…" virou "o
  Personalizado da Análise com um período que inclui o dia novo recalcula…": de 04 a 10/10, o Total vai de
  "78%" ("18 de 23 pontos") a "54%" ("18 de 33 pontos"), e o seletor destaca a quinta.
- `jornada.spec.ts`, passo 8 (decisão do subcoordenador): o período de 01/10 a 06/10 vai no Personalizado da
  Análise, pela gaveta a partir do Mês, e afirma o indicador "46%" e o Total "46%" com "7 de 15 pontos";
  depois, "Agenda" volta a `/mes/2026/10/6`, onde o passo 9 começa. Só o passo 8 mudou (e um import).
- `gaveta.spec.ts`: as seis afirmações do título provisório "Análise" (fase 23) viraram o título do período
  ("4 – 10 de out. de 2026", "18 – 24 de out. de 2026", "novembro de 2026", "2027", "1 – 6 de out. de 2026",
  "6 de out. de 2026"), e "na Análise, o cabeçalho tem só o título…" virou "na Análise, o cabeçalho tem Hoje,
  ‹ ›, o título do período, o indicador e o seletor de período…", afirmando o contrário do que afirmava, que
  é o que o contrato manda (a fase 23 deixou os dois cenários separados para isto).

## TDD (etapa vermelha por comportamento)

`analise.spec.ts` (16 cenários) rodou antes de qualquer código de produção: todos falharam por elemento
ausente. O título ("4 – 10 de out. de 2026" × "Análise"), a tabela e as colunas
(`getByRole('table', { name: 'Análise por categoria' })` sem elemento), o aviso "Nenhuma tarefa neste
período." ausente, o alternador (`radiogroup` "Pontos ou horas" sem elemento), o seletor de período
(`button` /^Período:/ esgotando o tempo), ‹ › ("Próxima semana" sem elemento) e o Personalizado (os campos
sem elemento). Na mesma etapa, os oito cenários mudados de `gaveta.spec`, `produtividade.spec` e
`virada-do-dia.spec` falharam: o título "Análise" no lugar do do período (6), o grupo "Período
personalizado" ainda no painel (`toHaveCount(0)`, recebeu 1) e o seletor de período ausente (virada). Depois
do código, os 16 passaram de primeira, assim como os 38 dos quatro specs mudados (com a jornada).

Erros plantados depois do verde, um por vez, cada um desfeito (script no `scratchpad`):

| Mutação | Cenário que falhou |
|---|---|
| Horas sem o "(N de dia inteiro fora)" | "em Horas…" (recebeu "Só tarefas com horário.") |
| Horas mostrando os pontos | "em Horas…" (os valores) |
| Subcategoria sem recuo | "cada categoria tem a cor dela, e as subcategorias ficam recuadas…" (`x` 280, esperado > 304) |
| Do Personalizado para a Semana pelo fim do período | "Hoje e ‹ ›…" (foi a `/analise/semana/2026/12/31`) |
| Campos do Personalizado presos no que foi digitado | "Mês, Ano e Personalizado…" (voltar: "1/10/2026" no lugar de "01/10/2026") |
| O Ano acabando no mês da data | "Mês, Ano e Personalizado…" (`/analise/personalizado/2026-01-01/2026-10-31`) |
| A Análise sem o hoje nas dependências da carga | virada do dia (o Total não chega a "54%") |
| O período sem tarefa desenhando a tabela | "um período sem tarefas diz que não há nenhuma…" |
| A "geral" sem "(geral)" | "a semana mostra…" (os nomes das linhas) |
| O Personalizado aceitando `de` depois de `até` | "de depois de até…" (o erro não apareceu); nessa rodada, os outros 180 cenários do E2E passaram |

## Decisões que tomei

1. **O indicador do cabeçalho lê o `ProvedorProdutividade`** (decisão 2 do subcoordenador deixava escolher):
   a rota monta o provedor com o período da Análise e passa o `IndicadorProdutividade` aos controles, como a
   Agenda. Assim o indicador é o mesmo componente, com o mesmo "vazio enquanto carrega", "—" e dica, sem uma
   segunda cópia dele em `features/analise`. O custo: a tela pede também `GET /produtividade` e
   `GET /produtividade/dias` (este sem uso na Análise; o provedor sempre o pede). O Total da tabela vem do
   `GET /analise`; os dois batem porque a API garante (testado na fase 29 e aqui).
2. **"Planejado", e não "Planejamento".** O contrato usa "Planejado" nas colunas (tarefa 4) e "Planejamento ·
   4–10 out." no rótulo (tarefa 5, copiado do escopo). O rótulo é o cabeçalho da coluna, e um número só tem
   um nome: "Planejado · 4–10 out.".
3. **As durações** (decisão 4 do subcoordenador): "12 h 30", com os minutos em dois dígitos ("1 h 05"); "12
   h" na hora cheia; "45 min" abaixo de uma hora; "0 min" quando não há nada. Escrito no design §5.11.
4. **O rótulo curto do período**: Semana e Personalizado como no escopo ("4–10 out.", "27 set.–3 out.", com
   os anos só quando são dois); Mês "out. 2026"; Ano "2026".
5. **O detalhe de cada coluna** (escopo §2): "Todas as tarefas da semana, inclusive as futuras.", "As tarefas
   concluídas da semana, inclusive as adiantadas.", "O concluído sobre o que conta: só as que já venceram e
   as futuras já concluídas." ("do mês", "do ano", "do período"); em Horas, mais "Só tarefas com horário (2
   de dia inteiro fora).", sem o parêntese quando é zero. O `title` foi o caminho (acessível ao teste).
6. **O detalhe do cumprimento de cada linha** é o concluído sobre o que conta, no `title` da célula: é onde
   o Total mostra o "N de M pontos" do painel. Em pontos, pelo `textoDosPontos` da produtividade (o mesmo
   texto, o mesmo singular), com um `Produtividade` montado dos números da linha (o cumprimento é a
   produtividade da linha).
7. **O Personalizado navega a cada período válido**, e cada um empilha no histórico. Escolher
   "Personalizado" já vai para a URL do período que estava na tela, e por isso nunca há um Personalizado sem
   período. Os campos ficam no painel, acima da tabela, e não no cabeçalho, onde não cabiam com um título
   longo ("28 de dez. de 2025 – 3 de jan. de 2026") a 1280 px.
8. **A calculadora mudou de feature, inteira, e não desceu.** Só a Análise a usa agora: `dataDigitada`, a
   validação, o campo, o seletor de data e a grade do seletor foram de `features/produtividade` para
   `features/analise` (o git os vê como renomeados), e `_Calculadora` e `_useResultadoPersonalizado`
   saíram (o resultado agora é a própria Análise). O campo recebe o `hoje` por prop, no lugar do
   `useProdutividade`.
9. **O módulo do período desceu para `entities/visao`, e não para `entities/analise`.** Ele usa
   `dataDosSegmentos`, `ehDataExibivel` e `periodoDaVisao` de `entities/visao`, e uma entidade não importa
   outra (handoff 11). `entities/visao` é dona do Ano e do título no contrato. `entities/analise` ficou só com
   os dados.
10. **"Nenhuma tarefa neste período." vale quando o planejado do Total é zero**, e não quando não há
    categoria: até a fase 27, uma tarefa sem categoria entra só no Total, e o usuário da jornada (sem
    categoria) vê o Total sem linha de categoria.
11. **A arquivada não tem marca na tabela** ("aparecem normalmente").
12. **A carga que falha** diz "Não foi possível carregar a Análise.", sem tabela; enquanto carrega, nada.
13. **Do Personalizado para Semana, Mês ou Ano**, a data de referência é o `de` dele.

## Arquivos fora do "Você possui"

- `api/sql/teste/050-analise.sql` (novo): a massa, por decisão do subcoordenador.
- `app/src/routes/casca/_destinosDaGaveta.ts`: só o import (`@/routes/analise/periodoDaAnalise` →
  `@/entities/visao`).
- `app/src/shared/config/constantes.ts`: só o comentário do `SEMANAS_SELETOR_DATA` (a pendência da fase 23).

## Pendências recebidas

- **"Barra lateral" e "minicalendário"** em `features/produtividade`: saíram (README, `PainelProdutividade`
  e os arquivos do seletor, que mudaram de feature com comentários novos), o comentário do
  `SEMANAS_SELETOR_DATA` e o do `limites.ts`, e o nome do cenário do `produtividade.spec.ts` (o cenário foi
  para a Análise com outro nome). Ficam "barra lateral" no `_Gaveta.tsx` da casca ("no lugar da barra
  lateral", que é a descrição) e "minicalendário" no `gaveta.spec.ts` (o cenário que afirma que ele não
  aparece).
- **Regra da massa do usuário 1:** nenhuma tarefa nova para ele; a massa da Análise é de outro usuário.
- **Semgrep:** os arquivos novos foram para o índice (`git add`, sem commit).

## O que ficou pendente

- A Análise pede `GET /produtividade/dias` sem usar (decisão 1). Se incomodar, o `ProvedorProdutividade`
  pode ganhar os dias opcionais (é de `entities/produtividade`).
- O `decisoes.md` não foi tocado; as decisões acima são para o subcoordenador levar.
- Quando a fase 27 entrar, o passo 8 da jornada passa a ver as linhas das categorias que ela escolhe; o
  passo só afirma o Total, que não muda.

## Números

- E2E: 223 → **233** testes com o setup (+16 do `analise.spec.ts`, −7 da calculadora que saiu do
  `produtividade.spec.ts`, +1 do painel sem a calculadora). O `analise.spec.ts` sozinho: 16 cenários e o
  setup em ~56 s.
- API: 31 arquivos, 779 testes, sem mudança de código (a massa nova não quebrou nada).
- Diferença no índice (antes deste handoff): 61 arquivos, +2355 / −428.

## Verificação

Rodada na raiz da vaga 1 depois da última mudança no código, uma suíte por vez, com os arquivos novos no
índice (`git add`, sem commit):

- `pnpm -C api check:static`: código 0 (type-coverage 100 %, 11329 / 11329; dependency-cruiser sem
  violação em 96 módulos; `semgrep:test` 8 de 8; Semgrep com 0 achados em 83 arquivos), em 5,7 min;
- `pnpm -C api test`: código 0, 31 arquivos e **779 testes**, em 72 s;
- `pnpm -C app typecheck`: código 0, em 36 s (e `typecheck:e2e`, código 0);
- `pnpm -C app lint`: código 0, nenhum problema (nem aviso);
- `pnpm -C app test:e2e`: código 0, **233 passaram** (com o setup) em 17,5 min, numa rodada só.

## Surpresas

- **O contrato não listava três specs que dependiam da calculadora ou do título provisório:** o
  `virada-do-dia.spec.ts` (um cenário da calculadora), o `jornada.spec.ts` (o subcoordenador já tinha
  avisado) e o `gaveta.spec.ts` (seis afirmações do título "Análise" e o cenário do cabeçalho só com o
  título).
- **"Planejado" × "Planejamento"** no próprio contrato (decisão 2).
- **A árvore do usuário da jornada não tem categoria** até a fase 27: a Análise dele só tem o Total
  (decisão 10).
- Li além do "Leia": `features/casca` (`ControlesDaAnalise` segue o molde do `ControlesDaAgenda`, do
  `_NavegacaoPeriodo` e do `_SeletorVisao`), `routes/agenda` e `routes/casca`, `entities/produtividade` e
  `entities/categoria` (provedor, `paleta`, `AmostraCor`), `shared/lib/data-civil` (as formatações), o
  `toggle-group` do shadcn e o Radix (o papel `radiogroup` do grupo de uma escolha só), o `eslint.config.js`,
  o `playwright.config.ts`, os page objects e specs afetados e, na massa da API, `005`, `006`, `007`, `010`,
  `030` e o cabeçalho da `040` (ids livres e a regra das categorias).
