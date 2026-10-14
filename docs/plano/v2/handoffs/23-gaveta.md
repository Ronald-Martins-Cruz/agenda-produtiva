# Handoff 23: Gaveta de navegação

Estado: **completa**. Os cinco comandos passam na vaga 3: `pnpm -C api check:static` (Semgrep com 0
achados, com os arquivos novos no índice por `git add`, sem commit) e `pnpm -C api test` (23 arquivos, 569
testes; a API não mudou); `pnpm -C app typecheck`, `typecheck:e2e` e `lint` (0 erros; os 3 avisos de antes,
nos vendorizados `button.tsx`, `field.tsx` e `toggle.tsx`); e `pnpm -C app test:e2e`, com 184 testes contando
o setup. Na rodada completa, 182 passaram e 2 falharam por infraestrutura, com a máquina sem recursos (o
próprio shell falhou ao criar processo): um `restaurarMassa` estourou os 30 s no `beforeEach` de um cenário
do `arrastar-tarefa`, e um recarregamento do `repeticao-gravada` perdeu a sessão e parou no login. Os dois
specs, rodados de novo sozinhos, passaram (32 de 32).

## O que ficou pronto

O ≡ abre e fecha a gaveta de navegação, com os links Agenda, Análise e Categorias e o da tela atual
marcado; na Agenda, abaixo deles, fica o painel Produtividade. A casca saiu de dentro da rota da agenda e
virou a rota de layout das três telas, e por isso o estado da gaveta dura entre elas. A Análise
(`/analise/...`, com os quatro formatos de período) e Categorias (`/categorias`) existem como telas vazias,
só com o título no cabeçalho. O botão Criar e o minicalendário saíram.

## Contratos para a próxima fase

### Rotas (`app/src/app/router.tsx`)

| Caminho | O que faz |
|---|---|
| `/login` | Como antes. |
| `/tarefas/nova`, `/tarefas/:id/editar` | Como antes, sob a sessão e **fora** da casca. |
| `/` | Índice **sob a casca**: `Navigate replace` para `/semana/AAAA/M/D` de hoje. |
| `/categorias` | `RotaCategorias` (`routes/categorias/`): o título "Categorias", nada mais. |
| `/analise/*` | `RotaAnalise` (`routes/analise/`): o título "Análise"; reconhece o período e corrige a URL (abaixo). |
| `/dia/...`, `/semana/...`, `/mes/...` (`:ano?/:mes?/:dia?`) | `RotaAgenda`, uma rota por visão, com `element: <RotaAgenda visao={visao} />`. |
| `*` | Leva a `/` (inclusive um primeiro segmento que não é tela nenhuma, como `/foo/1/2/3`). |

**Por que uma rota por visão:** o React Router escolhe a rota **mais específica**, não a primeira da lista.
`:visao/:ano/:mes/:dia` (quatro segmentos dinâmicos) ganha de `analise/*` em caminhos de 3 e 4 segmentos:
`/analise/personalizado/2026-10-01/2026-10-06` caía na agenda, com `visao = "analise"`, e ia para `/`. Com
o primeiro segmento estático (`semana/...`), a agenda não disputa mais nada com a Análise. Rota nova sob a
casca não precisa de cuidado com a ordem.

### A rota de layout e como uma tela põe o que é dela na casca

`RotaCasca` (`routes/casca/RotaCasca.tsx`) desenha `<Casca>` uma vez, com a tela no `<Outlet />`. Trocar de
tela (e de visão, e de data) não remonta a casca. Ela sai só em `/login` e nas páginas da tarefa, e por isso
o estado da gaveta volta ao padrão (aberta) depois de editar uma tarefa, como já acontecia com a barra.

A tela é o filho do `Outlet`, desenhado **dentro do `<main>`** da casca (o painel branco, `flex flex-col
overflow-hidden`): o conteúdo cuida da própria rolagem (`min-h-0 flex-1 overflow-auto`). Para o resto, a
casca (`@/features/casca`) tem dois portais:

```tsx
// routes/categorias/RotaCategorias.tsx (hoje)
export function RotaCategorias() {
  return (
    <NoCabecalho>
      <TituloDaTela>Categorias</TituloDaTela>
    </NoCabecalho>
  );
}
```

- `NoCabecalho`: os filhos vão para o cabeçalho, entre o nome "Agenda" e o avatar, numa linha `flex` com
  `gap-2` que ocupa a largura livre. Um `<div className="flex-1" />` empurra o que vem depois para a direita
  (é o que a Agenda faz com o seletor de visão).
- `NaGaveta`: os filhos vão para a gaveta, abaixo dos links. Só a Agenda usa (o painel Produtividade).
- `TituloDaTela`: o `h1` da tela, no tamanho do título do período (é o `cabecalho.titulo` do page object, e
  o `Casca.esperar()` espera por ele).
- **Os provedores valem nos portais.** Na árvore do React, o que vai no cabeçalho e na gaveta fica onde a
  tela o declarou. A Agenda envolve tudo (`NoCabecalho`, `NaGaveta`, `AreaDaAgenda` e os popovers) com o
  `ProvedorOcorrencias` e o `ProvedorProdutividadeDaRota`, e o indicador do cabeçalho e o painel da gaveta
  leem a produtividade dela. A Análise (fase 30) faz o mesmo com o provedor dela.
- No primeiro render, os espaços ainda não existem (o portal não desenha nada); no segundo, aparecem. Não há
  efeito visível, mas um teste deve esperar o título, e não contar com ele no primeiro quadro.
- A Agenda usa ainda `ControlesDaAgenda` (Hoje, ‹ ›, título, o espaço do indicador e o seletor) e
  `AreaDaAgenda` (a região da visão com o cabeçalho das colunas), os dois da casca. Os nomes acessíveis e o
  DOM da área da agenda não mudaram (`main` > `section "Semana"` > `table "Colunas: Semana"`).

**Para a fase 31 (a pizza na gaveta):** no `RotaAgenda`, ponha a pizza dentro do mesmo `<NaGaveta>`, abaixo
do `<PainelProdutividade />`.

### A gaveta

- Componente privado `features/casca/ui/_Gaveta.tsx`, com `_LinkDaGaveta.tsx`. As telas e a ordem vêm de
  `TELAS` (`["agenda", "analise", "categorias"]`, `features/casca/model/tela.ts`); nomes e ícones em
  `_textosDaGaveta.ts`. Tela nova na gaveta: um item em `TELAS`, um nome, um ícone, um destino em
  `destinosDaGaveta`.
- `navigation` "Gaveta de navegação", `id="gaveta-navegacao"`. Recolhida, fica `hidden` (some do DOM
  acessível); o conteúdo do `NaGaveta` continua montado.
- Links "Agenda", "Análise" e "Categorias" (`<Link>` do React Router). O da tela atual tem
  `aria-current="page"` e o fundo `bg-selecao`. Ir para o caminho atual não empilha (o `Link` troca por
  `replace` sozinho).
- O ≡ continua o `button` "Menu principal", com `aria-expanded` e `aria-controls="gaveta-navegacao"`.
- A `Casca` recebe `telaAtual: Tela`, `destinos: DestinosDaGaveta` (um caminho por tela) e `menuUsuario`.
  Não conhece URL nenhuma: quem monta é a rota de layout.

### Os formatos de URL da Análise (`routes/analise/periodoDaAnalise.ts`)

Puro, sem React:

- `PeriodoAnalise = { tipo: "semana" | "mes" | "ano"; data } | { tipo: "personalizado"; de; ate }`;
  `TIPOS_COM_REFERENCIA`, `CAMINHO_ANALISE` (`"/analise"`).
- `caminhoDaAnalise(periodo)`: `/analise/semana/2026/10/6` (sem zeros, como a agenda), `/analise/mes/...`,
  `/analise/ano/...`, `/analise/personalizado/2026-10-01/2026-10-06`.
- `periodoDosSegmentos(resto)`: o que vem depois de `/analise/`, ou `null`. Vale:
  - `semana|mes|ano/:ano/:mes/:dia`, com a data pelo `dataDosSegmentos` da agenda (existe e está na faixa
    exibível, 0001-02-01 a 9999-11-30);
  - `personalizado/:de/:ate`, com as regras da calculadora (design §4.3): `AAAA-MM-DD` que existe, as duas
    na faixa exibível, `de <= ate` e `diasEntre(de, ate) <= PERIODO_MAXIMO_DIAS`;
  - nada mais: tipo desconhecido (`dia`), segmentos a mais ou a menos, data que não existe.
- `semanaDaAnalise(hoje)` e `analiseDaAgenda(visao, data)` (Dia e Semana → `semana`; Mês → `mes`).
- `RotaAnalise`: `periodoDosSegmentos(...) ?? semanaDaAnalise(useHoje())`, e `Navigate replace` para
  `caminhoDaAnalise(periodo)` se o caminho não é esse. Ou seja: `/analise` e o inválido vão para a semana de
  hoje; `/analise/semana/2026/10/08` vai para `/analise/semana/2026/10/8`. O `periodo` já está calculado na
  rota e **não aparece em lugar nenhum**: é da fase 30.
- **Para a fase 30:** o módulo está em `routes/` porque só rotas o usam (a `RotaAnalise` e a de layout). Se a
  `features/analise` precisar dele (o seletor de período montando a URL), ele desce para
  `entities/analise`, que é da fase 30; uma feature não importa rota.

### O que cada link da gaveta monta (`routes/casca/_destinosDaGaveta.ts`)

| Link | Na Agenda | Na Análise | Em Categorias |
|---|---|---|---|
| Agenda | o caminho atual | a última agenda aberta na aba, ou `/` | a última agenda aberta na aba, ou `/` |
| Análise | Dia e Semana → `/analise/semana/<a data da URL>`; Mês → `/analise/mes/<a data>` | o caminho atual | o período da última agenda (como na coluna da Agenda), ou `/analise/semana/<hoje>` |
| Categorias | `/categorias` | `/categorias` | `/categorias` |

- **"Última agenda aberta na aba"**: `useUltimaAgenda` (`routes/casca/_useUltimaAgenda.ts`), estado da
  `RotaCasca`, guardado no render (sem efeito) sempre que o caminho é uma agenda canônica
  (`agendaDoCaminho`). Dura enquanto a casca estiver montada, em memória: recarregar, ir ao login ou às
  páginas da tarefa a esquece (voltar à agenda a grava de novo). A `/` está sob a casca, então "Agenda" sem
  agenda anterior leva à raiz sem remontar nada.
- `telaDoCaminho(pathname)`: `analise` para `/analise...`, `categorias` para `/categorias`, `agenda` para o
  resto.

### Criar (`@/features/criar-tarefa`)

Saiu `ControleCriacao.abrirAgora` (o "Criar", no próximo horário cheio de hoje). `proximaHoraCheia` fica:
é a hora que o popover deixa no campo quando abre sem hora (faixa e Mês). A criação é só pela grade, pela
faixa, pelo Mês e pelo "Mais opções".

### Constantes

`SEMANAS_MINICALENDARIO` virou `SEMANAS_SELETOR_DATA` (6): o seletor de data da calculadora a usa (ver
Desvios). Design §9 atualizado.

### Page objects (`app/spec/e2e/suporte/`)

- **`Gaveta`** (novo): `regiao` (`navigation` "Gaveta de navegação"), `link("Agenda" | "Análise" |
  "Categorias")`, `linkAtual` (os `a[aria-current="page"]`, sempre um). Tipo `NomeTela`.
- `Casca.gaveta` no lugar de `Casca.barraLateral`. O resto da `Casca` não mudou.
- `Produtividade.painel` agora é a região "Produtividade" dentro da gaveta (era dentro do `complementary`
  "Barra lateral"). Sai da tela fora da Agenda (`toHaveCount(0)`).
- Saíram `BarraLateral.ts` e `MiniCalendario.ts`.

## Cenários que saíram e os que mudaram de caminho

**Saíram (testavam o que o design tirou):**

| Spec | Cenário | Motivo |
|---|---|---|
| `barra-lateral` | o botão Criar aparece na barra lateral | o Criar saiu |
| `barra-lateral` | o minicalendário navega de mês pelas próprias setas, sem mudar a visão | o minicalendário saiu |
| `barra-lateral` | clicar num dia do minicalendário vai a ele na visão atual | o minicalendário saiu |
| `barra-lateral` | o minicalendário destaca hoje e o período exibido | o minicalendário saiu |
| `navegacao` | perto das pontas do intervalo, o minicalendário não passa do último mês que cabe | o minicalendário saiu (a regra das pontas continua em "data nas pontas do intervalo, cuja tela sairia dele, leva a hoje na mesma visão") |
| `criar-tarefa` | o Criar abre a criação no próximo horário cheio de hoje | o Criar e a criação "no próximo horário cheio de hoje" saíram |

**Mudaram de lugar ou de caminho, afirmando o mesmo:**

- `barra-lateral` "o ≡ recolhe e mostra a barra lateral" → `gaveta.spec.ts` "o ≡ recolhe e mostra a gaveta
  nas três telas": as mesmas asserções na Agenda (visível, `aria-expanded`, escondida, visível de novo), sem a
  do Criar visível, e as mesmas na Análise e em Categorias. Com isso o `barra-lateral.spec.ts` ficou vazio e
  saiu.
- `criar-tarefa`: "a data e a hora digitadas no popover valem…", "com o título vazio ou só com espaços,
  Salvar fica desabilitado" e "se a API recusar, o popover continua aberto…" abrem o popover pelo clique na
  grade (quarta 07/10, 15:40), e não pelo Criar. O resto é igual.
- `jornada`, passo 2: "Revisar orçamento" é criado pela grade do domingo 04/10 às 09:10 (cria às 09:00), no
  mesmo dia e hora de antes, com as mesmas asserções de data e hora.
- `virada-do-dia`: "no Mês, o destaque da célula e o do minicalendário passam para o dia novo" virou "no Mês,
  o destaque da célula passa para o dia novo": saíram só as duas asserções do minicalendário.
- `desfazer.spec.ts` **não quebrou**: ele já criava pela grade (o escopo §11 o listava).

## TDD (etapa vermelha por comportamento)

`gaveta.spec.ts` (13 cenários) rodou antes de qualquer código de produção, e todos falharam pelo
comportamento ausente:

- ≡ nas três telas, estado entre as telas, links (Semana, Dia, Mês, Categorias, sem agenda anterior): a
  `navigation` "Gaveta de navegação" não existia (`toBeVisible` sem elemento, ou o `click` no link esgotando
  o tempo).
- Link da tela atual marcado: `linkAtual` com 0 em vez de 1.
- Painel só na Agenda: a região "Produtividade" não estava na `navigation`.
- Cabeçalho de Categorias e da Análise: o `h1` era "outubro de 2026" (a URL caía na agenda).
- URL da Análise: `/analise` foi para `/semana/2026/10/6` em vez de `/analise/semana/2026/10/6`.

Depois do primeiro verde, os dois cenários da URL ainda falharam, e por um motivo de verdade (o ranking de
rotas, ver acima): `/analise/personalizado/...` caía na agenda. Ficaram verdes com as rotas por visão.

Mutações, cada uma desfeita:

| Mutação | Cenário que falhou |
|---|---|
| `useUltimaAgenda` sem memória (`return atual`) | os links de volta à Agenda e "Categorias… seguem a última agenda" (recebeu `/semana/2026/10/6`) |
| `<Casca key={tela}>` (remonta a cada tela) | "a gaveta recolhida continua recolhida…" (`toBeHidden`, recebeu visível) |
| Mês → Análise da semana | "do Mês…" e "Categorias…" (recebeu `/analise/semana/2026/11/20`) e o do estado (`/analise/semana/2026/10/13`) |
| `aria-current` sempre na Agenda | "o link da tela atual fica marcado" |
| Personalizado aceitando `de` depois de `até` | "sem período, ou com um período que não vale…" (ficou em `/analise/personalizado/2026-10-10/2026-10-01`) |

## Decisões que tomei

- **Os espaços do cabeçalho e da gaveta são portais** (`createPortal` num elemento da casca, passado por
  contexto). É o jeito de a tela pôr controles na casca sem a casca conhecer a tela, e com os provedores da
  tela valendo (o indicador e o painel leem a produtividade do provedor que a agenda monta). A outra saída,
  a tela empurrar o cabeçalho para o layout por estado, trocaria um portal por um efeito e um render a mais
  a cada navegação.
- **A agenda tem uma rota por visão** (ver Rotas). A visão chega por prop, e a `RotaAgenda` perdeu o
  `ehVisao`: a visão desconhecida cai no `*`, que leva a `/`, como antes. O `navegacao.spec.ts` ganhou o
  cenário "um primeiro segmento que não é tela nenhuma leva à raiz, e dela à semana de hoje"
  (`/foo/2026/10/20` → `/semana/2026/10/6`), pedido na revisão. É **teste de regressão**: o comportamento já
  existia e ele passou de primeira. Para ver que guarda o `*`, troquei o destino dele por `/categorias`, e o
  cenário falhou (recebeu `/categorias`); desfeito.
- **A `/` ficou sob a casca**, para "Agenda" sem agenda anterior não remontar a casca.
- **A última agenda é guardada no render** ("guardar o que veio do render anterior", do React), e não num
  efeito: o `react-hooks` 7 reprova `setState` síncrono em efeito, e assim os links nunca ficam um render
  atrasados.
- **"Análise" sem agenda anterior aponta direto para `/analise/semana/<hoje>`**, com o `useHoje` no layout, e
  não para `/analise` (que redirecionaria). O destino do link é a URL de verdade.
- **O Personalizado inválido segue as regras da calculadora** (§4.3): o contrato dizia "ignoram o inválido"
  sem dizer o que é inválido no personalizado.
- **A URL da Análise vai para a forma canônica** (sem zeros, sem barra final), como a da agenda.
- **Visual dos links:** pílula de `h-10`, ícone de 20 px (Agenda `CalendarDays`, Análise `ChartPie`,
  Categorias `Tags`), e a tela atual em `bg-selecao`/`text-selecao-foreground` (os tokens do período no
  minicalendário, que é o azul claro da navegação lateral do Google).
- **Os títulos das telas vazias** vêm do `TituloDaTela`, exportado para as fases 26 e 30.
- **O `gaveta.spec.ts` afirma que o Criar e o minicalendário não aparecem** (`button` "Criar" e `region`
  "Minicalendário" com contagem 0). São as únicas menções a eles em `app/spec`; em `app/src`, nenhum
  `MiniCalendario` nem botão "Criar".
- O cabeçalho de Categorias e o da Análise têm cenários separados: a fase 30 põe controles na Análise e
  troca só o dela.

## Desvios do contrato

- **`SEMANAS_MINICALENDARIO` não só saiu: virou `SEMANAS_SELETOR_DATA`.** O seletor de data da calculadora
  (`features/produtividade/ui/_GradeDoSeletor.tsx`) a usava para as 6 semanas. Tirá-la sem trocar quebraria a
  calculadora, que fica até a fase 30. A mudança lá é só o nome importado (duas linhas). O design §9 tem a
  linha nova no lugar da antiga.
- **As rotas da Análise não "vêm antes" da agenda: a agenda deixou de ser `:visao/...`.** A ordem não decide
  no React Router (ver Rotas). O comportamento pedido (a Análise ganha da agenda) vale para qualquer caminho.
- **A pendência "Seletor de data duplicado" (fase 11) acabou:** os componentes do minicalendário saíram
  (`_MiniCalendario`, `_CabecalhoMiniCalendario`, `_DiaMiniCalendario`), e o único seletor de mês do app é
  o da calculadora. Não mexi nela além do nome da constante.

## Arquivos fora do "Você possui"

- `app/src/features/produtividade/ui/_GradeDoSeletor.tsx`: o nome da constante (acima).
- `app/src/entities/visao/model/limites.ts`: só os comentários, que citavam as 6 semanas do minicalendário.
  Agora dizem de onde vem cada ponta: a grade do Mês acaba no máximo no dia 7 do mês seguinte, e as 6 semanas
  do seletor de data da calculadora (que usa o `ehDataExibivel` nas setas, `_CabecalhoDoSeletor.tsx`), no
  dia 14. A regra não mudou.
- `app/src/index.css` (pedido na revisão): saíram os tokens do Criar, que ficaram sem uso, nos dois temas
  (`--criar`, `--criar-foreground`, `--sombra-criar`) e os do `@theme` que geravam `bg-criar`,
  `text-criar-foreground` e `shadow-criar`. Uma busca em `app/src` e `app/spec` não acha mais nenhum deles.
- `app/src/features/editar-tarefa/model/formulario.ts`: só o comentário do `inicioPadrao` ("como o
  \"Criar\"" → "como o Google").

## Pendente

- Comentários e textos de `features/produtividade` ainda falam em "barra lateral" e "estilo do
  minicalendário" (README, `PainelProdutividade`, `_SeletorData`, `_CabecalhoDoSeletor`,
  `_GradeDoSeletor`), e o cenário "escolher as datas pelo seletor do estilo do minicalendário" do
  `produtividade.spec.ts` tem esse nome. A fase 30 é dona dessa feature e leva a calculadora para a Análise.
- O §11 do design (registro da sessão de grill de 06/10/2026) ainda diz "painel na barra lateral": é registro
  histórico, não mexi.

## Números

- E2E completo: 184 testes (com o setup) em 19,2 min, com as outras vagas rodando, antes da revisão. A
  revisão acrescentou 1 cenário ao `navegacao.spec.ts`; depois dela rodei `typecheck`, `lint` e só os specs
  `navegacao` e `gaveta`. O `gaveta.spec.ts`
  sozinho: 13 cenários e o setup (14 testes) em ~45 s (2,2 min na primeira vez, com o Vite otimizando as
  dependências).
- API: 23 arquivos, 569 testes, sem mudança. Lint: 0 erros, 3 avisos (vendorizados).
- Diferença no índice: 52 arquivos, +1130 / −714 linhas (antes deste handoff).

## Surpresas

- **O React Router ordena as rotas por especificidade, não pela ordem da lista** (ver Rotas). O contrato
  supunha a ordem.
- **O contrato estava incompleto em três pontos:** o `virada-do-dia.spec.ts` usava o minicalendário (um
  cenário); o page object `Produtividade` achava o painel pelo `complementary` "Barra lateral"; e o
  `SEMANAS_MINICALENDARIO` era usado pela calculadora. Ao contrário do escopo §11, o `desfazer.spec.ts` não
  usava o Criar.
- Li além da lista do "Leia": `ExigeSessao` e `model/destino.ts` (sessão), `PainelProdutividade` e
  `_GradeDoSeletor` (produtividade), `AvisoDoCanto` (para ver que é portal e sobrevive dentro do `<main>`),
  `entities/visao` (`rota.ts`, `limites.ts`, `periodo.ts`), o índice do `data-civil`, `eslint.config.js`,
  `vite.config.ts`, `playwright.config.ts`, os page objects e specs afetados, e, só por busca, as menções à
  fase 23 nos contratos 26 e 30 (para escrever os contratos acima).
