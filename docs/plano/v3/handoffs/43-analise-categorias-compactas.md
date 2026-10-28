# Handoff 43 — Análise e Categorias no compacto

Estado: **completa**, com a pendência "seletor sobre o avatar a 1024 px" (revisor da 39) fechada. Verificação
depois da última mudança no código: ver o fim.

## O que ficou pronto

Abaixo de 1024 px, a Análise cabe no celular sem nada rolar na horizontal: os campos do Personalizado numa
linha própria no topo do painel, as pizzas uma abaixo da outra, as barras na largura toda (no Ano, os doze
meses à vista) e a tabela com as colunas só com o nome, o período ficando no título do cabeçalho. Categorias
e as Preferências cabem e funcionam no toque, com a margem do compacto e o ⋮ maior. No largo, nada mudou,
exceto o título do período da Análise, que agora cede (corta) numa janela estreita em vez de empurrar o
seletor para cima do avatar.

## Contratos para a próxima fase

### O que empilhou, o que encolheu e onde (tudo `max-largo:`, o largo literal)

| Onde | No compacto |
|---|---|
| `TelaAnalise` | margem lateral de 16 px (`max-largo:px-4`; 24 no largo) |
| `_PeriodoPersonalizado` | o grupo "Período personalizado" com `max-largo:w-full`: a primeira linha do painel só para os campos; o alternador desce para a linha seguinte |
| `_CampoData` | o campo com `max-largo:min-w-0 max-largo:flex-1`: os dois dividem a linha, e o `Input` (que tem `min-w-0` no shadcn) encolhe numa tela estreita (cabe a 360 px) |
| `_GraficosDaAnalise` | as pizzas em coluna (`max-largo:flex-col max-largo:gap-8`), cada uma com a legenda, também a 768 px |
| `GraficoBarras` (`shared/ui`) | na largura de quem o contém (já era); no compacto, os rótulos do eixo de baixo com `fontSize: 10` e `minTickGap: 2` (`ROTULOS_DO_COMPACTO`, pelo `useLayoutCompacto`), para o Recharts não esconder nenhum dos doze meses do Ano. Num período com muitas colunas, ele ainda esconde o que não cabe |
| `_CabecalhoDaTabela` (novo, privado) | o `thead`: no compacto, os rótulos só com o nome e o espaçamento `px-2` (a última coluna sem `pr`) |
| `_LinhaDaTabela` | as células com o mesmo espaçamento do cabeçalho (para os números ficarem sob o rótulo); o nome da linha `max-largo:whitespace-normal`: um nome que não cabe quebra, em vez de alargar a tabela |
| `TelaCategorias` | margem de 16 px dos lados e em cima (`max-largo:px-4 max-largo:py-4`) |
| `_MenuAcoes` | o ⋮ com 40 px (`max-largo:size-10`), a altura da linha |
| Preferências | nada: o `DialogContent` do shadcn já é `max-w-[calc(100%-2rem)]` (380 px no Pixel 7) |

A gaveta compacta da Agenda (o painel e a pizza) não mudou: a folha da 39 já tem a largura da gaveta (256 px),
e a pizza a mesma `max-w-40`.

### Os rótulos curtos e onde o período aparece

- No compacto, os `columnheader` da tabela são "Planejado", "Concluído" e "Cumprimento" (o nome acessível
  também). O período fica no `h1` do cabeçalho ("4 – 10 de out. de 2026", os títulos de sempre da Análise). O
  `title` de cada coluna é o detalhe de sempre, sem mudar ("Todas as tarefas da semana, inclusive as
  futuras.", e o "Só tarefas com horário…" em Horas). É formatação: os textos são os mesmos de
  `_textosDaAnalise.ts`, e o `CabecalhoDaTabela` só deixa de acrescentar o ` · 4–10 out.`.
- As `figure` dos gráficos continuam com o período ("Planejado · 4–10 out."): são o nome delas para o E2E e
  cabem.
- `PaginaAnalise.coluna(nome)` já achava a coluna por `^nome`: vale nos dois layouts, sem mudança.

### O título da Análise no largo (a pendência da 39)

`_NavegacaoDaAnalise`: o `h1` agora é `min-w-0 truncate` nos dois layouts (era `whitespace-nowrap` no largo),
e o grupo Hoje / ‹ › / título, `min-w-0`. No largo, quando o espaço do cabeçalho não basta (a 1024 px, a
semana que vira o ano), o título corta com reticências e o indicador e o seletor ficam antes do avatar; a
1280 px ele cabe inteiro. A conferência está no `analise-celular.spec.ts` ("no largo, a 1024 px"). Só a
Análise: o `TituloDaTela` da Agenda (casca) não mudou, e a Agenda a 1024 px não foi medida.

### Suporte do E2E

- **`spec/e2e/suporte/painel.ts`** (novo, arquivo próprio para não colidir com as vagas 1 e 2):
  `semRolagemHorizontalNoPainel(page)` confere que nem o `main` nem nenhum contêiner com rolagem dentro dele
  (`overflow-x` `auto` ou `scroll`) tem `scrollWidth` maior que `clientWidth`; a mensagem diz quem rola e
  quanto. É o complemento do `semRolagemHorizontal` (que mede só o documento): a Análise e Categorias rolam
  dentro do `div` `overflow-auto` do painel, e antes desta fase a tabela da Análise rolava ali (634 px numa
  caixa de 412) sem o documento passar da janela.
- Nenhum page object mudou.

### Os cenários novos

`analise-celular.spec.ts` (`test.use(CELULAR)`, usuário 5, a semana de 04 a 10/10; 7 cenários, nenhum altera
tarefas):

- as pizzas: o concluído abaixo do planejado, cada um com as fatias e a legenda de sempre, no Pixel 7 e a
  768 px;
- a tabela: os rótulos "Planejado", "Concluído" e "Cumprimento", o título do cabeçalho com o período, o
  detalhe no `title`, os números do `analise.spec.ts`, a tabela de 16 a 396 px e os nomes da massa numa
  linha ("Atividade física" com a altura de "Sono");
- Horas: as durações (`tap` no "Horas") e a tabela cabendo;
- o detalhe: `tap` na fatia de Saúde, as pizzas das subcategorias, a linha marcada, e `tap` em "Todas as
  categorias";
- o Personalizado: pelo seletor (`tap`), os campos abaixo do cabeçalho, numa linha, antes do alternador e
  dentro da tela; um período válido (01 a 06/10: 87, 57, 65%) e um inválido (o erro na tela); a 360 px, os
  campos ainda numa linha, inteiros;
- sem rolagem horizontal na Semana, no Mês, no Ano (com os doze meses nas barras) e no Personalizado de
  01/10/2025 a 31/03/2026;
- no largo, a 1024 px: na semana que vira o ano, o seletor de período antes do avatar e o indicador antes do
  seletor, o título cortado; a 1280 px, o título inteiro.

`categorias-celular.spec.ts` (`test.use(CELULAR)`; restaura a massa antes de cada um e no fim; 5 cenários):

- a árvore: a lista inicial, "Nova categoria" a 16 px da borda, o ⋮ de três linhas inteiro na tela e com
  40 × 40 px ou mais, "Nova subcategoria" na tela, sem rolagem;
- o ⋮ de FAR (`tap`), o menu na tela, Renomear para "Social" (o diálogo na tela) e a árvore nova;
- Nova subcategoria em Saúde ("Leitura") e o diálogo de trocar a cor com as dez cores na tela;
- um nome de 40 caracteres (renomeando Saúde) cabe na árvore e no detalhe da Análise do usuário ativo, sem
  rolar;
- as Preferências: o avatar e "Preferências" por `tap`, o diálogo, as opções e o Salvar na tela; marca a
  primeira opção não marcada (sem afirmar a lista), salva, e ela volta marcada ao reabrir.

A suíte de antes não mudou de afirmação (nenhum spec existente foi tocado).

## TDD (etapa vermelha por comportamento)

Os dois specs foram escritos antes do código de produção. Na primeira rodada do `analise-celular.spec.ts`, 7
de 8 vermelhos:

- os rótulos das colunas (tabela e Horas): `"Planejado · 4–10 out."` no lugar de `"Planejado"`;
- as pizzas, o detalhe, o Personalizado e o "sem rolagem": `o painel rola na horizontal`, `div.min-h-0 flex-1
  overflow-auto: 634 px numa caixa de 412 px` (a tabela). O empilhamento das pizzas no Pixel 7 já acontecia
  (o `flex-wrap`); o vermelho dele é a mutação M1, a 768 px;
- a 1024 px: o fim do seletor em x = 1001,2, depois do começo do avatar (968): os 33 px do revisor;
- depois da tabela, o Ano: `"nov."` escondido pelo Recharts (11 rótulos no lugar de 12);
- passou de primeira: só o setup.

`categorias-celular.spec.ts`: a árvore falhou em "Nova categoria" a x = 24 (esperado 16); o ⋮ de 32 px não
chegou a ser medido nessa rodada (o vermelho dele é a M10). Renomear, Nova subcategoria e a cor, e as
Preferências passaram de primeira (o diálogo do shadcn já cabe, como o contrato previa: "confira"); os
vermelhos deles são a M14 e a M12. O cenário do nome longo foi escrito depois da quebra do nome na tabela; o
vermelho dele é a M3.

Mutações, cada uma desfeita (script no scratchpad, `vaga3-scripts/mutar.py`), com o cenário que falhou:

| Mutação | Falhou |
|---|---|
| M1 as pizzas sem `max-largo:flex-col` | as pizzas, a 768 px (o concluído 320 px acima do fim do planejado: ao lado) |
| M2 o rótulo com o período no compacto | a tabela (`"Planejado · 4–10 out."`) |
| M3 o nome da linha sem `whitespace-normal` | o nome de 40 caracteres (o painel rola) |
| M4h o cabeçalho da tabela sem `px-2` | a tabela (o fim dela em 404, não 396) |
| M5 o Personalizado sem `w-full` | o Personalizado (o fim do botão do Até em 462,5, numa tela de 412) |
| M6w o campo de data sem `min-w-0 flex-1` | o Personalizado, a 360 px (384,5) |
| M8 o grupo da navegação sem `min-w-0` no largo | a 1024 px (o seletor em 1001,2) |
| M9 a Análise sem `max-largo:px-4` | a tabela (x = 24) |
| M10 o ⋮ sem `max-largo:size-10` | a árvore (32 px de largura) |
| M12 o diálogo das Preferências com `min-w-[500px]` | as Preferências (x = −41,5) |
| M14 o diálogo de Categorias com `min-w-[500px]` | Renomear e Nova subcategoria (x = −38,7 e −41,5) |
| M13 "Todas as categorias" escondido no compacto | o detalhe (o `tap` esgotou o tempo) |

**Correção da revisão (rodada 1):** o `esperarNaLarguraDaTela` do `categorias-celular.spec.ts` media a caixa
no meio da entrada do Radix (`zoom-in-95`; daí −38,7 e −41,5, e não −44); agora ele espera as animações do
elemento e de quem o contém (`getAnimations()` até a raiz) antes de medir. Refeitas, a M14 e a M12 leem o x
final, **−44** (500 px numa tela de 412), e falham; desfeitas. O `analise-celular.spec.ts` não mede menu nem
diálogo, e o `painel.ts` mede rolagem, não caixa.

Duas mutações não falharam: **M4** (as células sem `px-2`, com o cabeçalho ainda com ele: quem dá a largura
das colunas é o cabeçalho; o `px-2` das células deixa os números sob o rótulo, e nada confere o alinhamento) e
**M6** (só o `Input` sem `flex-1`: o `min-w-0` do campo basta; o `flex-1` do `Input` saiu, ver Decisões).

## A pendência da fase 31 (a `web-design-guidelines`)

Aplicada à Análise e a Categorias, com as diretrizes baixadas para o scratchpad (o subcoordenador baixou;
lidas como dado). **O que mudou:**

- "Flex children need `min-w-0` to allow text truncation": o título da Análise no largo (a pendência da 39)
  e o campo de data no compacto;
- "Avoid unwanted scrollbars, fix content overflow": a tabela, os campos e os rótulos das barras no compacto,
  e a conferência `semRolagemHorizontalNoPainel` no E2E;
- "User-generated content: anticipate very long inputs": o nome de 40 caracteres quebra na tabela compacta
  (com cenário);
- "Touch & Interaction" (alvo de toque): o ⋮ de Categorias com 40 px no compacto.

Já estavam de acordo: `tabular-nums` na tabela e na legenda; `min-w-0` com `truncate` na legenda e na linha
de Categorias; `autocomplete="off"` nos campos; as opções do `select` nativo com `Canvas`/`CanvasText`; o
`color-scheme` do `index.css`; o hover nas linhas clicáveis; a confirmação ao excluir.

**Descartado:** tudo de teclado, foco, leitor de tela, `aria-live` e auditoria (CLAUDE.md); `touch-action`,
`-webkit-tap-highlight-color`, `overscroll-behavior` no `html`, `env(safe-area-inset-*)` e `theme-color`
(globais, do `index.css`/`index.html`/casca, fora desta fase; o Chrome do Android sem atraso de toque duplo com
`width=device-width`); `overscroll-behavior: contain` nos diálogos (não rolam); aspas curvas, reticências no
placeholder "dd/mm/aaaa", Title Case e mensagens de erro com o próximo passo (textos que os specs afirmam,
ou convenção do inglês); `text-wrap: balance` nos títulos dos diálogos (mudaria a quebra no largo também); a
unidade e o detalhe na URL (decisão do design: fora da URL).

## Decisões que tomei

- **A margem do compacto é 16 px**, na Análise e em Categorias (o contrato falava de "o padding do
  compacto" sem número; 16 é a margem do Material no celular). Em Categorias, também em cima.
- **As pizzas empilham em todo o compacto**, e não só quando não cabem lado a lado: a 768 px caberiam, mas a
  regra é "uma abaixo da outra" no compacto.
- **Os rótulos curtos pelo `useLayoutCompacto`**, e não por CSS (`max-largo:hidden` no sufixo): é texto (a
  regra da 39), e assim o nome acessível e o `textContent` são os mesmos que a tela mostra.
- **O ⋮ cresce para 40 px** no compacto: "funciona no toque" com um alvo do tamanho da linha. Os outros
  botões (Nova subcategoria, 32 px de altura) ficaram.
- **O `Input` da data não estica** no compacto: os dois campos dividem a linha, mas o texto só encolhe quando
  falta espaço (a 360 px); no Pixel 7 fica com os 112 px de sempre (a M6 mostrou que esticar não era
  preciso).
- **As células com o espaçamento do cabeçalho**, mesmo sem teste (M4), para os números continuarem
  alinhados à direita sob o rótulo.
- **O 1024 px fica no `analise-celular.spec.ts`**, num `describe` do largo: o `analise.spec.ts` é de outra
  fase, e a 39 pôs a fronteira dela no spec do celular também.
- **`_CabecalhoDaTabela.tsx` (novo, privado)**: a `TabelaAnalise` passou do limite de 80 linhas do lint com o
  `useLayoutCompacto`; o cabeçalho virou um componente, que é quem sabe do compacto.
- **O detalhe de uma categoria com nome longo já quebrava** (o `h2` é item de um `flex` e o texto quebra):
  não mudei o `_CabecalhoDoDetalhe`; o cenário do nome longo o confere.

## Arquivos fora do "Você possui"

- `app/spec/e2e/suporte/painel.ts` (novo): o contrato dava só os page objects e os dois specs; um arquivo
  novo não colide com as vagas 1 e 2 no rebase.
- `app/src/features/analise/ui/_CabecalhoDaTabela.tsx` é novo, mas dentro de `features/analise`.
- Li além do "Leia": `features/casca/ui/_Cabecalho.tsx` e `routes/analise/RotaAnalise.tsx` (a pendência do
  avatar), `shared/hooks` (o hook), `shared/shadcn/button.tsx`, `input.tsx`, `dialog.tsx` e
  `native-select.tsx` (só as classes), `features/analise/ui/_SeletorData.tsx`, o `casca-celular.spec.ts`,
  `categorias.spec.ts`, `preferencias.spec.ts` e o começo do `analise.spec.ts` (os números e o molde), os
  page objects `Cabecalho`, `Casca` e `sessao`/`massa`, e o cabeçalho de `api/sql/teste/010-tarefas.sql`
  (onde ficam as tarefas do usuário ativo).

## O que ficou pendente

Nada do escopo. Fora dele: a Agenda a 1024 px na semana que vira o ano não foi medida (o `TituloDaTela` da
casca é `whitespace-nowrap` no largo; se o seletor de visão cobrir o avatar lá, o conserto é o mesmo).

Achados do revisor que ficam como pendência (sem conserto nesta fase):

- **A 360 px, a tabela da Análise invade 4 px da margem direita:** vai de x = 16 a 348,1, e o conteúdo
  termina em 344 (12 px à direita contra 16 à esquerda), sem rolar. A 375 px fica certo; numa janela de
  ~340 px o painel começaria a rolar.
- **No rebase com a 41:** ver se ela criou uma conferência equivalente ao `semRolagemHorizontalNoPainel`
  para a grade, e unificar as duas.

## Números medidos

- Antes desta fase, no Pixel 7: a tabela da Análise rolava dentro do painel, 634 px numa caixa de 412; o
  Personalizado passava da tela em 50 px (o botão do Até em 462,5) sem o `w-full`; no Ano, 11 dos 12 meses.
- A 1024 px, na semana que vira o ano: o seletor terminava em 1001,2 e o avatar começava em 968 (33 px).
- No compacto: a tabela de x = 16 a 396 no Pixel 7; o ⋮ com 40 × 40.

## Verificação

Antes da revisão, nesta vaga, depois da última mudança no código (o `_CabecalhoDaTabela`, o eixo das
barras e o `painel.ts`; depois deles, só este handoff), uma suíte por vez e com os arquivos novos no índice
(`git add`, sem commit):

- `pnpm -C app typecheck`: passou (e o `typecheck:e2e`).
- `pnpm -C app lint`: passou, 0 problemas.
- `pnpm -C api test`: passou, 37 arquivos, 881 testes (93 s). A API não mudou.
- Os specs da fase e os que ela toca, numa rodada só (`analise-celular`, `categorias-celular`,
  `casca-celular`, `analise`, `categorias`, `preferencias`, `gaveta` e `pizza-da-gaveta`, sem repetição):
  **97 de 97** (com o setup) em 10,2 min, nenhum instável.
- `pnpm -C api check:static`: passou (type-coverage 100 %, 11828 de 11828; dependency-cruiser sem violação;
  Semgrep 8 de 8 testes das regras e 0 achados em 85 arquivos). A primeira tentativa deu 6 de 6 no
  `semgrep --test`, com o `PermissionError` no `~/.semgrep/settings.yml` (outra vaga rodando o Semgrep, como
  a 39 registrou) e saída 0; a segunda, limpa.

A suíte completa (`pnpm -C app test:e2e`) fica para depois da revisão.

### Depois da revisão (rodada 1)

Depois da última mudança no código (o `esperarNaLarguraDaTela` esperando as animações; depois dela, só este
handoff), nesta vaga, um comando por vez e nunca o `api test` junto com o E2E (logs `vaga3-rev1-*.log` no
scratchpad):

- `pnpm -C api check:static`: passou (type-coverage 100 %, 11828 de 11828; dependency-cruiser sem violação em
  98 módulos; Semgrep 8 de 8 testes das regras e 0 achados em 85 arquivos).
- `pnpm -C api test`: passou, 37 arquivos, 881 testes (60 s).
- `pnpm -C app typecheck`: passou.
- `pnpm -C app lint`: passou, 0 problemas.
- `pnpm -C app test:e2e`: passou, **333 de 333** (com o setup) em 14,9 min, **nenhum `flaky`**.

## Surpresas

- **A tabela da Análise já rolava na horizontal no celular, dentro do painel**, e o `semRolagemHorizontal`
  da 39 não via, porque mede o documento (a 39 avisou isso para a grade, na 41). Daí o
  `semRolagemHorizontalNoPainel`.
- **O Recharts esconde rótulos do eixo que se sobrepõem** (`interval` padrão `preserveEnd`), medindo o texto
  com o `fontSize` das props: só uma classe CSS menor não bastaria. No compacto, o `fontSize` vai nas props.
- **O empilhamento das pizzas já acontecia no Pixel 7** (o `flex-wrap` com duas pizzas de 224 px).
- **Uma primeira rodada das mutações M4 e M6 enganou:** cada uma tirava só metade da mudança (as células sem
  o cabeçalho; o `Input` sem o campo), e o cenário passava. Reverter as duas metades juntas falhou; as
  mutações M4h e M6w isolam a metade que importa.
