# Handoff: Fase 50 — Arrastar cartões no desktop

Estado: **completa**.

## O que ficou pronto

Os cartões do quadro se arrastam com o mouse: na mesma lista mudam de lugar, e noutra lista passam à
categoria dela, sem subcategoria. Durante o arraste, uma cópia do cartão segue o ponteiro, o original
esmaece, o cursor é o de arrastar e uma linha marca o vão onde o cartão vai entrar. Ao soltar, o cartão vai
na hora para o lugar novo, os dois topos se refazem, e o `POST /backlog/reordenar` grava. Na falha, o quadro
volta e avisa. Esc, `pointercancel` e soltar fora não mudam nada, e o clique do fim de um arraste é engolido.

## Contratos para a próxima fase

### Para a 49 (o clique que abre os detalhes)

- **Ligue a abertura dos detalhes no `onClick` do cartão** (o `click` do React, no `li` do `_CartaoItem` ou
  num filho), e não no `pointerdown` nem no `pointerup`. Não chame `preventDefault` no `pointerdown`.
- Com isso, a 49 herda sem fazer nada:
  - o clique sem passar de `LIMIAR_ARRASTE_PX` chega ao `onClick`;
  - o `click` que o navegador manda ao soltar um arraste, ou ao cancelar um arraste já começado, é engolido
    na captura da janela (`_useEngolirClique`, `stopPropagation`), antes do React;
  - o próximo `pointerdown` desarma a supressão, e o clique de teclado (`detail` 0) passa.
- O `_CartaoItem` agora tem as props `aoPressionar?`, `arrastado?` e `queda?`. Só os cartões do quadro
  recebem `aoPressionar`, que põe `data-cartao-backlog` e `select-none` no `li`. Os de "Concluídos" e
  "Descartados" não se arrastam: a `_SecaoRecolhida` não passa nada. O `li` passou a ser `relative`, para a
  linha do ponto de inserção.
- O fantasma desenha um `_CartaoItem` (dentro de um `ul`, num `div role="img"` "Movendo: título", num
  portal). A marca da agenda que a 49 puser no cartão aparece também no fantasma. Ele não recebe
  `aoPressionar` nem o clique.
- O `QuadroBacklog` ainda não tem props. A 49 acrescenta a do clique e a passa pelo `ColunaDoQuadro` até o
  `CartaoItem`, como o `arraste` passa hoje.

### `@/entities/backlog`

- `backlogService.reordenar(itens: readonly ItemReordenacao[]): Promise<void>` é o `POST
  /backlog/reordenar` com `{ itens }`, e a resposta 204 não tem corpo. O não-ok vira `Error("Não foi possível
  mover o item.")`. O método fica entre `listar` e `criar`, para não colidir com o que a 49 acrescentar no
  fim.
- `ItemReordenacao` = `{ id, categoriaId, ordem }` (em `model/tipos.ts`, exportado pela fachada).

### `@/features/quadro-backlog` (por dentro; a fachada continua só `<QuadroBacklog />`)

- `model/arraste.ts` é puro:
  - `LugarNoQuadro` = `{ colunaId, lacuna }`. A lacuna conta os cartões como estão na tela, com o próprio
    cartão arrastado se ele é da lista: 0 é antes do primeiro, e N é depois do último;
  - `lacunaSob(meios, y)`;
  - `ladoDaQueda(indice, total, lacuna)` → `"antes" | "depois" | null`;
  - `rearranjoDaSolta(colunas, itemId, lugar)` → `{ colunas, pedido } | null`. É `null` no mesmo lugar, e
    então não há rede. O `pedido` leva `{ id, categoriaId: coluna.id, ordem }` de todos os cartões das
    listas que mudaram.
- `_useReordenar()` → `{ colunas, esperando, falhou, soltar(itemId, lugar) }`. É o otimista, o `POST`, o
  `recarregar()` e o aviso. O `soltar` é estável e rearranja as listas do momento em que o mouse sobe (um
  `ref`), e não as de quando ele desceu.
- `_useArrasteCartao(quadroRef, aoSoltar, bloqueado)` → `{ encaixe: { aoPressionar(item, evento), arrastado,
  lugar }, loja }`.
- **Para a 51 (toque):**
  - o filtro `pointerType !== "mouse"` mora no `aoPressionar` do `_useArrasteCartao`. É ali que o toque
    longo entra;
  - o motor por pressão é `acompanharPressao` (`_pressaoDoCartao.ts`), no molde do `mover-tarefa`, sem o
    temporizador nem o `pointerId` do dedo;
  - o alvo (`_alvoNoQuadro`) já mede contra a tela a cada movimento e a cada rolagem (o ouvinte de `scroll`
    em captura), e por isso aguenta a rolagem automática das bordas;
  - as marcas no DOM são `data-lista-backlog` (o `id` da raiz) na `section` da lista e
    `data-cartao-backlog` nos cartões do quadro.

### Page objects (`app/spec/e2e/suporte/Backlog.ts`)

- `CartaoBacklog`:
  - `topo()`: um `PontoDeArraste` a (20, 4) do canto, acima do meio. Soltar ali põe o cartão antes deste;
  - `opacidade()` e `cursor()`;
  - `contarCliques()` / `cliques()`: contam os `click` que chegam ao `li`. Quando os detalhes existirem, a
    49 pode trocar isso pelo diálogo, num spec dela.
- `ColunaBacklog.pontoDeQueda` é o `data-testid="ponto-de-queda"` da lista. O fim da lista é o
  `adicionarUmItem` (soltar ali põe o cartão no fim) ou `PaginaBacklog.abaixoDa(coluna)`, o vazio do
  quadro abaixo dela, que vale quantos cartões ela tiver.
- `PaginaBacklog.segurarACarga()`: segura o `GET /backlog` até `liberar()` (a revisão).
- `PaginaBacklog`:
  - `fantasma` (`img` /^Movendo: /), `pontosDeQueda` (no quadro todo) e `erroDoArraste` (o `alert` "Não foi
    possível mover o item.");
  - `pedidosDeReordenar()`, `proximaReordenacao()` (a resposta), `segurarReordenacao()` (o
    `segurarResposta` de `rede.ts`) e `recusarReordenacao()` (500). O `voltarACarregar()` (um
    `unrouteAll`) desfaz também esta última.
- O `erroDaCarga` não mudou: ele é qualquer `alert` do painel, e por isso também casa com o aviso do
  arraste, quando os dois aparecem.

## TDD

- `backlog-arraste-desktop.spec.ts`, com 11 cenários, foi escrito antes do código, com os page objects.
  **Vermelho em 10 de 11, pelo comportamento:** a ordem não mudava (`Expected - 1 / Received + 1` nos
  títulos), o fantasma não existia (`element(s) not found`), o clique do fim de um arraste chegava
  (`Expected: 0, Received: 1`) e o aviso de falha não existia.
- **Passou de primeira** o cenário "sem passar do limiar, o clique chega ao cartão" (sem código, o clique
  já chegava). A quebra: armar a supressão do clique no fim de toda pressão, e não só depois de um
  arraste. Ele falhou (`Expected: 1, Received: 0`). Desfeita.
- **Uma quebra a mais**, numa parte de um cenário vermelho que nunca se viu vermelha sozinha: o bloqueio
  enquanto o reordenar espera. Ignorei o `bloqueado`, e o cenário "para outra lista" falhou (o fantasma
  apareceu, `Expected: 0, Received: 1`). Desfeita.

## Decisões que tomei

- **O alvo é a lista cuja faixa na horizontal tem o ponteiro**, dentro da parte à vista do quadro, também
  abaixo dos cartões e da lista, no vazio do quadro, como no Trello. O vão de 12 px entre duas listas, a
  margem do quadro e tudo fora dele não são alvo: soltar ali cancela, como soltar fora da grade na Agenda.
- **A lacuna sai do meio de cada cartão, contando o próprio cartão arrastado**, que fica esmaecido no
  lugar. Assim a linha fica no vão da tela, e a lacuna logo acima ou logo abaixo do original dá "o mesmo
  lugar", sem rede.
- **Uma linha, e não um espaço:** a linha é `absolute`, no meio do vão de 8 px, e não ocupa lugar. Os
  cartões não andam enquanto o ponteiro anda, e a lacuna não oscila por causa dela. Na lista vazia, ela fica
  num `li aria-hidden` de 2 px.
- **O espaço do topo da lista foi redividido:** o cabeçalho foi de `pb-2` para `pb-0.5`, e a área que rola
  ganhou `pt-1.5`. A linha antes do primeiro cartão ficava cortada pelo `overflow-y-auto`. A distância do
  resumo ao primeiro cartão continua 8 px.
- **O otimista copia por espalhamento** (`{ ...item, categoriaId, subcategoria: null }`, `{ ...coluna,
  itens, totalItens, somaPesos }`), e não com `new ItemBacklog(...)`. Os campos que a 47 acrescentar ao
  `ItemBacklog` (`tarefaAgendada`, `ultimaNaoFeita`) vão juntos, sem tocar neste código. Se as classes
  ganharem métodos, o TypeScript reprova o espalhamento, e aí vale uma fábrica na entidade.
- **Os números do topo mudam pelo peso do que andou**, a partir dos da API (`totalItens ± 1`, `somaPesos ±
  peso`), e não por uma conta refeita dos itens. Depois do `POST`, o `recarregar()` traz os da API. As
  listas rearranjadas só saem depois de a carga nova chegar, e o quadro não pisca.
- **Na falha:** o quadro volta às listas da API, chama `recarregar()` e mostra "Não foi possível mover o
  item." acima das listas, no estilo do aviso da carga. O aviso fica até o próximo reordenar que vai à API.
  Uma carga boa não o tira.
- **Enquanto um reordenar espera, outro arraste não começa**, como no `mover-tarefa`. Há um só otimista, e a
  resposta de um não apaga o outro.
- **O cursor `grabbing` vale na página inteira:** durante o arraste, o `body` ganha `cursor-grabbing` e
  `**:cursor-grabbing`, para valer também sobre os botões, que têm cursor próprio.
- **O fantasma é uma cópia do `_CartaoItem`**, da largura do cartão pego, com `rotate-2` e `shadow-lg`,
  como no Trello. Não duplica a marcação, e o que a 49 puser no cartão vem junto.
- **O cartão que se arrasta é `select-none`.** Sem isso, pressionar o título e andar selecionaria texto.
  Os detalhes da 49 continuam mostrando o título e a descrição.
- **Herdados do `mover-tarefa`, além do contrato:** a janela perder o foco (`blur`) e um `pointermove` sem
  o botão principal também cancelam (o `pointerup` perdido, com Alt+Tab). Sem eles, o fantasma ficaria
  preso ao ponteiro.
- **Desvio do cenário 2 do contrato:** o exemplo dizia Carreira › Concursos para Saúde. Mas a 1440 px, com
  a gaveta aberta, Saúde fica quase toda fora da vista (o quadro rola). O spec leva o mesmo cartão para
  Lazer, que está à vista, e confere a etiqueta, a lista e os dois topos. Um cenário a mais solta numa
  lista vazia (Casa).
- **O cenário 4** (o clique abre os detalhes) virou dois, na falta do diálogo, como o subcoordenador pediu:
  - o clique sem passar do limiar chega ao cartão, sem arraste nem rede;
  - o arraste solto sobre o próprio cartão não vai à rede e não deixa o `click` chegar, e o clique seguinte
    chega.

  A contagem é de um ouvinte posto pelo spec no `li`.
- **A massa não mudou** (usuário 6, `070-backlog.sql`). A fase não pede a suíte completa.

## O que ficou pendente

- **Nenhum cenário cobre o filtro do mouse** (`pointerType === "mouse"`). A 51 define o toque, e um teste de
  "o dedo não arrasta" seria desfeito por ela. Hoje, um toque que anda no cartão não começa nada.
- **O `blur` e o `pointermove` sem botão não têm cenário aqui.** São a cópia do `mover-tarefa`, testados lá
  (`arrastar-tarefa.spec.ts`, "pointerup perdido").
- **Não há rolagem automática do quadro perto das bordas com o mouse:** o contrato não pede, e a do celular
  é da 51. O quadro só tem `overflow-x-auto`, e o app não trata `wheel`. A roda vertical comum rola a
  lista sob o ponteiro (se ela transborda), e não o quadro, que só anda com Shift+roda ou com a roda (ou o
  trackpad) na horizontal. Em qualquer rolagem, o lugar se refaz. Uma lista fora da vista, com a gaveta
  aberta, fica quase inalcançável no arraste. Se a 51 fizer a rolagem das bordas, ela pode valer também
  para o mouse, como na grade (design §5.8). O subcoordenador vai emendar a 51.
- **Uma carga que falha logo depois de um reordenar que deu certo** mostra as listas de antes do arraste
  (as do último estado carregado), com o aviso da carga, embora a API tenha gravado. A carga seguinte
  acerta.

## Arquivos fora do "Você possui"

- `app/src/entities/backlog/`:
  - `api/BacklogService.ts`: o `reordenar`, entre `listar` e `criar`;
  - `model/tipos.ts`: o `ItemReordenacao`, no fim;
  - `model/index.ts` e `index.ts`: o export do tipo;
  - `README.md`: a linha do `reordenar`.
- `app/src/features/quadro-backlog/`:
  - mudados: `ui/QuadroBacklog.tsx` (o corpo foi reescrito, com os hooks, o aviso e o fantasma),
    `ui/_ColunaDoQuadro.tsx` (a prop `arraste`, `data-lista-backlog`, a linha, os espaçamentos do topo),
    `ui/_CartaoItem.tsx` (as três props e a função `classesDoCartao`, porque a complexidade passou de 10),
    `ui/_textos.ts` (`falhaAoMover`, `nomeDoFantasma`), `model/index.ts` e `README.md` (a seção "O
    arraste");
  - novos, além dos do contrato: `model/arraste.ts`, `ui/_pressaoDoCartao.ts`, `ui/_alvoNoQuadro.ts`,
    `ui/_useReordenar.ts`, `ui/_useEngolirClique.ts`, `ui/_LojaDoFantasma.ts` e `ui/_PontoDeQueda.tsx` (o
    indicador).
  - **Risco de conflito com a 49**, que mexe nos mesmos `_CartaoItem.tsx` e `QuadroBacklog.tsx` e no
    `BacklogService.ts`. No rebase, os dois lados somam props e chamadas; nada se substitui.
- `docs/design.md`: só a §5.13 (o item "Arrastar um cartão" e a frase do que ainda falta).

## Números medidos

`backlog-arraste-desktop.spec.ts`, sozinho: 12 cenários (os 11 e o da revisão) e o setup em 43 s.

## Verificação

Depois da última mudança no código (a rodada de correção), nesta vaga, um comando por vez:

- `pnpm -C api check:static`: passou. O type-coverage deu 100,00 % (13888 de 13888), o dependency-cruiser
  passou, e o Semgrep deu 0 achados em 92 arquivos.
- `pnpm -C api test`: passou, com 40 arquivos e 939 testes (61 s). A API não mudou.
- `pnpm -C app typecheck`: passou.
- `pnpm -C app lint`: passou, com 0 avisos.
- `pnpm -C app test:e2e spec/e2e/backlog-arraste-desktop.spec.ts`: **13 de 13** (o setup e os 12 cenários)
  em 43 s, nenhum `flaky`.
- `pnpm -C app test:e2e spec/e2e/backlog-quadro.spec.ts`: **13 de 13** (o setup e os 12 cenários) em 36 s,
  nenhum `flaky`.
- Os specs da mudança são o novo e o `backlog-quadro.spec.ts`. Ele importa o `Backlog.ts`, que mudou, e
  exercita a tela que mudou. Nenhum outro spec abre o Backlog.
- A suíte completa não roda: a massa e o setup do E2E não mudaram, e esta não é a fase de entrega.

Antes da revisão, os dois specs juntos deram 24 de 24 em 1,1 min, e os outros comandos passaram.

## Rodada de correção (revisão)

1. **A soltura usava as listas de quando o mouse desceu.** O `aoSoltar` entrava no contexto da pressão no
   `pointerdown`, com o `soltar` do `useReordenar` daquele render, e ele rearranjava as `colunas` daquele
   render. Se uma carga chegasse no meio do arraste (criar um item e logo arrastar outro antes de o `GET`
   voltar, ou o `recarregar()` de uma falha), a lacuna saía do DOM novo, e o rearranjo, das listas velhas.
   Com isso, o pedido omitia o item novo (empate de `ordem`) ou levava um que já tinha saído do quadro (409).
   - **O conserto:** o `soltar` lê as listas do momento por um `ref` (`atuais`), que um `useLayoutEffect`
     atualiza no mesmo commit que põe as listas novas na tela. O `soltar` ficou estável (só depende do
     `enviar`).
   - **O cenário:** um novo, determinístico, em "na mesma lista": "uma carga que chega no meio do arraste
     vale na soltura". O spec cria "Ler um livro" em Lazer e segura o `GET /backlog` do `recarregar()`
     (`PaginaBacklog.segurarACarga()`). Depois arrasta "Ver a série nova" até o vazio do quadro abaixo de
     Lazer (`PaginaBacklog.abaixoDa(coluna)`, o fim da lista). Com o fantasma na tela, o spec solta a carga,
     espera o cartão novo aparecer e só então solta o mouse. O esperado é `[Visitar o museu, Aprender
     violão, Ler um livro, Ver a série nova]`, na tela e depois de recarregar.
   - **Vermelho pelo comportamento**, antes do conserto: veio `[…, Ver a série nova, Ler um livro]`. O
     rearranjo das listas velhas pôs o cartão no fim de três, e o pedido não levou o item novo.
   - Depois da carga, a linha só anda no próximo movimento do ponteiro. A soltura não depende dela: mede o
     lugar de novo no `pointerup`.
2. **A frase da roda do mouse estava errada.** Estava aqui, em "O que ficou pendente", e no comentário de
   `ui/_pressaoDoCartao.ts`. O quadro só tem `overflow-x-auto`, e o app não trata `wheel`. A roda vertical
   comum rola a lista sob o ponteiro (se ela transborda), e não o quadro, que só anda com Shift+roda ou com
   a roda (ou o trackpad) na horizontal. Os dois textos agora dizem isso.

Mudaram só `ui/_useReordenar.ts`, o comentário de `ui/_pressaoDoCartao.ts`, o `Backlog.ts` (os dois métodos
novos, sem mexer no resto), o spec (o cenário novo) e este handoff. O cartão não mudou.

## Surpresas

- **A linha antes do primeiro cartão ficava cortada.** A área dos cartões rola (`overflow-y-auto`) e não
  tinha folga em cima. Daí a redivisão do espaçamento (ver Decisões).
- **O `lib` do app não tem `DOM.Iterable`:** o `NodeListOf` não se percorre com `for…of`, e precisa de
  `Array.from`.
- **O contrato não listava, no "Leia", o que a fase precisava tocar ou usar:**
  - `entities/backlog`, o serviço e o provedor;
  - `spec/e2e/suporte/` (`arrastar.ts`, `rede.ts`, `massa.ts`, `Casca`/`Cabecalho`), e o
    `arrastar-tarefa.spec.ts`, pelo estilo;
  - na API, o `reordenar` do `openapi.yaml`, o `ValidadorBacklog` e a migração 011, para saber se a `ordem`
    tem índice único (não tem: os concluídos e descartados da mesma lista guardam a `ordem` deles, e
    mandar de 0 a N−1 não colide);
  - a massa 070, o `eslint.config.js`, o `playwright.config.ts`, os `tsconfig` e o `index.css` (o token
    `primary`).
