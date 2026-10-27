# Handoff 39 — A casca compacta

Estado: **completa**, com o conserto do achado do revisor (o título que não cabe na primeira linha do
cabeçalho compacto agora corta, e a linha não quebra). Verificação depois da última mudança no código: ver
o fim.

## O que ficou pronto

Abaixo de 1024 px a casca fica compacta: o cabeçalho em duas linhas (≡, o título curto, o indicador e o
avatar em cima; Hoje, ‹ › e o seletor embaixo), a gaveta como uma folha modal pela esquerda, fechada por
padrão, o painel na largura toda e a página sem rolagem horizontal; de 1024 px em diante, nada mudou (a
suíte de sempre passa sem mudar de afirmação). O app ganhou o ponto de corte num lugar só
(`LARGURA_LAYOUT_LARGO_PX`, os variantes `largo:`/`max-largo:` e o `useLayoutCompacto`), e o E2E ganhou o
Pixel 7 (`spec/e2e/suporte/celular.ts`) e o `casca-celular.spec.ts` (14 cenários, um deles a 360 px de
largura).

## Contratos para a próxima fase

### O ponto de corte (um valor, dois consumidores)

- **`LARGURA_LAYOUT_LARGO_PX = 1024`** em `app/src/shared/config/constantes.ts`, no lugar onde estava
  `LARGURA_MINIMA_PX`, que saiu do app e da API (design §9: "só no app").
- **CSS:** `@theme { --breakpoint-largo: 1024px; }` no `app/src/index.css` (em px, não em rem, para o CSS e
  o `matchMedia` concordarem mesmo com outro tamanho de fonte padrão no navegador), com o comentário de que
  repete a constante. Dá os variantes **`largo:`** (`width >= 1024px`) e **`max-largo:`** (`width < 1024px`).
- **Comportamento:** `useLayoutCompacto(): boolean` (`@/shared/hooks`), `useSyncExternalStore` sobre
  `matchMedia("(min-width: 1024px)")`: `true` abaixo de 1024. Reage ao redimensionar e ao girar, sem
  recarregar. Use-o para o que **monta** diferente (a folha no lugar da gaveta, a folha no lugar do
  popover) ou para **texto** (o título curto); para arrumação, use os variantes.
- **No E2E, depois de `page.setViewportSize`:** o CSS muda na hora, mas o React só desenha depois do evento
  do `matchMedia`. Uma conferência negativa logo depois de mudar a largura (`toBeHidden`, um
  `aria-expanded="false"` que já era assim) passa antes do React e não prova nada. Espere antes um sinal que
  só o React muda: o cenário da fronteira usa o título (`mudarLargura`, que espera "out. de 2026" ou
  "outubro de 2026" no `cabecalho.tituloComFolha`).

### O cabeçalho compacto: como uma tela põe cada controle numa linha

O `NoCabecalho` continua um só. No compacto, o espaço dele some (`max-largo:contents`) e cada filho vira um
item do próprio `header`, que quebra em duas linhas (`flex-wrap`). Cada controle diz a linha pelo `order`:

| Classe | Linha |
|---|---|
| `max-largo:order-1` | a primeira, com o ≡ (que vem antes, `order` 0) e o avatar (`order-1` com `ml-auto`, à direita) |
| `max-largo:order-3` | a segunda |
| (sem `order`) | a primeira, logo depois do ≡ |

- Entre as duas, o `Cabecalho` põe um item de largura inteira (`max-largo:order-2 max-largo:basis-full`,
  `hidden` no largo) que força a quebra. Sem nada na segunda linha (Categorias), o cabeçalho tem uma só.
- **Um grupo** (um `div` com vários controles, como o `NavegacaoPeriodo`) leva `max-largo:contents`, e os
  filhos dizem a linha um a um (no `NavegacaoPeriodo`: o título `order-1`; Hoje e ‹ › `order-3`).
- **Um componente que não recebe `className`** vai num `div` com `contents max-largo:order-3
  max-largo:flex` (é o que o `ControlesDaAgenda` e o `ControlesDaAnalise` fazem com os seletores, para não
  mexer no `_SeletorVisao` nem no `_SeletorPeriodo`). No largo, o `contents` deixa a arrumação como antes.
- O espaçador `<div className="flex-1" />` vai com `max-largo:order-3` (empurra o seletor para a direita
  na segunda linha). O indicador (`data-espaco="produtividade"`) vai com `max-largo:order-1`.
- **A primeira linha nunca quebra; quem cede é o título.** A quebra do `flex-wrap` usa a largura natural
  de cada item (a base do `flex`), e o `min-w-0` com `truncate` só encolhe um item que já está sozinho na
  linha: com a base `auto`, o indicador e o avatar desciam antes de o `h1` encolher (o achado do revisor).
  Por isso o **`TituloDaTela`** (o `h1`) vem, no compacto, com `max-largo:order-1`, `text-lg`, `min-w-0` e
  `truncate` e mais **`max-largo:basis-0 max-largo:grow max-largo:max-w-max`**: a largura do texto não
  conta para a quebra, o título cresce no que sobra só até o tamanho do texto (o indicador continua logo
  depois dele, e a sobra fica antes do avatar) e, se não couber, corta com reticências. O texto inteiro
  continua no DOM (`cabecalho.titulo` lê ele todo). O `NavegacaoPeriodo` usa o `TituloDaTela`; o `h1` da
  Análise (`_NavegacaoDaAnalise`) tem as mesmas classes (uma feature não importa outra). No largo, nada
  mudou.
- **Medidas** (com o indicador "78%", de 56 px): o cabeçalho tem 96 px em todas as telas com a segunda
  linha, cabendo o título ou não (60 px em Categorias); o ≡ em (4, 4, 48 × 48); o título começa em x = 60;
  o avatar em (364, 8) no Pixel 7 (412 px) e em (312, 8) a 360 px; a segunda linha, botões de 36 px a
  partir de y = 52. **O espaço do título** é de 240 px no Pixel 7 e de 188 px a 360 px. O curto mais
  longo da Agenda, "dez. de 2026 – jan. de 2027" (221 px), cabe no Pixel 7 e corta a 360 px; o da Análise
  na semana que vira o ano, "27 de dez. de 2026 – 2 de jan. de 2027" (309 px), corta nos dois.
- **Os campos De e Até do Personalizado não estão no cabeçalho:** eles moram no `TelaAnalise` (no `main`),
  hoje e antes desta fase. O contrato e o escopo §2 falam deles na segunda linha; não os movi (ver
  Decisões). No Personalizado, a segunda linha tem só o seletor de período, à direita.

### O título curto

`tituloCurtoDoPeriodo(visao, data)` em `@/entities/visao` (`entities/visao/ui/tituloDoPeriodo.ts`, ao lado
do longo): Dia "6 de out. de 2026"; Semana "out. de 2026", "set. – out. de 2026", "dez. de 2026 – jan. de
2027". O `NavegacaoPeriodo` escolhe pelo `useLayoutCompacto`; o `h1` continua sendo o `cabecalho.titulo`.

### A gaveta compacta e o ≡

- **`_GavetaCompacta.tsx`** (privado da casca): `Sheet` do shadcn (`side="left"`, modal), com
  `showCloseButton={false}`, `aria-describedby={undefined}` (sem descrição, sem aviso do Radix),
  `bg-superficie` (a cor da gaveta do largo) e a largura da própria gaveta (`data-[side=left]:w-auto`:
  256 px da `nav` + 1 px da borda).
- **Nomes:** a folha é o `dialog` **"Agenda"** (o `SheetTitle` é a marca, o ícone e o nome, que o
  cabeçalho compacto perdeu). No topo dela, numa linha de 56 px, o ≡ da folha: o mesmo `BotaoMenu`
  ("Menu principal", `aria-expanded="true"`, `aria-controls="gaveta-navegacao"`), dentro de um
  `SheetClose`, **no mesmo lugar** do ≡ do cabeçalho (4, 4, 48 × 48). Abaixo, a mesma `Gaveta` do largo: o
  `navigation` **"Gaveta de navegação"**, `id="gaveta-navegacao"`, os links "Agenda", "Análise" e
  "Categorias" e o espaço do `NaGaveta` (com `min-h-0 flex-1`, a rolagem é dela).
- **Fechada, sai do DOM**, e o que a tela põe no `NaGaveta` só monta quando ela abre (na Agenda, o painel
  Produtividade e a pizza; o provedor da pizza consulta a Análise ao abrir).
- **Aberta, é modal:** o Radix põe `aria-hidden` no resto da página (o `banner`, o `main`), `pointer-events:
  none` no `body` e trava a rolagem atrás. Locator por papel fora da folha não resolve enquanto ela está
  aberta: use `includeHidden` (é o que `Casca.caixaDoPainel()` e `Cabecalho.tituloComFolha` fazem).
- **Fecham a folha:** o ≡ dela; tocar num link (a `Gaveta` recebe `aoNavegar`, que o `LinkDaGaveta` chama
  no `onClick`); tocar no fundo (o "clique fora" do Radix: com o relógio parado, só depois de
  `await page.clock.runFor(1)`); Esc.
- **Os estados:** a `Casca` tem `abertaNoLargo` (começa `true`) e `abertaNoCompacto` (começa `false`). O ≡
  do cabeçalho alterna o do layout em vigor, e o `aria-expanded` dele mostra esse. Cruzar a largura não leva
  um para o outro, e **sair do compacto fecha a folha** (quem volta a encontra fechada).
- O painel (`main`): margens e `rounded-painel` só em `largo:`; no compacto, largura toda, sem cantos.

### Page objects (`app/spec/e2e/suporte/`)

- **`Cabecalho.menuPrincipal` mudou para valer nos dois layouts:** agora é
  `page.getByRole("button", { name: "Menu principal" })`, na página e não só no `banner`. No largo é o
  mesmo botão de antes (há um só). No compacto, com a folha aberta, o `banner` sai da árvore de
  acessibilidade e o que resolve é o ≡ da folha (no mesmo lugar, `aria-expanded="true"`, que a fecha); com
  ela fechada, o do cabeçalho. Então `cabecalho.menuPrincipal.tap()` abre e fecha nos dois.
- **`Cabecalho.tituloComFolha`** (novo): o `h1` do cabeçalho achado com `includeHidden`, para ler o título
  com a folha aberta por cima.
- **`Gaveta.folha`** (novo): o `dialog` "Agenda". **`Gaveta.tocarNoFundo()`** (novo): toca
  (`page.touchscreen.tap`) no fundo escurecido, entre a borda direita da folha e a da janela, no meio da
  altura. O construtor da `Gaveta` agora guarda a `page`.
- **`Casca.caixaDoPainel()`** (novo): a caixa do `main`, também atrás da folha.
- `Gaveta.regiao`, `Gaveta.link(...)`, `Gaveta.planejado` e `Produtividade.painel` valem dentro da folha
  sem mudar.

### `celular.ts` e como um spec do celular começa

`spec/e2e/suporte/celular.ts` exporta:

- `CELULAR`: `devices["Pixel 7"]` (janela 412 × 839, tela 412 × 915, `deviceScaleFactor` 2,625,
  `isMobile`, `hasTouch`, o user agent do Android). O fuso e o idioma continuam os do projeto `chromium`.
- `semRolagemHorizontal(page)`: espera as fontes e confere, numa leitura só, que
  `document.documentElement.scrollWidth` não passa do `clientWidth` (a mensagem diz os dois números).
  Chame depois de a tela carregar.
- `caixaDe(locator)`: o `boundingBox`, ou um erro se o elemento não estiver desenhado.
- `cortadoComReticencias(locator)`: `true` se o texto do elemento passa da caixa (`scrollWidth` maior que
  `clientWidth`) e ela corta com `text-overflow: ellipsis`.
- Outra largura de celular, mantendo o resto do Pixel 7: `test.use({ viewport: { width: 360, height:
  CELULAR.viewport.height } })` num `describe` (o cenário dos 360 px faz assim).

```ts
import { CELULAR, semRolagemHorizontal } from "./suporte/celular";

test.use(CELULAR); // no topo do arquivo, fora de describe: o aparelho troca de worker

test.beforeEach(async ({ page }) => {
  await fixarRelogio(page);
});

test("...", async ({ page }) => {
  const casca = await entrar(page, "/dia/2026/10/6");
  await casca.cabecalho.menuPrincipal.tap(); // "tocar": tap(), com o toque do Pixel 7
  // ...
  await semRolagemHorizontal(page);
});
```

### O que as fases 41, 42 e 43 precisam saber

- **Todas:** `useLayoutCompacto` para o que monta diferente, `max-largo:`/`largo:` para arrumação; os dois
  olham a mesma largura. Os specs do celular usam `tap()` para "tocar".
- **Todas: a ordem dos breakpoints no Tailwind 4.3.3.** A função que ordena os breakpoints (`Ue` no
  `node_modules/tailwindcss/dist/lib.js`, conferida) compara a unidade antes do valor, e "px" vem antes de
  "rem", nas duas direções. Por isso o `largo:` (1024px) sai no CSS **antes** de `sm:`, `md:` e `lg:` (em
  rem), e, no mesmo elemento e na mesma propriedade, o breakpoint menor vence acima de 1024 px: o
  `sm:max-w-lg` do `DialogContent` do shadcn venceria um `largo:max-w-…`. Do mesmo jeito, o `max-largo:`
  sai antes de `max-xl:` e `max-2xl:`, que venceriam abaixo de 1024 px. Hoje ninguém combina os dois; se
  precisar, não misture os dois sistemas na mesma propriedade do mesmo elemento.
- **Todas: a primeira linha do cabeçalho compacto.** Um controle novo nela (com `max-largo:order-1`) tira
  espaço do título, que corta mais cedo; a linha só não quebra enquanto o ≡, o indicador, o avatar e os
  vãos couberem sem o título (hoje, 172 px com o indicador de 56 px: 412 − 240 e 360 − 188).
- **41 (a grade):** o `semRolagemHorizontal` mede o **documento**. O conteúdo da Agenda rola dentro do
  `main` (`overflow-hidden`), no contêiner do `AreaDaAgenda` (`overflow-auto`), então uma grade mais larga
  que a janela rolaria por dentro sem reprovar essa conferência: meça também o `scrollWidth` do contêiner
  da grade. Não mexi no `AreaDaAgenda` nem no `_CabecalhoColunas`.
- **42 (as janelas como folhas):** a folha do shadcn é **modal**: com ela aberta, o resto da página fica
  `aria-hidden`, e um locator por papel de fora dela não resolve (ver acima). O "toque fora" do Radix
  precisa de `page.clock.runFor(1)`. Pela base é `side="bottom"` (`data-[side=bottom]:h-auto`); a altura
  máxima de 90 % vai por `className`. Sem título, o Radix reclama no console; o `SheetTitle` dá o nome do
  `dialog`, que os page objects dos popovers usam.
- **43 (Análise e Categorias):** os campos De e Até do Personalizado estão no `main` (no `TelaAnalise`),
  não no cabeçalho; se forem para a segunda linha, ponha-os no `NoCabecalho` com `max-largo:order-3`, ou
  deixe-os no conteúdo. **No `NoCabecalho`, só no compacto:** no largo eles não cabem no cabeçalho a
  1280 px (decisão da v2), então teriam de ficar fora do cabeçalho largo (por exemplo, montados no
  `NoCabecalho` só quando `useLayoutCompacto()`, e no conteúdo no largo). O cabeçalho de Categorias já é uma linha só. O `semRolagemHorizontal` já passa na
  Análise (Semana e Personalizado), em Categorias e no login.

## TDD (etapa vermelha por comportamento)

O `casca-celular.spec.ts` e os page objects foram escritos antes do código de produção. Na primeira rodada,
10 de 12 vermelhos:

- Título curto e cabeçalho em duas linhas: `cabecalho.titulo` "outubro de 2026" em vez de "out. de 2026";
  no Dia, "6 de outubro de 2026" em vez de "6 de out. de 2026".
- A gaveta começa fechada (e os outros cenários da gaveta): a `navigation` visível (a gaveta do largo,
  aberta) em vez de oculta; "tocar num link" esgotou o tempo no `tap` do link (o ≡ tinha recolhido a gaveta
  do largo); fundo e Esc: a `navigation` não estava lá depois do ≡.
- Sem rolagem horizontal (Dia e Semana, Análise, Categorias): "a página rola na horizontal: 1280 px numa
  janela de 412 px".
- A fronteira: a `navigation` visível a 1023 px.
- **Passaram de primeira** e foram conferidos por mutação (abaixo): o login (ele já cabia) e Categorias "só
  a primeira linha" (o cabeçalho largo também é uma linha). O de Categorias ganhou a conferência do nome
  "Agenda" oculto e do avatar na mesma linha, que falha sem o compacto.

Mutações, cada uma desfeita, com o cenário que falhou:

| Mutação | Falhou |
|---|---|
| a marca sem `max-largo:hidden` | o cabeçalho na semana e o de Categorias ("Agenda" visível) |
| Hoje sem `max-largo:order-3` | o cabeçalho na semana (Hoje em y = 10, acima do fim do título) |
| a folha sem o `aoNavegar` | "tocar num link" (a folha continuou aberta e escondeu o título) |
| `onEscapeKeyDown` impedido | "Esc fecha" |
| `onPointerDownOutside` impedido | "tocar no fundo" |
| `ml-20` no `main` com a folha aberta | "o ≡ a abre sobre o conteúdo" (a caixa do painel mudou) |
| `min-w-[500px]` no login | "no login" (501 px numa janela de 412 px) |
| sem fechar a folha ao sair do compacto | a fronteira, na última conferência (depois de esperar o título; ver Surpresas) |

### O conserto do revisor (o título que não cabe)

Os dois cenários novos do `casca-celular.spec.ts` foram escritos antes do conserto: no Pixel 7, a Análise
da semana que vira o ano (`/analise/semana/2026/12/29`); a 360 px de largura, a Agenda na mesma semana. Cada
um mede antes o cabeçalho com um título que cabe (`alturaComTituloQueCabe`: não cortado, o indicador logo
depois dele) e depois confere, no título que não cabe, o indicador e o avatar na faixa do ≡ e acima de
Hoje, o cabeçalho na mesma altura (duas linhas) e o título `cortadoComReticencias`, com o texto inteiro.

- **Vermelho, os dois, pelo comportamento**, na conferência "meio abaixo de 52 (o fim do ≡)", com o meio em
  y = 72: no Pixel 7, o indicador desceu, com o avatar, para uma linha só deles; a 360 px, só o avatar
  desceu (o indicador ficou na primeira linha). Nos dois, o cabeçalho com 136 px e o `h1` sem cortar.
  *(Corrigido pelo subcoordenador, pela medida do revisor: a mensagem do Playwright não diz qual dos dois
  elementos falhou.)*

Mutações do conserto, cada uma desfeita, com o cenário que falhou:

| Mutação | Falhou |
|---|---|
| `TituloDaTela` sem `basis-0` | 360 px (o avatar em y = 72) |
| `h1` da Análise sem `basis-0` | Análise no Pixel 7 (o indicador em y = 72) |
| `TituloDaTela` sem `max-w-max` | 360 px, no título que cabe (a sobra entre o indicador e o avatar caiu para o vão de 4 px) |
| `h1` da Análise sem `max-w-max` | Análise no Pixel 7, no título que cabe (o mesmo) |
| `TituloDaTela` sem `grow` | 360 px (o título com largura 0, oculto) |
| `TituloDaTela` com `overflow-hidden` no lugar de `truncate` | 360 px (corta sem reticências) |
| `h1` da Análise com `overflow-hidden` no lugar de `truncate` | Análise no Pixel 7 (o mesmo) |
| `TituloDaTela` com `whitespace-normal` no lugar de `truncate` | 360 px (o título em duas linhas de texto: o cabeçalho com 104 px, não 96) |

Uma mutação não falhou e não serve: dar altura ao item da quebra (`h-10`) muda os dois cabeçalhos, o de
referência e o do título longo, e a comparação continua igual.

## Decisões que tomei

- **A folha é modal, cobre a altura toda e tem o seu ≡ no topo, no lugar do ≡ do cabeçalho.** O contrato
  pede que o ≡ abra e feche, mas a folha pela esquerda cobre o ≡ do cabeçalho, e a modal tira o cabeçalho
  da árvore de acessibilidade e dos cliques. Repetir o ≡ (e a marca) no topo da folha, como a gaveta modal
  do Material, deixa o ≡ parado para quem toca e dá a ele o `aria-expanded="true"` certo. Descartei a folha
  abaixo do cabeçalho (o cabeçalho tem altura variável, e o fundo do shadcn não aceita `className` sem
  mexer no vendorizado) e a folha não modal (sem fundo escurecido nem trava da rolagem: um fundo próprio
  para escrever).
- **O título da folha é a marca visível** ("Agenda", com o ícone), e não um texto `sr-only`: o Radix exige
  um título, e o nome "Agenda" é o que o cabeçalho compacto perdeu.
- **`Cabecalho.menuPrincipal` na página**, e não no `banner` (ver Page objects).
- **A folha usa `bg-superficie`**, a cor da gaveta do largo, e não o `bg-popover` do shadcn; a largura é a
  da própria gaveta (256 px), para o painel e a pizza terem a mesma largura nos dois layouts. O fundo
  escurecido é o do shadcn (`bg-black/10` com desfoque), sem mexer no vendorizado.
- **Sair do compacto fecha a folha.** "Cruzar a largura não carrega um para o outro" não dizia o que a folha
  faz ao voltar; reabrir sozinha ao estreitar a janela seria estranho.
- **As classes do compacto são `max-largo:` por cima das do largo**, que ficaram literais (o largo não muda
  por construção). Só no `main` usei `largo:` (o compacto não tem margem nenhuma).
- **Os seletores ganharam um `div` com `contents`**, em vez de `className` no `_SeletorVisao` e no
  `_SeletorPeriodo`, que a 38 pode tocar.
- **O login não mudou:** 412 − 2 × 16 (o `px-4`) = 380 px, abaixo dos 384 do `max-w-sm`; o cenário prova.
- **Os campos De e Até ficaram no conteúdo da Análise.** O contrato os põe na segunda linha, "que a 43
  arruma se não couberem", mas eles nunca estiveram no `NoCabecalho`; levá-los para lá é mexer na Análise
  por dentro (43). Hoje a página não rola na horizontal no Personalizado.
- **`_MarcaDaAgenda` é um `span`** (era um `div` no cabeçalho), porque vai dentro do `h2` do título da
  folha.
- **O conserto do título é `basis-0 grow max-w-max` no `h1`**, e não um grupo sem quebra para a primeira
  linha: o mecanismo do `NoCabecalho` (cada controle diz a linha pelo `order`) fica como estava, e a
  mudança são três classes nos dois `h1`. O `max-w-max` segura o título no tamanho do texto quando ele
  cabe, para o indicador continuar logo depois dele (só `basis-0 grow` o empurraria para junto do avatar).
- **"Duas linhas" no cenário é a altura de um cabeçalho cujo título cabe**, medida antes no mesmo cenário,
  e não um número de pixels.

## Arquivos fora do "Você possui"

- `app/src/entities/visao/index.ts`: uma linha, o export do `tituloCurtoDoPeriodo` (o contrato dava só o
  `tituloDoPeriodo.ts`). A 38 também deve mexer nesse índice.
- Li além do "Leia": os page objects `Produtividade`, `PaginaAnalise`, `PaginaCategorias`,
  `GradeHorarios`, `PaginaLogin`, `AreaPrincipal` e `Grafico` (para o spec), `routes/agenda/RotaAgenda.tsx`
  e `routes/analise/RotaAnalise.tsx` (quem põe o quê no cabeçalho), o `IndicadorProdutividade` (a largura),
  o `tituloDaAnalise.ts` e os formatadores do `data-civil`, o `eslint.config.js`, o `components.json`, o
  `dialog.tsx` e o handoff 31 (o `cn` do shadcn).

## Para o rebase com a 38 (feito)

Feito sobre a `main` com a 40 e a 38: o design e as decisões se resolveram à mão e o código se juntou sem
conflito; depois, saíram o `case "mes"` do `tituloCurtoDoPeriodo` e o Mês dos comentários da casca
(`ControlesDaAgenda`, `_SeletorVisao`, `README`). A junção do `Cabecalho.ts` (o `menuPrincipal` na página
com o `NomeVisao` da 38), do `entities/visao/index.ts` e das constantes estava certa, sem conserto.

## O que ficou pendente

Nada do escopo da fase.

## Números medidos

- Cabeçalho compacto: 96 px (duas linhas), cabendo o título ou não; 60 px em Categorias; o ≡ em (4, 4,
  48 × 48) no cabeçalho e na folha; a folha com 257 px de largura.
- O espaço do título na primeira linha (com o indicador "78%", de 56 px): 240 px no Pixel 7, 188 px a
  360 px. Os títulos a 18 px: "out. de 2026" 100 px, "6 de out. de 2026" 139 px, "4 – 10 de out. de 2026"
  180 px, "dez. de 2026 – jan. de 2027" 221 px (cabe no Pixel 7; a 360 px, corta em 188), "27 de dez. de
  2026 – 2 de jan. de 2027" 309 px (corta em 240 e em 188).
- `casca-celular.spec.ts`: 14 cenários em ~1,1 min (sozinho, com a máquina carregada pelas outras vagas).

## Verificação (depois da última mudança no código, nesta vaga)

Rodada do conserto do revisor, depois da última mudança no código (os dois `h1`, a docstring do
`_Cabecalho`, o spec e o `celular.ts`; depois dela, só o `docs/design.md` e este handoff), nesta vaga, nessa
ordem e nunca as duas suítes juntas:

- `pnpm -C api check:static`: passou (typecheck, lint, type-coverage 100 % com 11828 de 11828, deps sem
  violação, Semgrep: 8 de 8 testes das regras e 0 achados em 85 arquivos). Na primeira tentativa, o
  `semgrep --test` deu 6 de 6 e um aviso de `PermissionError` no `~/.semgrep/settings.yml` (outra vaga
  rodando o Semgrep ao mesmo tempo), com saída 0; rodei o `check:static` de novo, limpo.
- `pnpm -C api test`: passou, 37 arquivos, 879 testes (71,8 s).
- `pnpm -C app typecheck`: passou.
- `pnpm -C app lint`: passou.
- `pnpm -C app test:e2e`: passou, **338 de 338** em 17,3 min (com o `preparar-banco`; o
  `casca-celular.spec.ts` com os 14 cenários), **nenhum `flaky`**.

**Depois do rebase sobre a `main` com a 40 e a 38** (`a7742f4`; registrado pelo
coordenador, porque o subcoordenador caiu com a sessão antes de amendar e
relatar): o rebase terminou às 16:35 (`cee0276`) e, às 16:37, entraram ainda
sem commit o `case "mes"` apagado do `tituloCurtoDoPeriodo`, os comentários
da casca sem o Mês (`_SeletorVisao.tsx`, `ControlesDaAgenda.tsx`,
`features/casca/README.md`) e este handoff. Os cinco comandos rodaram sobre
essa árvore, um por vez, das 16:41 às 17:06: `check:static` passou (Semgrep
8 regras, 0 achados em 85 arquivos); `api test` 37 arquivos, **881** testes;
`typecheck` e `lint` passaram; `test:e2e` **321 de 321** em 21,0 min (a 38
tirou os specs do Mês), **nenhum `flaky`**. O coordenador amendou essas
mudanças no commit da fase.## Surpresas

- **O `shadcn add sheet` queria sobrescrever o `button.tsx` e trazer o pacote `cn`** (o mesmo defeito do
  `chart.tsx` da fase 31: o registro importa `{ cn } from "cn"`). Respondi "não" ao `button.tsx`, voltei o
  `package.json` e o `pnpm-lock.yaml` (`git checkout`; o `pnpm install --frozen-lockfile` tirou o `cn` do
  `node_modules`) e troquei o import do `sheet.tsx` pelo `@/shared/lib/tailwind`. O `chart.tsx` e o
  `button.tsx` não mudaram (`git diff` vazio), e só o `sheet.tsx` entrou em `shared/shadcn/`.
- **A corrida do `setViewportSize`:** a primeira versão do cenário da fronteira passava mesmo sem fechar a
  folha ao sair do compacto, porque conferia "oculta" antes de o React desenhar a largura nova. Uma sonda
  mostrou a folha reaberta logo depois. O cenário agora espera o título do layout novo antes de cada
  conferência, e a mutação reprova.
- **A folha modal tira o resto da página da árvore de acessibilidade** (o `banner` inclusive), o que pediu
  o `menuPrincipal` na página e os dois locators com `includeHidden`.
- O `sed -i` do Git Bash gravou alguns arquivos com LF no lugar de CRLF; o git normaliza no commit (só
  avisa), sem mudança de conteúdo.
- **(Conserto) O Semgrep de duas vagas ao mesmo tempo** disputa o `~/.semgrep/settings.yml`: um
  `PermissionError` no `semgrep --test`, que ainda sai com 0 e conta só os testes que rodaram (6 de 6, e
  não 8 de 8). Vale olhar a contagem, não só a saída.
- **(Conserto) O `truncate` do título nunca cortou**, e os cenários da primeira rodada não pegaram porque o
  título mais longo da Agenda cabe no Pixel 7 com 19 px de sobra. Quem achou foi o revisor, na Análise da
  semana que vira o ano e a 360 px.
